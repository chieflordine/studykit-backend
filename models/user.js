// =========================================
// StudyKit — models/User.js
// =========================================
const mongoose = require('mongoose');
const bcrypt   = require('bcryptjs');

const UserSchema = new mongoose.Schema({
  name: {
    type: String, required: [true, 'Name is required'],
    trim: true, maxlength: [100, 'Name too long']
  },
  email: {
    type: String, required: [true, 'Email is required'],
    unique: true, lowercase: true, trim: true,
    match: [/^\S+@\S+\.\S+$/, 'Invalid email address']
  },
  password: {
    type: String, required: [true, 'Password is required'],
    minlength: [8, 'Password must be at least 8 characters'],
    select: false // never return password in queries
  },
  age:   { type: Number, min: 13, max: 99 },
  phone: { type: String, trim: true },
  country: { type: String },
  role:  { type: String, enum: ['student','admin'], default: 'student' },

  // Purchased products
  purchases: [{
    productId:  { type: Number },
    productName:{ type: String },
    orderId:    { type: String },
    purchasedAt:{ type: Date, default: Date.now },
    downloadToken: { type: String },
    downloadCount: { type: Number, default: 0 },
    downloadExpiry:{ type: Date }
  }],

  // Tool data (saved from browser)
  toolData: {
    planner:   { type: mongoose.Schema.Types.Mixed },
    notes:     { type: mongoose.Schema.Types.Mixed },
    flashcards:{ type: mongoose.Schema.Types.Mixed },
    weekly:    { type: mongoose.Schema.Types.Mixed },
    gpa:       { type: mongoose.Schema.Types.Mixed },
    countdown: { type: mongoose.Schema.Types.Mixed },
  },

  resetPasswordToken:   { type: String },
  resetPasswordExpires: { type: Date },
  emailVerified:        { type: Boolean, default: false },
  emailVerifyToken:     { type: String },

  createdAt: { type: Date, default: Date.now },
  lastLogin:  { type: Date },
}, { timestamps: true });

// Hash password before saving
UserSchema.pre('save', async function(next) {
  if (!this.isModified('password')) return next();
  this.password = await bcrypt.hash(this.password, 12);
  next();
});

// Compare password method
UserSchema.methods.comparePassword = async function(candidatePassword) {
  return await bcrypt.compare(candidatePassword, this.password);
};

module.exports = mongoose.model('User', UserSchema);