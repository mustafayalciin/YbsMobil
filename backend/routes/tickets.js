const express = require('express');
const path = require('path');
const fs = require('fs');
const multer = require('multer');
const Ticket = require('../models/Ticket');
const User = require('../models/User');
const { sendPushNotifications } = require('../utils/push');

const router = express.Router();

// --- Multer Ayarları ---
const uploadsDir = path.join(__dirname, '..', 'uploads');
if (!fs.existsSync(uploadsDir)) fs.mkdirSync(uploadsDir, { recursive: true });

const storage = multer.diskStorage({
  destination: (req, file, cb) => cb(null, uploadsDir),
  filename: (req, file, cb) => {
    const ext = path.extname(file.originalname);
    cb(null, `ticket-${Date.now()}${ext}`);
  }
});

const upload = multer({
  storage,
  limits: { fileSize: 10 * 1024 * 1024 }, // 10 MB
  fileFilter: (req, file, cb) => {
    const allowed = /jpeg|jpg|png|gif|webp/;
    const ok = allowed.test(file.mimetype);
    cb(ok ? null : new Error('Sadece resim dosyaları yüklenebilir'), ok);
  }
});

// Resim silme yardımcı fonksiyonu
function deleteImage(imagePath) {
  if (!imagePath) return;
  const fullPath = path.join(__dirname, '..', imagePath);
  fs.unlink(fullPath, (err) => {
    if (err && err.code !== 'ENOENT') console.error('Resim silinemedi:', err);
  });
}

// Get all tickets (optional ?creatorId= filter)
router.get('/', async (req, res) => {
  try {
    const filter = {};
    if (req.query.creatorId) filter.creator = req.query.creatorId;
    const tickets = await Ticket.find(filter).populate('creator', 'name').populate('assignee', 'name');
    res.json(tickets);
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
});

// Create a new ticket (fotoğraf opsiyonel)
router.post('/', upload.single('image'), async (req, res) => {
  const { category, priority, description, creatorId } = req.body;
  try {
    const ticketId = '#' + Math.floor(100000 + Math.random() * 900000);
    const imagePath = req.file ? `uploads/${req.file.filename}` : null;

    const ticket = await Ticket.create({
      ticketId,
      category,
      priority,
      description,
      creator: creatorId,
      imagePath,
    });

    // --- Bildirim Gönderimleri ---
    const notifications = [];
    
    // 1. Talebi oluşturan USER'a bildirim
    const creator = await User.findById(creatorId);
    if (creator) {
      notifications.push({
        to: creator._id,
        title: 'Talep Oluşturuldu',
        body: `Talebiniz başarıyla alındı (${ticketId}).`,
      });
    }

    // 2. Tüm MANAGER'lara yeni talep bildirimi
    const managers = await User.find({ role: 'MANAGER' });
    managers.forEach(manager => {
      notifications.push({
        to: manager._id,
        title: 'Yeni Talep Geldi',
        body: `${creator ? creator.name : 'Bir kullanıcı'} yeni bir talep oluşturdu (${ticketId}). Onayınızı bekliyor.`,
      });
    });

    if (notifications.length > 0) {
      sendPushNotifications(notifications); // async (arka planda gitsin)
    }

    res.status(201).json(ticket);
  } catch (error) {
    // Hata olursa yüklenen dosyayı temizle
    if (req.file) deleteImage(`uploads/${req.file.filename}`);
    res.status(500).json({ message: error.message });
  }
});

// Get statistics for the dashboard
router.get('/stats', async (req, res) => {
  try {
    const totalOpen = await Ticket.countDocuments({ status: { $nin: ['Çözüldü', 'Reddedildi'] } });
    const totalClosed = await Ticket.countDocuments({ status: 'Çözüldü' });

    const avgResult = await Ticket.aggregate([
      { $match: { status: 'Çözüldü' } },
      { $group: { _id: null, avgMs: { $avg: { $subtract: ['$updatedAt', '$createdAt'] } } } }
    ]);
    const avgHours = avgResult.length > 0 && avgResult[0].avgMs
      ? parseFloat((avgResult[0].avgMs / (1000 * 60 * 60)).toFixed(1))
      : 0;

    const categoryStats = await Ticket.aggregate([
      {
        $group: {
          _id: '$category',
          open: { $sum: { $cond: [{ $and: [{ $ne: ['$status', 'Çözüldü'] }, { $ne: ['$status', 'Reddedildi'] }] }, 1, 0] } },
          closed: { $sum: { $cond: [{ $eq: ['$status', 'Çözüldü'] }, 1, 0] } }
        }
      }
    ]);

    const recentTickets = await Ticket.find({ status: { $nin: ['Çözüldü', 'Reddedildi'] } })
      .sort({ createdAt: -1 })
      .limit(5)
      .populate('creator', 'name');

    res.json({ openTickets: totalOpen, closedTickets: totalClosed, avgResolutionHours: avgHours, categoryStats, recentTickets });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
});

// Get a single ticket by ID
router.get('/:id', async (req, res) => {
  try {
    const ticket = await Ticket.findById(req.params.id)
      .populate('creator', 'name email')
      .populate('assignee', 'name email');
    if (!ticket) return res.status(404).json({ message: 'Talep bulunamadı' });
    res.json(ticket);
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
});

// Manager approves a ticket
router.put('/:id/approve', async (req, res) => {
  const { assigneeId, managerNote } = req.body;
  try {
    const ticket = await Ticket.findByIdAndUpdate(
      req.params.id,
      { status: 'Onaylandı', assignee: assigneeId, managerNote: managerNote || '' },
      { new: true }
    ).populate('creator', 'name email').populate('assignee', 'name email');
    if (!ticket) return res.status(404).json({ message: 'Talep bulunamadı' });

    const notifications = [];
    if (ticket.creator) {
      notifications.push({
        to: ticket.creator._id,
        title: 'Talebiniz Onaylandı',
        body: `${ticket.ticketId} numaralı talebiniz onaylandı ve işleme alınacak.`,
      });
    }
    if (ticket.assignee) {
      notifications.push({
        to: ticket.assignee._id,
        title: 'Yeni Talep Ataması',
        body: `Size yeni bir talep atandı: ${ticket.ticketId}`,
      });
    }

    if (notifications.length > 0) sendPushNotifications(notifications);

    res.json(ticket);
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
});

// Manager rejects a ticket
router.put('/:id/reject', async (req, res) => {
  const { managerNote } = req.body;
  try {
    const ticket = await Ticket.findByIdAndUpdate(
      req.params.id,
      { status: 'Reddedildi', managerNote: managerNote || '' },
      { new: true }
    ).populate('creator', 'name email').populate('assignee', 'name email');
    if (!ticket) return res.status(404).json({ message: 'Talep bulunamadı' });

    if (ticket.creator) {
      sendPushNotifications([{
        to: ticket.creator._id,
        title: 'Talebiniz Reddedildi',
        body: `${ticket.ticketId} numaralı talebiniz reddedildi.`,
      }]);
    }

    res.json(ticket);
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
});

// Update ticket status — talep çözüldüğünde fotoğrafı otomatik sil
router.put('/:id/status', async (req, res) => {
  const { status } = req.body;
  try {
    const ticket = await Ticket.findById(req.params.id);
    if (!ticket) return res.status(404).json({ message: 'Talep bulunamadı' });

    // Talep çözüldüğünde fotoğrafı sil
    if (status === 'Çözüldü' && ticket.imagePath) {
      deleteImage(ticket.imagePath);
      ticket.imagePath = null;
    }

    ticket.status = status;
    await ticket.save();

    const updated = await Ticket.findById(ticket._id)
      .populate('creator', 'name email')
      .populate('assignee', 'name email');

    const notifications = [];
    if (updated.creator) {
      let bodyText = '';
      if (status === 'İşlemde') bodyText = `${updated.ticketId} numaralı talebiniz şu an işleme alındı.`;
      if (status === 'Çözüldü') bodyText = `${updated.ticketId} numaralı talebiniz çözüldü!`;
      
      if (bodyText) {
        notifications.push({
          to: updated.creator._id,
          title: `Talep Durumu: ${status}`,
          body: bodyText,
        });
      }
    }

    if (notifications.length > 0) sendPushNotifications(notifications);

    res.json(updated);
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
});

module.exports = router;
