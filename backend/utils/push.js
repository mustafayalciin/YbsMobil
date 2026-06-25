const Notification = require('../models/Notification');

/**
 * Expo push token yerine bildirimleri veritabanina kaydeder (Polling icin)
 * @param {Array} messages - { to: 'UserId', title: 'Başlık', body: 'Mesaj' }
 */
const sendPushNotifications = async (messages) => {
  for (let msg of messages) {
    if (!msg.to) continue;
    try {
      await Notification.create({
        recipient: msg.to,
        title: msg.title,
        body: msg.body,
        read: false
      });
    } catch (e) {
      console.error('Bildirim kaydedilemedi:', e);
    }
  }
};

module.exports = {
  sendPushNotifications
};
