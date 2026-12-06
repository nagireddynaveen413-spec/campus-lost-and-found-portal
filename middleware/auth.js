const jwt = require('jsonwebtoken');
const mongoose = require('mongoose');
const { User } = require('../models');

// Requires a valid JWT in "Authorization: Bearer <token>"
async function auth(req, res, next) {
  try {
    const token = (req.headers.authorization || '').replace(/^Bearer /, '');
    if (!token) return res.status(401).json({ error: 'Please log in to continue' });
    const { id } = jwt.verify(token, process.env.JWT_SECRET);
    const user = await User.findById(id).select('-password');
    if (!user) return res.status(401).json({ error: 'Account no longer exists' });
    req.user = user;
    next();
  } catch {
    res.status(401).json({ error: 'Session expired or invalid. Please log in again' });
  }
}

function adminOnly(req, res, next) {
  if (req.user.role !== 'admin') return res.status(403).json({ error: 'Admin access required' });
  next();
}

function validId(req, res, next) {
  if (!mongoose.isValidObjectId(req.params.id)) return res.status(400).json({ error: 'Invalid ID' });
  next();
}

const canManage = (user, ownerId) => user.role === 'admin' || String(ownerId) === String(user._id);

module.exports = { auth, adminOnly, validId, canManage };
