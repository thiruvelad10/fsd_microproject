import express from 'express';
import mongoose from 'mongoose';
import cors from 'cors';
import dotenv from 'dotenv';
import multer from 'multer';
import path from 'path';
import fs from 'fs';
// --- Ensure Uploads Directory Exists ---
const uploadDir = 'uploads';
if (!fs.existsSync(uploadDir)) {
    fs.mkdirSync(uploadDir);
    console.log('📁 Created uploads directory');
}
dotenv.config();
const app = express();
app.use(cors());
app.use(express.json());

// Serve uploads folder statically so frontend can see images
app.use('/uploads', express.static('uploads'));

// MongoDB Connection
const mongoURI = process.env.MONGO_URI || 'mongodb://127.0.0.1:27017/collegeLostFound';
mongoose.connect(mongoURI).then(() => console.log('✅ MongoDB Connected'));

// --- STORAGE CONFIG ---
const storage = multer.diskStorage({
  destination: (req, file, cb) => cb(null, 'uploads/'),
  filename: (req, file, cb) => cb(null, Date.now() + path.extname(file.originalname))
});
const upload = multer({ storage });

// --- SCHEMAS ---
const userSchema = new mongoose.Schema({
  username: { type: String, required: true, unique: true },
  password: { type: String, required: true },
  role: { type: String, enum: ['Student', 'Official'], required: true }
});

const itemSchema = new mongoose.Schema({
  title: { type: String, required: true },
  description: { type: String, required: true },
  type: { type: String, enum: ['Lost', 'Found'], required: true },
  location: { type: String, required: true },
  contact: { type: String, required: true },
  image: { type: String }, // Stores the file path
  status: { type: String, enum: ['Active', 'Resolved'], default: 'Active' },
  reportedBy: { type: String, required: true },
  date: { type: Date, default: Date.now }
});

const User = mongoose.model('User', userSchema);
const Item = mongoose.model('Item', itemSchema);

// --- ROUTES ---
app.post('/api/register', async (req, res) => {
  try {
    await new User(req.body).save();
    res.status(201).json({ message: "Registered" });
  } catch (err) { res.status(400).json({ error: "Username exists" }); }
});

app.post('/api/login', async (req, res) => {
  const { username, password, role } = req.body;
  const user = await User.findOne({ username, password, role });
  user ? res.json(user) : res.status(401).json({ error: "Invalid login" });
});

app.get('/api/items', async (req, res) => {
  const items = await Item.find().sort({ date: -1 });
  res.json(items);
});

// Post Item with Image
app.post('/api/items', upload.single('image'), async (req, res) => {
  try {
    const itemData = {
      ...req.body,
      image: req.file ? `/uploads/${req.file.filename}` : null
    };
    const newItem = await new Item(itemData).save();
    res.status(201).json(newItem);
  } catch (err) { res.status(400).json({ error: err.message }); }
});

app.patch('/api/items/:id', async (req, res) => {
  await Item.findByIdAndUpdate(req.params.id, { status: 'Resolved' });
  res.json({ success: true });
});

app.listen(5000, () => console.log('🚀 Server at 5000'));