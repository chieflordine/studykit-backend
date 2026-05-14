// =========================================
// StudyKit — models/Product.js
// =========================================
const mongoose = require('mongoose');

const ReviewSchema = new mongoose.Schema({
  user:   { type: mongoose.Schema.Types.ObjectId, ref: 'User' },
  name:   { type: String, required: true },
  rating: { type: Number, required: true, min: 1, max: 5 },
  text:   { type: String, required: true },
  date:   { type: Date, default: Date.now }
});

const ProductSchema = new mongoose.Schema({
  id:        { type: Number, required: true, unique: true },
  name:      { type: String, required: true },
  category:  { type: String, required: true },
  desc:      { type: String },
  fullDesc:  { type: String },
  price:     { type: Number, required: true },
  oldPrice:  { type: Number },
  badge:     { type: String, enum: ['new','hot','sale',null] },
  icon:      { type: String },
  bg:        { type: String },
  tool:      { type: String }, // tool HTML file name
  formats:   [String],
  features:  [String],
  included:  [String],
  whoFor:    [String],
  previews:  [String],
  downloads: { type: Number, default: 0 },
  reviews:   [ReviewSchema],
  active:    { type: Boolean, default: true },
}, { timestamps: true });

// Virtual: average rating
ProductSchema.virtual('rating').get(function() {
  if (!this.reviews.length) return 0;
  const avg = this.reviews.reduce((sum, r) => sum + r.rating, 0) / this.reviews.length;
  return Math.round(avg * 10) / 10;
});

ProductSchema.set('toJSON', { virtuals: true });

module.exports = mongoose.model('Product', ProductSchema);