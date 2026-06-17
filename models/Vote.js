const mongoose = require('mongoose');

const VoteSchema = new mongoose.Schema({
  title:       { type: String, required: true, trim: true },
  description: { type: String, required: true },
  candidate:   { type: String, required: true, trim: true },
  category: {
    type: String,
    required: true,
    enum: ['Presidential', 'Parliamentary', 'Local', 'Referendum', 'Other']
  },
  voter:       { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
  voterEmail:  { type: String, required: true },
  ipAddress:   { type: String, required: true },
  userAgent:   { type: String },
  fraudFlag:   { type: Boolean, default: false },
  fraudReason: { type: String, default: null },
  status:      { type: String, enum: ['valid', 'suspicious', 'rejected'], default: 'valid' },
  createdAt:   { type: Date, default: Date.now }
});

module.exports = mongoose.model('Vote', VoteSchema);
