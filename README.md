# Absensi PKL - Dinas Kominfo

Sistem absensi berbasis GPS untuk peserta PKL di Dinas Kominfo.

## Tech Stack

- **Backend**: Node.js + Express + MySQL
- **Frontend**: React + Vite + TailwindCSS
- **Maps**: Leaflet.js (OpenStreetMap)
- **Charts**: Recharts

## Fitur

- **Absensi GPS**: Check-in/out dengan validasi geofencing (100m radius)
- **Jurnal Harian**: Catatan kegiatan PKL
- **Pengajuan Izin**: Sakit, izin tidak masuk, cuti
- **Dashboard Admin**: Statistik, grafik, manajemen peserta
- **Export Laporan**: PDF dan Excel

## Cara Install & Run (Laragon)

### 1. Setup Database MySQL

Buka phpMyAdmin di Laragon (`http://localhost/phpmyadmin`), buat database kosong:
- Nama database: `absensi_pkl`
- Collation: `utf8mb4_general_ci`

### 2. Install Backend

```bash
cd C:\laragon\www\absensi-pkl\backend
npm install
npm start
```

Backend akan berjalan di `http://localhost:3000`
Database akan otomatis diinisialisasi saat pertama kali run.

### 3. Install Frontend

Buka terminal baru:

```bash
cd C:\laragon\www\absensi-pkl\frontend
npm install
npm run dev
```

Frontend akan berjalan di `http://localhost:5173`

### 4. Akses Aplikasi

Buka browser:
- **Peserta PKL**: `http://localhost:5173/login`
- **Admin**: `http://localhost:5173/admin/login`

## Login Default

| Role | Username/Nama | Password |
|------|--------------|----------|
| Admin | admin | admin123 |
| Peserta PKL | Peserta Demo | pkl123 |

## Struktur Folder

```
absensi-pkl/
├── backend/
│   ├── server.js          # Entry point
│   ├── routes/            # API routes
│   ├── middleware/        # Auth middleware
│   ├── utils/             # Utilities (geofencing)
│   └── config/            # Database config
├── frontend/
│   ├── src/
│   │   ├── pages/         # React pages
│   │   ├── components/    # React components
│   │   └── utils/         # API config
│   └── index.html
└── README.md
```

## Konfigurasi Geofencing

Edit koordinat kantor di file `backend/server.js` (bagian `initDatabase`):

```javascript
INSERT INTO unit_kantor (nama_unit, alamat, latitude, longitude, radius_meter) 
VALUES ('Dinas Kominfo', 'Jl. Contoh No. 123', -6.2088, 106.8456, 100)
```

Ubah `latitude` dan `longitude` sesuai lokasi kantor.

## Build untuk Production

```bash
cd C:\laragon\www\absensi-pkl\frontend
npm run build
```

Hasil build akan ada di `backend/public/`. Akses via Laragon: `http://localhost/absensi-pkl`

## Troubleshooting

### MySQL Connection Error
Pastikan MySQL di Laragon sudah running (port 3306).

### GPS Tidak Berfungsi
Pastikan browser mengizinkan akses lokasi. Gunakan HTTPS untuk production.

### Port 3000/5173 sudah digunakan
Ubah port di file `.env` (backend) atau `vite.config.js` (frontend).

## License

MIT License - Dinas Kominfo
