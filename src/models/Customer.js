const mongoose = require('mongoose');

const customerSchema = new mongoose.Schema(
  {
    name: {
      type: String,
      trim: true,
    },
    email: {
      type: String,
      sparse: true,
      unique: true,
      lowercase: true,
      trim: true,
    },
    mobile: {
      type: String,
      sparse: true,
      unique: true,
      trim: true,
    },
    isVerified: {
      type: Boolean,
      default: false,
    },
    isActive: {
      type: Boolean,
      default: true,
    },
    lastLogin: Date,
  },
  { timestamps: true }
);

// Ensure at least one of email or mobile is provided
customerSchema.pre('save', function (next) {
  if (!this.email && !this.mobile) {
    return next(new Error('Customer must have either email or mobile number'));
  }
  next();
});

module.exports = mongoose.model('Customer', customerSchema);
