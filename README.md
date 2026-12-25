# Hayat Lokantası — Restoran Masa Rezervasyon Sistemi

> *"Hayatın tadı, zamanın yavaşladığı sofralarda.."*

**BMB315 Web Programlama** dersi kapsamında geliştirilen full-stack restoran masa rezervasyon ve menü yönetim uygulamasıdır. Müşteriler interaktif restoran krokisi üzerinden uygun masaları görerek tarih ve saat bazlı rezervasyon oluşturabilir, menüyü inceleyebilir ve bütçelerine göre "Şefin Tavsiyesi" sofra önerisi alabilir; yöneticiler ise masa, menü ve tüm rezervasyon süreçlerini tek panelden yönetebilir.

## Temel Özellikler

* **İnteraktif Restoran Krokisi:** Pencere Kenarı, İç Mekan, Teras ve Bahçe bölgelerini içeren 29 masalık mimari kroki üzerinde seçilen tarih ve saatteki dolu/müsait masalar canlı olarak gösterilir; çakışan rezervasyonlar engellenir.
* **Şefin Tavsiyesi (Dinamik Menü Önerisi):** Veritabanındaki menü öğelerinden Başlangıç, Ana Yemek ve Tatlı/İçecek kombinasyonları oluşturur; tekil yemek yenileme ve maksimum bütçe (₺) filtresi sunar.
* **Menü & Rezervasyon Listeleme:** Arama, kategori/durum/tarih filtreleme ve sayfalama (pagination) desteği.
* **Kimlik Doğrulama & Rol Bazlı Yetkilendirme:** `bcryptjs` ile tek yönlü şifre hashleme, JWT tabanlı oturum yönetimi ve iki ayrı rol (`admin`, `customer`).
* **`robots.txt` Uyumlu Web Scraping:** Başlangıç menü verileri `robots-parser` ile `robots.txt` kuralları kontrol edildikten sonra Cheerio kullanılarak içe aktarılır.
* **Responsive Tasarım:** Masaüstü, tablet ve mobil ekranlara uyumlu arayüz, mobil hamburger menü ve yatay kaydırılabilir kroki görünümü.
* **Otomatik API Testleri:** Jest ve Supertest ile 6 adet uçtan uca API testi.

## Kullanılan Teknolojiler

| Katman | Teknolojiler |
| :--- | :--- |
| **Ön Yüz (Frontend)** | React 19, Vite, React Router DOM, Context API, Semantik HTML5, CSS3 |
| **Arka Yüz (Backend)** | Node.js, Express.js, express-validator, CORS, dotenv |
| **Veritabanı** | MySQL (MariaDB / XAMPP), Sequelize ORM (`mysql2`) |
| **Güvenlik** | `bcryptjs` (şifre hashleme), `jsonwebtoken` (JWT), ORM parametreli sorgular, `.env` gizli yapılandırma |
| **Web Scraping** | Cheerio, `robots-parser` |
| **Test** | Jest, Supertest |

## Proje Yapısı

```text
restoran-rezervasyon/
├── client/                  # React + Vite ön yüz uygulaması
│   ├── public/              # Statik görseller ve SVG ikonlar
│   └── src/
│       ├── components/      # Navbar, ProtectedRoute
│       ├── context/         # AuthContext (JWT oturum yönetimi)
│       ├── pages/           # Ana Sayfa, Menü, Şefin Tavsiyesi, Masalar, Rezervasyonlar, Giriş/Kayıt
│       └── services/        # API istemcisi (api.js)
├── server/                  # Node.js + Express REST API
│   ├── database/            # sema.sql (veritabanı şema betiği)
│   ├── src/
│   │   ├── config/          # Sequelize MySQL bağlantısı
│   │   ├── middleware/      # JWT doğrulama ve admin yetkilendirme
│   │   ├── models/          # User, Table, Reservation, MenuItem (FK ilişkili)
│   │   ├── routes/          # auth, tables, menu, reservations uç noktaları
│   │   └── scripts/         # seed.js (örnek veriler) ve scrapeMenu.js (web scraping)
│   └── tests/               # api.test.js (Jest + Supertest)
├── screenshots/             # Uygulama ekran görüntüleri
└── README.md
```

## Kurulum ve Çalıştırma

### 1. Gereksinimler

* [Node.js](https://www.google.com/search?q=https%3A%2F%2Fnodejs.org%2F) (v18 veya üzeri)
* MySQL / MariaDB (örneğin [XAMPP](https://www.google.com/search?q=https%3A%2F%2Fwww.apachefriends.org%2F))

### 2. Veritabanını Oluşturma

1. MySQL sunucusunu (XAMPP üzerinden) başlatın.
2. phpMyAdmin veya MySQL istemcisinde `restoran_db` adında (`utf8mb4_unicode_ci`) bir veritabanı oluşturun.
3. İsterseniz `server/database/sema.sql` dosyasını içe aktarabilirsiniz (uygulama ilk açılışta Sequelize ile tabloları otomatik olarak da senkronize eder).

### 3. Arka Yüz (Server) Kurulumu

```bash
cd server
npm install
```

`server/.env.example` dosyasını kopyalayarak `server/.env` dosyasını oluşturun ve kendi MySQL bilgileriniz ile bir `JWT_SECRET` değeri girin:

```env
PORT=5000
DB_HOST=localhost
DB_PORT=3306
DB_NAME=restoran_db
DB_USER=root
DB_PASS=
JWT_SECRET=guclu_bir_gizli_anahtar
```

Örnek kullanıcı ve masa verilerini yüklemek, ardından menüyü `robots.txt` uyumlu scraper ile içe aktarmak için:

```bash
npm run seed
npm run scrape
```

Sunucuyu başlatın (`http://localhost:5000`):

```bash
npm run dev
```

### 4. Ön Yüz (Client) Kurulumu

Yeni bir terminal açıp `client` klasörüne geçin:

```bash
cd client
npm install
npm run dev
```

Tarayıcıda `http://localhost:5173` adresini açın. *(Vite geliştirme sunucusu `/api` isteklerini otomatik olarak `http://localhost:5000` adresine yönlendirir.)*

### 5. Otomatik Testleri Çalıştırma

MySQL sunucusu açıkken `server` klasöründe aşağıdaki komutu çalıştırın:

```bash
cd server
npm test
```

## Örnek Kullanıcı Bilgileri

`npm run seed` komutu çalıştırıldığında aşağıdaki iki örnek hesap oluşturulur:

| Rol | E-posta | Şifre | Yetkiler |
| :--- | :--- | :--- | :--- |
| **Yönetici (`admin`)** | `admin@hayatlokantasi.com` | `admin123` | Masa ekleme/silme, menü ekleme/silme, tüm rezervasyonları onaylama/iptal etme/düzenleme |
| **Müşteri (`customer`)** | `musteri@hayatlokantasi.com` | `musteri123` | Menü ve şefin tavsiyesini inceleme, kendi rezervasyonlarını oluşturma/düzenleme/iptal etme |

## API Uç Noktaları Özeti

* **Kimlik Doğrulama (`/api/auth`):** `POST /register`, `POST /login`, `GET /me`
* **Masalar (`/api/tables`):** `GET /`, `GET /occupied`, `GET /:id`, `POST /` (admin), `PUT /:id` (admin), `DELETE /:id` (admin)
* **Menü (`/api/menu`):** `GET /`, `GET /categories`, `GET /:id`, `POST /` (admin), `PUT /:id` (admin), `DELETE /:id` (admin)
* **Rezervasyonlar (`/api/reservations`):** `GET /` (arama, durum, tarih filtresi ve sayfalama), `GET /:id`, `POST /`, `PUT /:id`, `PATCH /:id/status`, `DELETE /:id`
* **Sistem:** `GET /api/health`

## Ekran Görüntüleri

### Ana Sayfa
![](screenshots/ana_sayfa.png)

### Menü
![](screenshots/menu.png)

### Şefin Tavsiyesi
![](screenshots/sefin_tavsiyesi.png)

### Yeni Rezervasyon Oluşturma ve Restoran Krokisi
![](screenshots/yeni_rezervasyon.png)


## Gelecek Geliştirmeler

* Kayıt ve şifre sıfırlama süreçleri için SMTP tabanlı e-posta doğrulama entegrasyonu
* Kayıt sırasında güçlü şifre politikası (büyük harf, rakam ve özel karakter zorunluluğu)

## Yapay Zeka Kullanım Beyanı

Bu projenin geliştirme sürecinde mimari planlama, hata ayıklama ve bazı teknik kavramların netleştirilmesi aşamalarında rehberlik ve referans amacıyla Google Gemini yapay zeka asistanından destek alınmıştır. Tüm kodlar tarafımca incelenmiş, geliştirilmiş, yerelde çalıştırılarak test edilmiş ve projeye entegre edilmiştir. 
