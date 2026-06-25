const express = require('express');
const jwt = require('jsonwebtoken');
const bcrypt = require('bcryptjs');
const User = require('../models/User');
const nodemailer = require('nodemailer');

const router = express.Router();

// Register
router.post('/register', async (req, res) => {
  const { name, email, password, role } = req.body;
  console.log('Register isteği geldi:', { name, email, role });
  try {
    const userExists = await User.findOne({ email });
    if (userExists) {
      return res.status(400).json({ message: 'User already exists' });
    }

    const user = await User.create({ name, email, password, role });
    if (user) {
      console.log('Kullanıcı başarıyla oluşturuldu:', user.email);
      res.status(201).json({
        _id: user._id,
        name: user.name,
        email: user.email,
        role: user.role,
        token: jwt.sign({ id: user._id }, 'secretkey', { expiresIn: '30d' }),
      });
    } else {
      res.status(400).json({ message: 'Invalid user data' });
    }
  } catch (error) {
    console.error('Register HATA:', error);
    res.status(500).json({ message: error.message });
  }
});

// Login
router.post('/login', async (req, res) => {
  const { email, password } = req.body;
  try {
    const user = await User.findOne({ email });
    if (user && (await user.matchPassword(password))) {
      res.json({
        _id: user._id,
        name: user.name,
        email: user.email,
        role: user.role,
        token: jwt.sign({ id: user._id }, 'secretkey', { expiresIn: '30d' }),
      });
    } else {
      res.status(401).json({ message: 'Invalid email or password' });
    }
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
});

// Middleware for auth
const authenticate = async (req, res, next) => {
  try {
    const token = req.headers.authorization?.split(' ')[1];
    if (!token) return res.status(401).json({ message: 'Token bulunamadı' });
    const decoded = jwt.verify(token, 'secretkey');
    req.user = await User.findById(decoded.id).select('-password');
    next();
  } catch (error) {
    res.status(401).json({ message: 'Geçersiz token' });
  }
};

// Update Profile
router.put('/profile', authenticate, async (req, res) => {
  try {
    const user = await User.findById(req.user._id);
    if (!user) return res.status(404).json({ message: 'Kullanıcı bulunamadı' });
    
    user.name = req.body.name || user.name;
    // Assuming you might add more fields later like phone, bio etc.
    const updatedUser = await user.save();
    
    res.json({
      _id: updatedUser._id,
      name: updatedUser.name,
      email: updatedUser.email,
      role: updatedUser.role,
      token: jwt.sign({ id: updatedUser._id }, 'secretkey', { expiresIn: '30d' })
    });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
});

// Update Password
router.put('/password', authenticate, async (req, res) => {
  const { currentPassword, newPassword } = req.body;
  try {
    const user = await User.findById(req.user._id);
    if (!user) return res.status(404).json({ message: 'Kullanıcı bulunamadı' });
    
    if (!(await user.matchPassword(currentPassword))) {
      return res.status(401).json({ message: 'Mevcut şifre yanlış' });
    }
    
    user.password = newPassword;
    await user.save();
    res.json({ message: 'Şifre başarıyla güncellendi' });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
});

// Get all users (for asset assignment dropdown)
router.get('/users', async (req, res) => {
  try {
    const users = await User.find({}).select('name email role').sort({ name: 1 });
    res.json(users);
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
});

// Update Push Token
router.post('/update-token', async (req, res) => {
  const { userId, token } = req.body;
  if (!userId || !token) return res.status(400).json({ message: 'Eksik parametre' });

  try {
    await User.findByIdAndUpdate(userId, { expoPushToken: token });
    res.json({ message: 'Token guncellendi' });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
});

// Forgot Password (Send Reset Link via Nodemailer Ethereal)
router.post('/forgot-password', async (req, res) => {
  const { email } = req.body;
  if (!email) return res.status(400).json({ message: 'Lütfen e-posta adresinizi girin.' });

  try {
    const user = await User.findOne({ email });
    if (!user) return res.status(404).json({ message: 'Bu e-posta adresiyle kayıtlı bir kullanıcı bulunamadı.' });

    // Rastgele token oluştur
    const resetToken = Math.random().toString(36).substring(2, 15) + Math.random().toString(36).substring(2, 15);
    
    // Token'ı ve süresini (1 saat) veritabanına kaydet
    user.resetPasswordToken = resetToken;
    user.resetPasswordExpire = Date.now() + 3600000; // 1 saat
    await user.save();

    // Dinamik IP adresi bul (localhost yerine ağdaki IP'yi almak için)
    const os = require('os');
    const interfaces = os.networkInterfaces();
    let ipAddress = 'localhost';
    for (const devName in interfaces) {
      const iface = interfaces[devName];
      for (let i = 0; i < iface.length; i++) {
        const alias = iface[i];
        if (alias.family === 'IPv4' && alias.address !== '127.0.0.1' && !alias.internal) {
          ipAddress = alias.address;
          break;
        }
      }
    }

    const resetLink = `http://${ipAddress}:${process.env.PORT || 5000}/api/auth/reset-password-page?token=${resetToken}`;

    // Eğer .env dosyasında EMAIL_USER tanımlıysa ve varsayılan değer değilse onu kullan, yoksa Ethereal (Test) kullan
    let transporter;
    const isRealEmail = process.env.EMAIL_USER && process.env.EMAIL_USER.includes('@') && process.env.EMAIL_USER !== 'sizin_gercek_mailiniz@gmail.com';

    if (isRealEmail) {
      transporter = nodemailer.createTransport({
        service: 'gmail',
        auth: {
          user: process.env.EMAIL_USER,
          pass: process.env.EMAIL_PASS,
        },
      });
    } else {
      let testAccount = await nodemailer.createTestAccount();
      transporter = nodemailer.createTransport({
        host: "smtp.ethereal.email",
        port: 587,
        secure: false,
        auth: {
          user: testAccount.user,
          pass: testAccount.pass,
        },
      });
    }

    let info = await transporter.sendMail({
      from: `"HelpUP Destek" <${isRealEmail ? process.env.EMAIL_USER : 'noreply@helpup.com'}>`,
      to: email,
      subject: "HelpUP - Şifre Sıfırlama Bağlantısı",
      text: `Merhaba ${user.name},\n\nŞifrenizi sıfırlamak için aşağıdaki bağlantıya tıklayın:\n${resetLink}\n\nBu işlemi siz talep etmediyseniz bu maili dikkate almayınız.`,
      html: `
        <div style="font-family: Arial, sans-serif; padding: 20px; color: #333;">
          <h2>Merhaba ${user.name},</h2>
          <p>Şifrenizi sıfırlamak için aşağıdaki butona tıklayarak yeni şifrenizi belirleyebilirsiniz.</p>
          <a href="${resetLink}" style="display:inline-block; padding:12px 25px; background-color:#6366f1; color:#fff; text-decoration:none; border-radius:5px; font-weight: bold; margin: 10px 0;">Yeni Şifre Belirle</a>
          <br/><br/>
          <p>Eğer butona tıklayamıyorsanız şu bağlantıyı tarayıcınıza kopyalayabilirsiniz:<br/>
          <a href="${resetLink}">${resetLink}</a></p>
          <p style="color: #888; font-size: 12px;">Bu link 1 saat süreyle geçerlidir. Bu işlemi siz talep etmediyseniz lütfen bu maili dikkate almayın.</p>
        </div>
      `,
    });

    console.log("Mesaj gönderildi: %s", info.messageId);
    
    let responseObj = { message: 'Şifre sıfırlama bağlantısı e-posta adresinize gönderildi.' };
    
    // Eğer Ethereal kullanıldıysa linki logla ve frontend'e dön
    if (!isRealEmail) {
      const previewUrl = nodemailer.getTestMessageUrl(info);
      console.log("Önizleme URL (Preview URL): %s", previewUrl);
      responseObj.previewUrl = previewUrl;
      responseObj.message = 'Test maili sunucuya gönderildi. (Giriş sayfasında Dev Notu açılacaktır)';
    }

    res.json(responseObj);
  } catch (error) {
    console.error('Nodemailer Error:', error);
    res.status(500).json({ message: 'E-posta gönderilirken bir hata oluştu.', error: error.message });
  }
});

// GET: HTML Şifre Sıfırlama Sayfası Sunan Route
router.get('/reset-password-page', async (req, res) => {
  const { token } = req.query;
  if (!token) return res.status(400).send('<h1>Hata: Geçersiz bağlantı (Token eksik)</h1>');

  const user = await User.findOne({ 
    resetPasswordToken: token,
    resetPasswordExpire: { $gt: Date.now() } // Süresi dolmamış
  });

  if (!user) {
    return res.status(400).send('<h1>Hata: Bu bağlantı geçersiz veya süresi dolmuş.</h1><p>Lütfen uygulamadan tekrar şifre sıfırlama isteğinde bulunun.</p>');
  }

  // Kullanıcıya şifresini girebileceği basit bir HTML sayfası sunuyoruz
  const htmlForm = `
    <!DOCTYPE html>
    <html lang="tr">
    <head>
      <meta charset="UTF-8">
      <meta name="viewport" content="width=device-width, initial-scale=1.0">
      <title>HelpUP - Yeni Şifre Belirle</title>
      <style>
        body { font-family: 'Segoe UI', Tahoma, Geneva, Verdana, sans-serif; background-color: #0f0c29; color: #fff; display: flex; justify-content: center; align-items: center; height: 100vh; margin: 0; }
        .card { background-color: rgba(255, 255, 255, 0.05); border: 1px solid rgba(255, 255, 255, 0.1); padding: 30px; border-radius: 15px; width: 90%; max-width: 400px; text-align: center; }
        input { width: 90%; padding: 12px; margin: 15px 0; border-radius: 8px; border: none; outline: none; font-size: 16px; background-color: #1e1e3d; color: #fff; }
        button { background-color: #6366f1; color: white; padding: 12px 20px; border: none; border-radius: 8px; font-size: 16px; cursor: pointer; width: 100%; font-weight: bold; }
        button:hover { background-color: #4f46e5; }
      </style>
    </head>
    <body>
      <div class="card">
        <h2>Yeni Şifrenizi Girin</h2>
        <form action="/api/auth/reset-password" method="POST">
          <input type="hidden" name="token" value="${token}" />
          <input type="password" name="password" placeholder="Yeni Şifreniz" required minlength="6" />
          <button type="submit">Şifreyi Güncelle</button>
        </form>
      </div>
    </body>
    </html>
  `;
  res.send(htmlForm);
});

// POST: HTML Formundan Gelen Yeni Şifreyi Kaydetme Route
router.post('/reset-password', express.urlencoded({ extended: true }), async (req, res) => {
  const { token, password } = req.body;

  try {
    const user = await User.findOne({ 
      resetPasswordToken: token,
      resetPasswordExpire: { $gt: Date.now() }
    });

    if (!user) {
      return res.status(400).send('<h1>Hata: Bu bağlantı geçersiz veya süresi dolmuş.</h1>');
    }

    // Şifreyi güncelle (User modelindeki pre-save middleware otomatik hash'leyecektir)
    user.password = password;
    user.resetPasswordToken = undefined;
    user.resetPasswordExpire = undefined;
    await user.save();

    res.send(`
      <div style="font-family: sans-serif; text-align: center; padding: 50px; background-color: #0f0c29; color: #fff; height: 100vh; margin: 0;">
        <h1 style="color: #2ecc71;">Başarılı! 🎉</h1>
        <h2>Şifreniz başarıyla değiştirildi.</h2>
        <p>Artık mobil uygulamaya dönerek yeni şifrenizle giriş yapabilirsiniz.</p>
      </div>
    `);
  } catch (error) {
    res.status(500).send('<h1>Sunucu Hatası</h1><p>' + error.message + '</p>');
  }
});

module.exports = router;
