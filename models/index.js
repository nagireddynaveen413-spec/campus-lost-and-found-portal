const mongoose = require('mongoose');
const { Schema } = mongoose;

const CATEGORIES = ['Electronics', 'Books & Stationery', 'ID & Cards', 'Clothing', 'Keys', 'Bags', 'Accessories', 'Other'];

const User = mongoose.model('User', new Schema({
  name: { type: String, required: true, trim: true, maxlength: 60 },
  email: { type: String, required: true, unique: true, lowercase: true, trim: true },
  password: { type: String, required: true },
  role: { type: String, enum: ['user', 'admin'], default: 'user' }
}, { timestamps: true }));

const Item = mongoose.model('Item', new Schema({
  title: { type: String, required: true, trim: true, maxlength: 80 },
  category: { type: String, enum: CATEGORIES, required: true },
  description: { type: String, required: true, trim: true, maxlength: 1000 },
  location: { type: String, required: true, trim: true, maxlength: 100 },
  date: { type: Date, required: true },
  type: { type: String, enum: ['lost', 'found'], required: true },
  image: { type: String, default: '' },
  status: { type: String, enum: ['open', 'returned'], default: 'open' },
  owner: { type: Schema.Types.ObjectId, ref: 'User', required: true }
}, { timestamps: true }));

const Claim = mongoose.model('Claim', new Schema({
  item: { type: Schema.Types.ObjectId, ref: 'Item', required: true },
  claimant: { type: Schema.Types.ObjectId, ref: 'User', required: true },
  message: { type: String, required: true, trim: true, maxlength: 500 },
  status: { type: String, enum: ['pending', 'approved', 'rejected'], default: 'pending' }
}, { timestamps: true }));

module.exports = { User, Item, Claim, CATEGORIES };
