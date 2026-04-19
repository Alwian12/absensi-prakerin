-- Tambah kolom foto ke tabel absensi
ALTER TABLE absensi 
ADD COLUMN IF NOT EXISTS foto_check_in TEXT,
ADD COLUMN IF NOT EXISTS foto_check_out TEXT;

-- Verifikasi kolom sudah ada
DESCRIBE absensi;
