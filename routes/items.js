const router = require('express').Router();
const multer = require('multer');
const path = require('path');
const fs = require('fs');
const { Item, Claim, CATEGORIES } = require('../models');
const { auth, validId, canManage } = require('../middleware/auth');

const upload = multer({
  storage: multer.diskStorage({
    destination: path.join(__dirname, '..', 'uploads'),
    filename: (req, f, cb) => cb(null, Date.now() + '-' + Math.round(Math.random() * 1e6) + path.extname(f.originalname).toLowerCase())
  }),
  limits: { fileSize: 2 * 1024 * 1024 },
  fileFilter: (req, f, cb) =>
    /\.(jpe?g|png|webp)$/i.test(f.originalname) && f.mimetype.startsWith('image/')
      ? cb(null, true) : cb(new Error('Only JPG, PNG or WEBP images up to 2 MB are allowed'))
});

const escRegex = s => s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');

function validate(b) {
  const d = {
    title: String(b.title || '').trim(), category: String(b.category || ''),
    description: String(b.description || '').trim(), location: String(b.location || '').trim(),
    type: String(b.type || ''), date: new Date(String(b.date || ''))
  };
  if (d.title.length < 3 || d.title.length > 80) return { error: 'Item name must be 3 to 80 characters' };
  if (!CATEGORIES.includes(d.category)) return { error: 'Choose a valid category' };
  if (!['lost', 'found'].includes(d.type)) return { error: 'Type must be lost or found' };
  if (d.description.length < 10) return { error: 'Description must be at least 10 characters' };
  if (!d.location) return { error: 'Location is required' };
  if (isNaN(d.date) || d.date > new Date()) return { error: 'Enter a valid date that is not in the future' };
  return { data: d };
}

// CUSTOM FEATURE: possible-match alerts. When someone reports a lost item, we look for open
// FOUND items in the same category sharing a title keyword (and vice versa).
async function findMatches(d, excludeId) {
  const words = d.title.toLowerCase().split(/\W+/).filter(w => w.length > 2);
  if (!words.length) return [];
  const candidates = await Item.find({
    _id: { $ne: excludeId }, status: 'open', category: d.category,
    type: d.type === 'lost' ? 'found' : 'lost'
  }).limit(50).lean();
  return candidates.filter(c => words.some(w => c.title.toLowerCase().includes(w))).slice(0, 3);
}

// Search + filter + sort (date sorting is part of the custom feature)
router.get('/', async (req, res, next) => {
  try {
    const { q, category, location, type, sort, status } = req.query;
    const f = { status: ['open', 'returned'].includes(status) ? status : 'open' };
    if (CATEGORIES.includes(category)) f.category = category;
    if (['lost', 'found'].includes(type)) f.type = type;
    if (location) f.location = new RegExp(escRegex(String(location)), 'i');
    if (q) {
      const rx = new RegExp(escRegex(String(q)), 'i');
      f.$or = [{ title: rx }, { description: rx }, { location: rx }];
    }
    const order = sort === 'date' ? { date: -1 } : sort === 'oldest' ? { createdAt: 1 } : { createdAt: -1 };
    const limit = Math.min(Number(req.query.limit) || 50, 100);
    res.json(await Item.find(f).sort(order).limit(limit).populate('owner', 'name'));
  } catch (e) { next(e); }
});

router.get('/mine', auth, async (req, res, next) => {
  try { res.json(await Item.find({ owner: req.user._id }).sort({ createdAt: -1 })); } catch (e) { next(e); }
});

router.get('/:id', validId, async (req, res, next) => {
  try {
    const item = await Item.findById(req.params.id).populate('owner', 'name');
    if (!item) return res.status(404).json({ error: 'Item not found' });
    res.json(item);
  } catch (e) { next(e); }
});

router.post('/', auth, upload.single('image'), async (req, res, next) => {
  try {
    const { error, data } = validate(req.body);
    if (error) { if (req.file) fs.unlink(req.file.path, () => {}); return res.status(400).json({ error }); }
    const item = await Item.create({ ...data, owner: req.user._id, image: req.file ? '/uploads/' + req.file.filename : '' });
    res.status(201).json({ item, possibleMatches: await findMatches(data, item._id) });
  } catch (e) { next(e); }
});

router.put('/:id', auth, validId, upload.single('image'), async (req, res, next) => {
  try {
    const item = await Item.findById(req.params.id);
    if (!item) return res.status(404).json({ error: 'Item not found' });
    if (!canManage(req.user, item.owner)) return res.status(403).json({ error: 'You can only edit your own listings' });
    const { error, data } = validate(req.body);
    if (error) return res.status(400).json({ error });
    Object.assign(item, data);
    if (req.file) item.image = '/uploads/' + req.file.filename;
    await item.save();
    res.json(item);
  } catch (e) { next(e); }
});

router.patch('/:id/status', auth, validId, async (req, res, next) => {
  try {
    const item = await Item.findById(req.params.id);
    if (!item) return res.status(404).json({ error: 'Item not found' });
    if (!canManage(req.user, item.owner)) return res.status(403).json({ error: 'Not allowed' });
    if (!['open', 'returned'].includes(req.body.status)) return res.status(400).json({ error: 'Status must be open or returned' });
    item.status = req.body.status;
    await item.save();
    res.json(item);
  } catch (e) { next(e); }
});

router.delete('/:id', auth, validId, async (req, res, next) => {
  try {
    const item = await Item.findById(req.params.id);
    if (!item) return res.status(404).json({ error: 'Item not found' });
    if (!canManage(req.user, item.owner)) return res.status(403).json({ error: 'You can only delete your own listings' });
    await Claim.deleteMany({ item: item._id });
    await item.deleteOne();
    res.json({ message: 'Listing deleted' });
  } catch (e) { next(e); }
});

module.exports = router;
