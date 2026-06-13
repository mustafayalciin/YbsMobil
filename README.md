# YbsMobil

React Native (Expo) tabanlı mobil uygulama projesi. Proje **frontend** ve **backend** olmak üzere iki ayrı modülden oluşmaktadır.

---

## 📁 Proje Yapısı

```
YbsMobil-master/
├── frontend/          # React Native (Expo) mobil uygulaması
│   ├── App.js
│   ├── index.js
│   ├── app.json
│   ├── assets/        # Görseller, ikonlar
│   ├── src/
│   │   ├── components/    # Tekrar kullanılabilir bileşenler
│   │   ├── constants/     # Renkler, sabit değerler
│   │   ├── navigation/    # Navigasyon yapısı
│   │   ├── screens/       # Ekranlar
│   │   └── styles/        # Global stiller
│   └── package.json
│
├── backend/           # Express.js REST API
│   ├── index.js       # Sunucu giriş noktası
│   ├── models/        # Mongoose modelleri
│   ├── routes/        # API rotaları
│   ├── .env           # Ortam değişkenleri (git'e eklenmez)
│   ├── .env.example   # Örnek ortam değişkenleri
│   └── package.json
│
└── README.md
```

---

## 🚀 Kurulum ve Çalıştırma

### Backend

```bash
cd backend
npm install
# .env.example dosyasını .env olarak kopyala ve düzenle
cp .env.example .env
npm run dev       # Geliştirme (nodemon ile)
npm run start     # Prodüksiyon
```

### Frontend

```bash
cd frontend
npm install
npx expo start    # Expo geliştirme sunucusu
```

---

## 🛠️ Teknoloji Yığını

| Katman    | Teknoloji                          |
|-----------|------------------------------------|
| Frontend  | React Native, Expo                 |
| Backend   | Node.js, Express.js                |
| Veritabanı| MongoDB (Mongoose)                 |
| Auth      | JWT (jsonwebtoken), bcryptjs       |

---

## 📡 API Endpointleri

| Method | Endpoint              | Açıklama               |
|--------|-----------------------|------------------------|
| POST   | `/api/auth/login`     | Kullanıcı girişi       |
| POST   | `/api/auth/register`  | Kullanıcı kaydı        |
| GET    | `/api/tickets`        | Talepleri listele      |
| POST   | `/api/tickets`        | Yeni talep oluştur     |
| GET    | `/api/assets`         | Varlıkları listele     |
| GET    | `/api/reports`        | Raporları listele      |
