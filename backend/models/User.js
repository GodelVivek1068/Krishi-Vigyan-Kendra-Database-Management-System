const mongoose = require('mongoose');

const userSchema = new mongoose.Schema({
  username: {
    type: String,
    required: true,
    unique: true,
    trim: true,
  },
  password: {
    type: String,
    required: true,
  },
  full_name: {
    type: String,
    required: true,
  },
  role: {
    type: String,
    required: true,
    enum: ['admin', 'operator', 'viewer'],
    default: 'viewer',
  },
  department: {
    type: String,
    default: null,
  },
  is_active: {
    type: Boolean,
    default: true,
  },
  last_login: {
    type: Date,
    default: null,
  },
  refresh_token: {
    type: String,
    default: null,
  }
}, {
  timestamps: { createdAt: 'created_at', updatedAt: false }
});

module.exports = mongoose.model('User', userSchema);
