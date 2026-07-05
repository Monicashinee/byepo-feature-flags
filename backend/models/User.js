const mongoose = require('mongoose');

// Note: Super Admin is NOT stored here — per the assignment spec, Super Admin
// uses static (env/config-based) credentials. This model is only for
// Organization Admins, who need real signup/login and are tied to one org.
const userSchema = new mongoose.Schema(
  {
    email: {
      type: String,
      required: true,
      unique: true,
      lowercase: true,
      trim: true,
    },
    passwordHash: {
      type: String,
      required: true,
    },
    role: {
      type: String,
      enum: ['orgadmin'],
      default: 'orgadmin',
    },
    organization: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Organization',
      required: true,
    },
  },
  { timestamps: true }
);

module.exports = mongoose.model('User', userSchema);
