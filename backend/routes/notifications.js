const express = require('express');
const router = express.Router();
const Notification = require('../models/Notification');

// Kulanıcının okunmamış bildirimlerini getirir ve okundu olarak işaretler
router.get('/unread/:userId', async (req, res) => {
  try {
    const unread = await Notification.find({ recipient: req.params.userId, read: false });
    
    if (unread.length > 0) {
      // Bulunanları okundu olarak işaretle
      await Notification.updateMany(
        { _id: { $in: unread.map(n => n._id) } },
        { $set: { read: true } }
      );
    }
    
    res.json(unread);
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
});

module.exports = router;
