const mongoose = require('mongoose');

const assetSchema = new mongoose.Schema({
  type: {
    type: String,
    required: true,
  },
  modelName: {
    type: String,
    required: true,
  },
  serialNumber: {
    type: String,
    required: true,
    unique: true,
  },
  assignedUser: {
    type: String,
    default: 'Depoda'
  },
  status: {
    type: String,
    default: 'Boşta',
  }
}, { timestamps: true });

const Asset = mongoose.model('Asset', assetSchema);
module.exports = Asset;
