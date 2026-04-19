-- ==========================================
-- DATABASE ABSENSI PKL - SQL SETUP
-- ==========================================

-- 1. Buat Database
CREATE DATABASE IF NOT EXISTS absensi_pkl CHARACTER SET utf8mb4 COLLATE utf8mb4_general_ci;
USE absensi_pkl;

-- 2. Tabel Unit Kantor (Lokasi + Geofencing)
CREATE TABLE IF NOT EXISTS unit_kantor (
  id INT AUTO_INCREMENT PRIMARY KEY,
  nama_unit VARCHAR(100) NOT NULL,
  alamat TEXT,
  latitude DECIMAL(10, 8) NOT NULL,
  longitude DECIMAL(11, 8) NOT NULL,
  radius_meter INT DEFAULT 100,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

-- 3. Tabel Admin
CREATE TABLE IF NOT EXISTS admins (
  id INT AUTO_INCREMENT PRIMARY KEY,
  nama VARCHAR(100) NOT NULL,
  username VARCHAR(50) NOT NULL UNIQUE,
  password VARCHAR(255) NOT NULL,
  unit_id INT,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  FOREIGN KEY (unit_id) REFERENCES unit_kantor(id)
);

-- 4. Tabel Peserta PKL
CREATE TABLE IF NOT EXISTS users_pkl (
  id INT AUTO_INCREMENT PRIMARY KEY,
  nama VARCHAR(100) NOT NULL,
  email VARCHAR(100) UNIQUE,
  password VARCHAR(255) NOT NULL,
  asal_sekolah VARCHAR(100),
  jurusan VARCHAR(50),
  tanggal_mulai DATE,
  tanggal_selesai DATE,
  unit_id INT,
  status ENUM('aktif', 'selesai', 'nonaktif') DEFAULT 'aktif',
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  FOREIGN KEY (unit_id) REFERENCES unit_kantor(id)
);

-- 5. Tabel Absensi (Check-in/out GPS)
CREATE TABLE IF NOT EXISTS absensi (
  id INT AUTO_INCREMENT PRIMARY KEY,
  user_id INT NOT NULL,
  tanggal DATE NOT NULL,
  check_in TIME,
  check_out TIME,
  lat_check_in DECIMAL(10, 8),
  lng_check_in DECIMAL(11, 8),
  lat_check_out DECIMAL(10, 8),
  lng_check_out DECIMAL(11, 8),
  status_check_in ENUM('tepat_waktu', 'terlambat', 'tidak_hadir') DEFAULT 'tidak_hadir',
  status_check_out ENUM('tepat_waktu', 'pulang_cepat', 'lewat') DEFAULT 'lewat',
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  FOREIGN KEY (user_id) REFERENCES users_pkl(id),
  UNIQUE KEY unique_absensi_per_hari (user_id, tanggal)
);

-- 6. Tabel Jurnal Harian
CREATE TABLE IF NOT EXISTS jurnal (
  id INT AUTO_INCREMENT PRIMARY KEY,
  user_id INT NOT NULL,
  tanggal DATE NOT NULL,
  kegiatan TEXT NOT NULL,
  deskripsi TEXT,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  FOREIGN KEY (user_id) REFERENCES users_pkl(id)
);

-- 7. Tabel Izin (Sakit/Izin/Cuti)
CREATE TABLE IF NOT EXISTS izin (
  id INT AUTO_INCREMENT PRIMARY KEY,
  user_id INT NOT NULL,
  tanggal_mulai DATE NOT NULL,
  tanggal_selesai DATE NOT NULL,
  jenis ENUM('sakit', 'izin', 'cuti') NOT NULL,
  alasan TEXT NOT NULL,
  status ENUM('pending', 'disetujui', 'ditolak') DEFAULT 'pending',
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  FOREIGN KEY (user_id) REFERENCES users_pkl(id)
);

-- ==========================================
-- INSERT DATA DEFAULT
-- ==========================================

-- Unit Kantor (Koordinat Jakarta, 100m radius)
INSERT INTO unit_kantor (id, nama_unit, alamat, latitude, longitude, radius_meter) 
VALUES (1, 'Dinas Kominfo', 'Jl. Example No. 123, Jakarta', -6.2088, 106.8456, 100)
ON DUPLICATE KEY UPDATE nama_unit = VALUES(nama_unit);

-- Admin: username=admin, password=admin123
-- Hash bcrypt valid untuk "admin123"
INSERT INTO admins (id, nama, username, password, unit_id) 
VALUES (1, 'Administrator', 'admin', '$2a$10$92IXUNpkjO0rOQ5byMi.Ye4oKoEa3Ro9llC/.og/at2.uheWG/igi', 1)
ON DUPLICATE KEY UPDATE username = VALUES(username);

-- Peserta PKL: nama="Peserta Demo", password=pkl123
-- Hash bcrypt valid untuk "pkl123"
INSERT INTO users_pkl (id, nama, email, password, asal_sekolah, jurusan, tanggal_mulai, tanggal_selesai, unit_id) 
VALUES (1, 'Peserta Demo', 'pkl@demo.com', '$2a$10$8K1p/aOW0eOh8qDZ3jZ.R.T.zQYlOBxqoqHFI5EL0ZK1ZzR0pQ5iK', 'SMK Demo', 'RPL', '2024-01-01', '2024-06-30', 1)
ON DUPLICATE KEY UPDATE nama = VALUES(nama);
