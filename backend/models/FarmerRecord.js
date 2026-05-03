const mongoose = require('mongoose');

const validModules = [
  'visitor_farmers', 'on_farm_testing', 'front_line_demonstrations',
  'training_programmes', 'vocational_training', 'extension_activities', 'other_extension'
];

const farmerRecordSchema = new mongoose.Schema({
  module: {
    type: String,
    required: true,
    enum: validModules,
  },
  farmer_name: {
    type: String,
    required: true,
  },
  village: {
    type: String,
    required: true,
  },
  contact_number: {
    type: String,
    required: true,
  },
  date: {
    type: String, // String format YYYY-MM-DD
    required: true,
  },
  department: {
    type: String,
    required: true,
  },
  season: {
    type: String,
    default: 'N/A',
  },
  activity_type: {
    type: String,
    default: 'N/A',
  },
  description: {
    type: String,
    default: '',
  },
  remarks: {
    type: String,
    default: '',
  },
  created_by: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User',
    default: null,
  },
  updated_by: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User',
    default: null,
  }
}, {
  timestamps: { createdAt: 'created_at', updatedAt: 'updated_at' }
});

// Create compound index for search
farmerRecordSchema.index({ farmer_name: 'text', village: 'text', contact_number: 'text', activity_type: 'text' });

module.exports = mongoose.model('FarmerRecord', farmerRecordSchema);
