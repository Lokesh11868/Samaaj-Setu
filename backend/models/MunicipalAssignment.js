const mongoose = require('mongoose');

const municipalAssignmentSchema = new mongoose.Schema({
  staff: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User',
    required: true,
    index: true,
  },
  issue: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'Issue',
    required: true,
    index: true,
  },
  // Mirror of the issue status for quick staff dashboards
  status: {
    type: String,
    enum: ['reported', 'assigned', 'in_progress', 'resolved', 'closed', 'rejected'],
    required: true,
    index: true,
  },
  department: {
    type: String,
    required: true,
    index: true,
  },
  // Optional extra fields
  note: String,
  updatedBy: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User',
  },
  lastUpdatedAt: {
    type: Date,
    default: Date.now,
    index: true,
  }
}, { timestamps: true });

// Ensure one record per staff-issue pair
municipalAssignmentSchema.index({ staff: 1, issue: 1 }, { unique: true });

module.exports = mongoose.model('MunicipalAssignment', municipalAssignmentSchema);
