import 'dotenv/config';
import express from 'express';
import cors from 'cors';
import bcrypt from 'bcryptjs';
import jwt from 'jsonwebtoken';
import mongoose from 'mongoose';
import { User, Post } from './models.js';

const { MONGO_URI, JWT_SECRET, PORT = 5000 } = process.env;
if (!MONGO_URI || !JWT_SECRET) throw new Error('Copy .env.example to .env first');

const app = express();
app.use(cors(), express.json());

const fail = (status, message) => Object.assign(new Error(message), { status });
const h = fn => (req, res, next) => fn(req, res).catch(next);
const session = u => ({ token: jwt.sign({ id: u._id }, JWT_SECRET, { expiresIn: '7d' }), user: { _id: u._id, username: u.username } });
const auth = (req, res, next) => {
  try {
    req.userId = jwt.verify(req.headers.authorization?.split(' ')[1], JWT_SECRET).id;
    next();
  } catch { res.status(401).json({ message: 'Please log in again' }); }
};
const fill = q => q.populate('author', 'username').populate('comments.author', 'username');
const findPost = async id => (await Post.findById(id)) || Promise.reject(fail(404, 'Post not found'));

const cleanEmail = v => String(v || '').toLowerCase().trim();

app.post('/api/register', h(async (req, res) => {
  const email = cleanEmail(req.body.email);
  const password = String(req.body.password || '');
  if (!/^\S+@\S+\.\S+$/.test(email)) throw fail(400, 'Enter a valid email address');
  if (password.length < 6) throw fail(400, 'Password needs at least 6 characters');
  if (await User.exists({ email })) throw fail(400, 'That email is already registered');

  // public display name, made from the part before @
  const base = email.split('@')[0].replace(/[^a-z0-9_]/g, '').slice(0, 17).padEnd(3, '_');
  let username = base;
  for (let n = 1; await User.exists({ username }); n++) username = base + n;

  res.json(session(await User.create({ email, username, password: await bcrypt.hash(password, 10) })));
}));

app.post('/api/login', h(async (req, res) => {
  const user = await User.findOne({ email: cleanEmail(req.body.email) }).select('+password');
  if (!user || !(await bcrypt.compare(String(req.body.password || ''), user.password))) throw fail(400, 'Wrong email or password');
  res.json(session(user));
}));

app.use('/api', auth);

app.get('/api/posts', h(async (req, res) => {
  const filter = {};
  if (req.query.feed === 'following') {
    const me = await User.findById(req.userId);
    filter.author = { $in: [...me.following, me._id] };
  }
  if (req.query.author) filter.author = req.query.author;
  res.json(await fill(Post.find(filter).sort('-createdAt').limit(50)));
}));

app.post('/api/posts', h(async (req, res) => {
  const post = await Post.create({ author: req.userId, text: req.body.text });
  res.status(201).json(await fill(Post.findById(post._id)));
}));

app.delete('/api/posts/:id', h(async (req, res) => {
  const post = await findPost(req.params.id);
  if (!post.author.equals(req.userId)) throw fail(403, 'You can only delete your own posts');
  await post.deleteOne();
  res.json({ ok: true });
}));

app.post('/api/posts/:id/like', h(async (req, res) => {
  const post = await findPost(req.params.id);
  post.likes.some(i => i.equals(req.userId)) ? post.likes.pull(req.userId) : post.likes.push(req.userId);
  await post.save();
  res.json(await fill(Post.findById(post._id)));
}));

app.post('/api/posts/:id/comments', h(async (req, res) => {
  const post = await findPost(req.params.id);
  post.comments.push({ author: req.userId, text: req.body.text });
  await post.save();
  res.json(await fill(Post.findById(post._id)));
}));

app.get('/api/users', h(async (req, res) => {
  res.json(await User.find({ _id: { $ne: req.userId } }).sort('-createdAt').limit(20));
}));

app.get('/api/users/:name', h(async (req, res) => {
  const user = await User.findOne({ username: req.params.name.toLowerCase() });
  if (!user) throw fail(404, 'User not found');
  res.json(user);
}));

app.put('/api/me', h(async (req, res) => {
  res.json(await User.findByIdAndUpdate(req.userId, { bio: String(req.body.bio || '') }, { new: true, runValidators: true }));
}));

app.post('/api/users/:id/follow', h(async (req, res) => {
  const { id } = req.params;
  if (id === req.userId) throw fail(400, 'You cannot follow yourself');
  const target = await User.findById(id);
  if (!target) throw fail(404, 'User not found');
  const op = target.followers.some(i => i.equals(req.userId)) ? '$pull' : '$addToSet';
  await User.findByIdAndUpdate(id, { [op]: { followers: req.userId } });
  await User.findByIdAndUpdate(req.userId, { [op]: { following: id } });
  res.json({ ok: true });
}));

app.use((err, req, res, next) => {
  const status = err.status || (['ValidationError', 'CastError'].includes(err.name) ? 400 : 500);
  res.status(status).json({ message: status === 500 ? 'Server error' : err.message });
});

mongoose.connect(MONGO_URI)
  .then(() => app.listen(PORT, () => console.log(`API on http://localhost:${PORT}`)))
  .catch(e => { console.error('MongoDB connection failed:', e.message); process.exit(1); });
