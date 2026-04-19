-- ==========================================
-- TABEL PENILAIAN & EVALUASI PKL
-- ==========================================

-- Tabel Master Kriteria Penilaian
CREATE TABLE IF NOT EXISTS kriteria_penilaian (
  id INT AUTO_INCREMENT PRIMARY KEY,
  nama_kriteria VARCHAR(100) NOT NULL,
  bobot INT NOT NULL DEFAULT 0,
  kategori ENUM('kehadiran', 'sikap', 'kinerja', 'jurnal', 'laporan') NOT NULL,
  keterangan TEXT,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

-- Tabel Penilaian per Peserta
CREATE TABLE IF NOT EXISTS penilaian (
  id INT AUTO_INCREMENT PRIMARY KEY,
  user_id INT NOT NULL,
  periode_mulai DATE NOT NULL,
  periode_selesai DATE NOT NULL,
  kehadiran_nilai INT DEFAULT 0,
  kehadiran_keterangan TEXT,
  sikap_nilai INT DEFAULT 0,
  sikap_keterangan TEXT,
  kinerja_nilai INT DEFAULT 0,
  kinerja_keterangan TEXT,
  jurnal_nilai INT DEFAULT 0,
  jurnal_keterangan TEXT,
  laporan_nilai INT DEFAULT 0,
  laporan_keterangan TEXT,
  total_nilai INT GENERATED ALWAYS AS (
    kehadiran_nilai + sikap_nilai + kinerja_nilai + jurnal_nilai + laporan_nilai
  ) STORED,
  grade VARCHAR(2) GENERATED ALWAYS AS (
    CASE
      WHEN (kehadiran_nilai + sikap_nilai + kinerja_nilai + jurnal_nilai + laporan_nilai) >= 450 THEN 'A'
      WHEN (kehadiran_nilai + sikap_nilai + kinerja_nilai + jurnal_nilai + laporan_nilai) >= 400 THEN 'B'
      WHEN (kehadiran_nilai + sikap_nilai + kinerja_nilai + jurnal_nilai + laporan_nilai) >= 350 THEN 'C'
      WHEN (kehadiran_nilai + sikap_nilai + kinerja_nilai + jurnal_nilai + laporan_nilai) >= 300 THEN 'D'
      ELSE 'E'
    END
  ) STORED,
  status ENUM('pending', 'draft', 'final') DEFAULT 'draft',
  catatan_pembimbing TEXT,
  created_by INT,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  FOREIGN KEY (user_id) REFERENCES users_pkl(id) ON DELETE CASCADE,
  FOREIGN KEY (created_by) REFERENCES admins(id) ON DELETE SET NULL,
  UNIQUE KEY unique_penilaian_periode (user_id, periode_mulai, periode_selesai)
);

-- Insert default kriteria penilaian
INSERT INTO kriteria_penilaian (nama_kriteria, bobot, kategori, keterangan) VALUES
('Kehadiran & Disiplin', 100, 'kehadiran', 'Penilaian berdasarkan kehadiran, ketepatan waktu, dan kedisiplinan selama PKL'),
('Sikap & Perilaku', 100, 'sikap', 'Penilaian sikap, kerjasama, komunikasi, dan etika kerja'),
('Kinerja & Tanggung Jawab', 100, 'kinerja', 'Penilaian kualitas kerja, inisiatif, dan tanggung jawab'),
('Jurnal Harian', 100, 'jurnal', 'Penilaian kelengkapan dan kualitas jurnal harian yang diisi'),
('Laporan Akhir', 100, 'laporan', 'Penilaian laporan akhir PKL')
ON DUPLICATE KEY UPDATE nama_kriteria = VALUES(nama_kriteria);

-- Index untuk performa
CREATE INDEX idx_penilaian_user ON penilaian(user_id);
CREATE INDEX idx_penilaian_periode ON penilaian(periode_mulai, periode_selesai);
CREATE INDEX idx_penilaian_grade ON penilaian(grade);

-- ==========================================
-- DONE!
-- ==========================================
