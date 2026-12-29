import mongoose from 'mongoose';
const { Schema, model } = mongoose;
const ref = { type: Schema.Types.ObjectId, ref: 'User' };

export const User = model('User', new Schema({
  username: { type: String, required: true, unique: true, lowercase: true, trim: true, match: /^[a-z0-9_]{3,20}$/ },
  email: { type: String, required: true, unique: true, lowercase: true, trim: true, select: false },
  password: { type: String, required: true, select: false },
  bio: { type: String, default: '', maxlength: 160 },
  followers: [ref],
  following: [ref]
}, { timestamps: true }));

export const Post = model('Post', new Schema({
  author: { ...ref, required: true },
  text: { type: String, required: true, trim: true, maxlength: 500 },
  likes: [ref],
  comments: [{ author: ref, text: { type: String, required: true, maxlength: 300 } }]
}, { timestamps: true }));
