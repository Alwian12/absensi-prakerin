-- ==========================================
-- TABEL EVENTS/KALENDER KEGIATAN
-- ==========================================

-- Buat tabel events
CREATE TABLE IF NOT EXISTS events (
  id INT AUTO_INCREMENT PRIMARY KEY,
  judul VARCHAR(200) NOT NULL,
  deskripsi TEXT,
  tanggal_mulai DATE NOT NULL,
  tanggal_selesai DATE NOT NULL,
  tipe ENUM('kegiatan', 'rapat', 'libur', 'deadline', 'lainnya') DEFAULT 'kegiatan',
  warna ENUM('blue', 'green', 'red', 'yellow', 'purple', 'orange', 'pink') DEFAULT 'blue',
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP
);

-- Index untuk performa
CREATE INDEX idx_events_tanggal ON events(tanggal_mulai, tanggal_selesai);
CREATE INDEX idx_events_tipe ON events(tipe);

-- ==========================================
-- DATA CONTOH
-- ==========================================

-- Insert beberapa event contoh
INSERT INTO events (judul, deskripsi, tanggal_mulai, tanggal_selesai, tipe, warna) VALUES
('Rapat Koordinasi PKL', 'Rapat evaluasi peserta PKL bulanan', CURDATE() + INTERVAL 2 DAY, CURDATE() + INTERVAL 2 DAY, 'rapat', 'blue'),
('Workshop IT Security', 'Pelatihan keamanan sistem informasi', CURDATE() + INTERVAL 5 DAY, CURDATE() + INTERVAL 5 DAY, 'kegiatan', 'green'),
('Pengumpulan Laporan', 'Deadline pengumpulan laporan akhir PKL', CURDATE() + INTERVAL 14 DAY, CURDATE() + INTERVAL 14 DAY, 'deadline', 'red')
ON DUPLICATE KEY UPDATE judul = VALUES(judul);

-- ==========================================
-- DONE!
-- ==========================================
