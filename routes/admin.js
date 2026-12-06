const router = require('express').Router();
const { User, Item, Claim } = require('../models');
const { auth, adminOnly } = require('../middleware/auth');

router.use(auth, adminOnly);

router.get('/stats', async (req, res, next) => {
  try {
    const [users, items, lost, found, returned, claims, pending, byCategory] = await Promise.all([
      User.countDocuments(), Item.countDocuments(), Item.countDocuments({ type: 'lost' }),
      Item.countDocuments({ type: 'found' }), Item.countDocuments({ status: 'returned' }),
      Claim.countDocuments(), Claim.countDocuments({ status: 'pending' }),
      Item.aggregate([{ $group: { _id: '$category', count: { $sum: 1 } } }, { $sort: { count: -1 } }])
    ]);
    res.json({ users, items, lost, found, returned, claims, pending, byCategory });
  } catch (e) { next(e); }
});

router.get('/items', async (req, res, next) => {
  try { res.json(await Item.find().sort({ createdAt: -1 }).populate('owner', 'name email')); } catch (e) { next(e); }
});

router.get('/claims', async (req, res, next) => {
  try {
    res.json(await Claim.find().sort({ createdAt: -1 }).populate('item', 'title type').populate('claimant', 'name email'));
  } catch (e) { next(e); }
});

module.exports = router;
