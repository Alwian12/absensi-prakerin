-- ==========================================
-- DATABASE CONSTRAINTS - DATA CONSISTENCY
-- ==========================================

-- Pastikan semua tabel menggunakan foreign key dengan CASCADE
-- untuk menjaga konsistensi data

-- 1. Update tabel admins - tambah ON DELETE/UPDATE CASCADE
ALTER TABLE admins 
DROP FOREIGN KEY IF EXISTS admins_ibfk_1;

ALTER TABLE admins 
ADD CONSTRAINT fk_admins_unit 
FOREIGN KEY (unit_id) REFERENCES unit_kantor(id) 
ON DELETE SET NULL 
ON UPDATE CASCADE;

-- 2. Update tabel users_pkl - tambah ON DELETE/UPDATE CASCADE  
ALTER TABLE users_pkl 
DROP FOREIGN KEY IF EXISTS users_pkl_ibfk_1;

ALTER TABLE users_pkl 
ADD CONSTRAINT fk_users_unit 
FOREIGN KEY (unit_id) REFERENCES unit_kantor(id) 
ON DELETE SET NULL 
ON UPDATE CASCADE;

-- 3. Update tabel absensi - tambah ON DELETE CASCADE
-- Jika peserta dihapus, semua absensinya juga dihapus
ALTER TABLE absensi 
DROP FOREIGN KEY IF EXISTS absensi_ibfk_1;

ALTER TABLE absensi 
ADD CONSTRAINT fk_absensi_user 
FOREIGN KEY (user_id) REFERENCES users_pkl(id) 
ON DELETE CASCADE 
ON UPDATE CASCADE;

-- 4. Update tabel jurnal - tambah ON DELETE CASCADE
ALTER TABLE jurnal 
DROP FOREIGN KEY IF EXISTS jurnal_ibfk_1;

ALTER TABLE jurnal 
ADD CONSTRAINT fk_jurnal_user 
FOREIGN KEY (user_id) REFERENCES users_pkl(id) 
ON DELETE CASCADE 
ON UPDATE CASCADE;

-- 5. Update tabel izin - tambah ON DELETE CASCADE
ALTER TABLE izin 
DROP FOREIGN KEY IF EXISTS izin_ibfk_1;

ALTER TABLE izin 
ADD CONSTRAINT fk_izin_user 
FOREIGN KEY (user_id) REFERENCES users_pkl(id) 
ON DELETE CASCADE 
ON UPDATE CASCADE;

-- ==========================================
-- INDEXES FOR PERFORMANCE
-- ==========================================

-- Index untuk absensi (sering dicari berdasarkan user dan tanggal)
CREATE INDEX IF NOT EXISTS idx_absensi_user_date ON absensi(user_id, tanggal);

-- Index untuk jurnal (sering dicari berdasarkan user dan tanggal)
CREATE INDEX IF NOT EXISTS idx_jurnal_user_date ON jurnal(user_id, tanggal);

-- Index untuk izin (sering dicari berdasarkan user dan status)
CREATE INDEX IF NOT EXISTS idx_izin_user_status ON izin(user_id, status);

-- ==========================================
-- DATA CLEANUP - Hapus data orphan
-- ==========================================

-- Hapus absensi yang user_id-nya tidak ada di users_pkl
DELETE FROM absensi 
WHERE user_id NOT IN (SELECT id FROM users_pkl);

-- Hapus jurnal yang user_id-nya tidak ada di users_pkl
DELETE FROM jurnal 
WHERE user_id NOT IN (SELECT id FROM users_pkl);

-- Hapus izin yang user_id-nya tidak ada di users_pkl
DELETE FROM izin 
WHERE user_id NOT IN (SELECT id FROM users_pkl);

-- Set NULL untuk admins yang unit_id-nya tidak ada di unit_kantor
UPDATE admins 
SET unit_id = NULL 
WHERE unit_id IS NOT NULL 
AND unit_id NOT IN (SELECT id FROM unit_kantor);

-- Set NULL untuk users_pkl yang unit_id-nya tidak ada di unit_kantor
UPDATE users_pkl 
SET unit_id = NULL 
WHERE unit_id IS NOT NULL 
AND unit_id NOT IN (SELECT id FROM unit_kantor);

-- ==========================================
-- DEFAULT DATA CHECK
-- ==========================================

-- Pastikan minimal ada 1 unit kantor
INSERT INTO unit_kantor (id, nama_unit, alamat, latitude, longitude, radius_meter)
SELECT 1, 'Dinas Kominfo', 'Jl. Example No. 123', -6.2088, 106.8456, 100
WHERE NOT EXISTS (SELECT 1 FROM unit_kantor WHERE id = 1);

-- Pastikan minimal ada 1 admin (jika tabel kosong)
INSERT INTO admins (id, nama, username, password, unit_id)
SELECT 1, 'Administrator', 'admin', '$2a$10$92IXUNpkjO0rOQ5byMi.Ye4oKoEa3Ro9llC/.og/at2.uheWG/igi', 1
WHERE NOT EXISTS (SELECT 1 FROM admins WHERE id = 1);

-- Pastikan minimal ada 1 peserta demo (jika tabel kosong)
INSERT INTO users_pkl (id, nama, email, password, asal_sekolah, jurusan, tanggal_mulai, tanggal_selesai, unit_id, status)
SELECT 1, 'Peserta Demo', 'pkl@demo.com', '$2a$10$8K1p/aOW0eOh8qDZ3jZ.R.T.zQYlOBxqoqHFI5EL0ZK1ZzR0pQ5iK', 'SMK Demo', 'RPL', '2024-01-01', '2024-06-30', 1, 'aktif'
WHERE NOT EXISTS (SELECT 1 FROM users_pkl WHERE id = 1);

-- ==========================================
-- DONE!
-- ==========================================
