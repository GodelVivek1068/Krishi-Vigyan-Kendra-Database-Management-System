const mongoose = require('mongoose');

const activityLogSchema = new mongoose.Schema({
  user_id: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User',
    default: null, // Might be null for system actions or failed logins where user_id isn't known
  },
  action: {
    type: String,
    required: true,
  },
  module: {
    type: String,
    default: null,
  },
  record_id: {
    // using Mixed type because it was INTEGER in sqlite but might map to ObjectId or custom string here.
    // FarmerRecord will use ObjectId for its `_id`, so we can store String here.
    type: mongoose.Schema.Types.Mixed,
    default: null,
  },
  details: {
    type: String,
    default: null,
  },
  ip_address: {
    type: String,
    default: null,
  }
}, {
  timestamps: { createdAt: 'created_at', updatedAt: false }
});

module.exports = mongoose.model('ActivityLog', activityLogSchema);
