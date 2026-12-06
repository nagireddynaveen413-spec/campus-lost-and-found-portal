const router = require('express').Router();
const { Item, Claim } = require('../models');
const { auth, validId, canManage } = require('../middleware/auth');

router.post('/', auth, async (req, res, next) => {
  try {
    const message = String(req.body.message || '').trim();
    const itemId = String(req.body.itemId || '');
    if (!/^[a-f\d]{24}$/i.test(itemId)) return res.status(400).json({ error: 'Invalid item' });
    if (message.length < 10) return res.status(400).json({ error: 'Describe how you can prove this item is yours (at least 10 characters)' });
    const item = await Item.findById(itemId);
    if (!item) return res.status(404).json({ error: 'Item not found' });
    if (item.status !== 'open') return res.status(400).json({ error: 'This item has already been returned' });
    if (String(item.owner) === String(req.user._id)) return res.status(400).json({ error: 'You cannot claim your own listing' });
    if (await Claim.findOne({ item: item._id, claimant: req.user._id, status: 'pending' }))
      return res.status(409).json({ error: 'You already have a pending claim on this item' });
    res.status(201).json(await Claim.create({ item: item._id, claimant: req.user._id, message }));
  } catch (e) { next(e); }
});

// Claims I have submitted
router.get('/mine', auth, async (req, res, next) => {
  try { res.json(await Claim.find({ claimant: req.user._id }).sort({ createdAt: -1 }).populate('item', 'title type')); }
  catch (e) { next(e); }
});

// Claims submitted on listings I own
router.get('/received', auth, async (req, res, next) => {
  try {
    const mine = await Item.find({ owner: req.user._id }).distinct('_id');
    res.json(await Claim.find({ item: { $in: mine } }).sort({ createdAt: -1 })
      .populate('item', 'title type').populate('claimant', 'name email'));
  } catch (e) { next(e); }
});

// Approve or reject (listing owner or admin)
router.patch('/:id/status', auth, validId, async (req, res, next) => {
  try {
    const claim = await Claim.findById(req.params.id).populate('item');
    if (!claim) return res.status(404).json({ error: 'Claim not found' });
    if (!canManage(req.user, claim.item.owner)) return res.status(403).json({ error: 'Only the listing owner or an admin can review this claim' });
    if (!['approved', 'rejected'].includes(req.body.status)) return res.status(400).json({ error: 'Status must be approved or rejected' });
    if (claim.status !== 'pending') return res.status(400).json({ error: 'This claim has already been reviewed' });
    claim.status = req.body.status;
    await claim.save();
    if (claim.status === 'approved') {
      claim.item.status = 'returned';
      await claim.item.save();
      await Claim.updateMany({ item: claim.item._id, _id: { $ne: claim._id }, status: 'pending' }, { status: 'rejected' });
    }
    res.json(claim);
  } catch (e) { next(e); }
});

module.exports = router;
