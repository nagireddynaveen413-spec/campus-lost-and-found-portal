require('dotenv').config();
const mongoose = require('mongoose');
const bcrypt = require('bcryptjs');
const { User, Item, Claim } = require('./models');

const daysAgo = n => new Date(Date.now() - n * 864e5);

(async () => {
  await mongoose.connect(process.env.MONGO_URI || 'mongodb://127.0.0.1:27017/campus_lost_found');
  await Promise.all([User.deleteMany(), Item.deleteMany(), Claim.deleteMany()]);
  const hash = await bcrypt.hash('Password@123', 10);
  const [admin, anita, ravi] = await User.create([
    { name: 'Portal Admin', email: 'admin@sai.edu', password: await bcrypt.hash('Admin@123', 10), role: 'admin' },
    { name: 'Anita Rao', email: 'anita@sai.edu', password: hash },
    { name: 'Ravi Kumar', email: 'ravi@sai.edu', password: hash }
  ]);
  const items = await Item.create([
    { title: 'Black Dell laptop bag', category: 'Bags', description: 'Black backpack with a Dell logo and a red keychain on the zip.', location: 'Library, 2nd floor', date: daysAgo(1), type: 'lost', owner: anita._id },
    { title: 'Casio scientific calculator', category: 'Electronics', description: 'Casio fx-991EX with a small scratch near the display.', location: 'Block A, Room 204', date: daysAgo(2), type: 'found', owner: ravi._id },
    { title: 'Student ID card', category: 'ID & Cards', description: 'Sai University ID card belonging to a B.Tech first-year student.', location: 'Canteen', date: daysAgo(3), type: 'found', owner: ravi._id },
    { title: 'Blue steel water bottle', category: 'Accessories', description: 'Blue Milton bottle with a dent on the bottom and a sticker on the side.', location: 'Sports ground', date: daysAgo(4), type: 'lost', owner: anita._id },
    { title: 'Bike keys with red tag', category: 'Keys', description: 'Two keys on a ring with a red Honda tag.', location: 'Parking lot B', date: daysAgo(5), type: 'found', owner: anita._id },
    { title: 'Data Structures textbook', category: 'Books & Stationery', description: 'Data Structures using C, has the name Kiran written on the first page.', location: 'Block B, Room 110', date: daysAgo(6), type: 'lost', owner: ravi._id },
    { title: 'White wireless earbuds', category: 'Electronics', description: 'White earbuds in a small charging case with a green silicone cover.', location: 'Auditorium', date: daysAgo(7), type: 'found', owner: ravi._id },
    { title: 'Grey hoodie', category: 'Clothing', description: 'Grey zip hoodie, size M, with a university logo on the left chest.', location: 'Hostel common room', date: daysAgo(8), type: 'lost', owner: anita._id },
    { title: 'Silver wrist watch', category: 'Accessories', description: 'Silver analog watch with a brown leather strap, glass slightly cracked.', location: 'Gym', date: daysAgo(9), type: 'found', owner: anita._id },
    { title: 'Maroon pencil pouch', category: 'Books & Stationery', description: 'Maroon zipper pouch with pens, a geometry box and a highlighter.', location: 'Library, ground floor', date: daysAgo(10), type: 'lost', owner: ravi._id },
    { title: 'Samsung phone charger', category: 'Electronics', description: 'White Samsung fast charger with a type C cable, cable has tape on it.', location: 'Block C, Lab 3', date: daysAgo(11), type: 'found', owner: ravi._id },
    { title: 'Brown leather wallet', category: 'Accessories', description: 'Brown wallet with some cash and a metro card, no ID inside.', location: 'Bus stop near main gate', date: daysAgo(12), type: 'lost', owner: anita._id }
  ]);
  await Claim.create([
    { item: items[1]._id, claimant: anita._id, message: 'This is my calculator, my name is engraved on the back cover.' },
    { item: items[6]._id, claimant: anita._id, message: 'The earbuds have a green cover and a scratch on the case lid.', status: 'rejected' }
  ]);
  console.log(`Seeded ${items.length} items.\nAdmin: admin@sai.edu / Admin@123\nUsers: anita@sai.edu, ravi@sai.edu / Password@123`);
  process.exit(0);
})();
