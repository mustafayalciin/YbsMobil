const express = require('express');
const Asset = require('../models/Asset');

const router = express.Router();

// Get all assets
router.get('/', async (req, res) => {
  try {
    const assets = await Asset.find({});
    res.json(assets);
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
});

// Create a new asset
router.post('/', async (req, res) => {
  const { type, modelName, serialNumber, assignedUser, status } = req.body;
  try {
    const asset = await Asset.create({
      type,
      modelName,
      serialNumber,
      assignedUser,
      status
    });
    res.status(201).json(asset);
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
});

module.exports = router;
