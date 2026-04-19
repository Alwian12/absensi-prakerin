-- ==========================================
-- LIBUR NASIONAL INDONESIA 2025-2026
-- ==========================================

-- Hapus libur lama yang salah (jika ada)
DELETE FROM events WHERE tipe = 'holiday';

-- Insert libur nasional 2025
INSERT INTO events (judul, deskripsi, tanggal_mulai, tanggal_selesai, tipe, warna) VALUES
('Tahun Baru 2025', 'Tahun Baru Masehi', '2025-01-01', '2025-01-01', 'holiday', 'red'),
('Isra Mi\'raj', 'Isra Mi\'raj Nabi Muhammad SAW', '2025-01-27', '2025-01-27', 'holiday', 'red'),
('Tahun Baru Imlek', 'Tahun Baru Imlek 2576 Kongzili', '2025-01-29', '2025-01-29', 'holiday', 'red'),
('Hari Raya Nyepi', 'Hari Raya Nyepi Tahun Baru Saka 1947', '2025-03-29', '2025-03-29', 'holiday', 'red'),
('Wafat Isa Almasih', 'Jumat Agung / Wafat Isa Almasih', '2025-04-18', '2025-04-18', 'holiday', 'red'),
('Hari Paskah', 'Hari Kebangkitan Isa Almasih', '2025-04-20', '2025-04-20', 'holiday', 'red'),
('Hari Buruh', 'Hari Buruh Internasional', '2025-05-01', '2025-05-01', 'holiday', 'red'),
('Hari Raya Waisak', 'Hari Raya Trisuci Waisak', '2025-05-12', '2025-05-12', 'holiday', 'red'),
('Kenaikan Isa Almasih', 'Hari Kenaikan Isa Almasih', '2025-05-29', '2025-05-29', 'holiday', 'red'),
('Hari Lahir Pancasila', 'Hari Lahir Pancasila', '2025-06-01', '2025-06-01', 'holiday', 'red'),
('Idul Fitri 1446 H', 'Hari Raya Idul Fitri 1446 Hijriah', '2025-03-31', '2025-04-01', 'holiday', 'red'),
('Idul Adha 1446 H', 'Hari Raya Idul Adha 1446 Hijriah', '2025-06-06', '2025-06-06', 'holiday', 'red'),
('Tahun Baru Islam', 'Tahun Baru Islam 1447 Hijriah', '2025-07-07', '2025-07-07', 'holiday', 'red'),
('Hari Kemerdekaan', 'Hari Kemerdekaan Republik Indonesia ke-80', '2025-08-17', '2025-08-17', 'holiday', 'red'),
('Maulid Nabi', 'Maulid Nabi Muhammad SAW', '2025-09-05', '2025-09-05', 'holiday', 'red'),
('Hari Natal', 'Hari Raya Natal', '2025-12-25', '2025-12-25', 'holiday', 'red'),
('Cuti Bersama Idul Fitri', 'Cuti Bersama Hari Raya Idul Fitri', '2025-03-28', '2025-03-28', 'holiday', 'orange'),
('Cuti Bersama Idul Fitri', 'Cuti Bersama Hari Raya Idul Fitri', '2025-04-02', '2025-04-02', 'holiday', 'orange'),
('Cuti Bersama Idul Adha', 'Cuti Bersama Hari Raya Idul Adha', '2025-06-05', '2025-06-05', 'holiday', 'orange'),
('Cuti Bersama Natal', 'Cuti Bersama Hari Raya Natal', '2025-12-26', '2025-12-26', 'holiday', 'orange');

-- Insert libur nasional 2026
INSERT INTO events (judul, deskripsi, tanggal_mulai, tanggal_selesai, tipe, warna) VALUES
('Tahun Baru 2026', 'Tahun Baru Masehi', '2026-01-01', '2026-01-01', 'holiday', 'red'),
('Tahun Baru Imlek', 'Tahun Baru Imlek 2577 Kongzili', '2026-02-17', '2026-02-17', 'holiday', 'red'),
('Isra Mi\'raj', 'Isra Mi\'raj Nabi Muhammad SAW', '2026-01-16', '2026-01-16', 'holiday', 'red'),
('Hari Raya Nyepi', 'Hari Raya Nyepi Tahun Baru Saka 1948', '2026-03-19', '2026-03-19', 'holiday', 'red'),
('Wafat Isa Almasih', 'Jumat Agung / Wafat Isa Almasih', '2026-04-03', '2026-04-03', 'holiday', 'red'),
('Hari Paskah', 'Hari Kebangkitan Isa Almasih', '2026-04-05', '2026-04-05', 'holiday', 'red'),
('Hari Buruh', 'Hari Buruh Internasional', '2026-05-01', '2026-05-01', 'holiday', 'red'),
('Hari Raya Waisak', 'Hari Raya Trisuci Waisak', '2026-05-31', '2026-05-31', 'holiday', 'red'),
('Kenaikan Isa Almasih', 'Hari Kenaikan Isa Almasih', '2026-05-14', '2026-05-14', 'holiday', 'red'),
('Hari Lahir Pancasila', 'Hari Lahir Pancasila', '2026-06-01', '2026-06-01', 'holiday', 'red'),
('Idul Fitri 1447 H', 'Hari Raya Idul Fitri 1447 Hijriah', '2026-03-20', '2026-03-21', 'holiday', 'red'),
('Idul Adha 1447 H', 'Hari Raya Idul Adha 1447 Hijriah', '2026-05-27', '2026-05-27', 'holiday', 'red'),
('Tahun Baru Islam', 'Tahun Baru Islam 1448 Hijriah', '2026-06-26', '2026-06-26', 'holiday', 'red'),
('Hari Kemerdekaan', 'Hari Kemerdekaan Republik Indonesia ke-81', '2026-08-17', '2026-08-17', 'holiday', 'red'),
('Maulid Nabi', 'Maulid Nabi Muhammad SAW', '2026-08-25', '2026-08-25', 'holiday', 'red'),
('Hari Natal', 'Hari Raya Natal', '2026-12-25', '2026-12-25', 'holiday', 'red'),
('Cuti Bersama Idul Fitri', 'Cuti Bersama Hari Raya Idul Fitri', '2026-03-19', '2026-03-19', 'holiday', 'orange'),
('Cuti Bersama Idul Fitri', 'Cuti Bersama Hari Raya Idul Fitri', '2026-03-22', '2026-03-22', 'holiday', 'orange'),
('Cuti Bersama Idul Adha', 'Cuti Bersama Hari Raya Idul Adha', '2026-05-26', '2026-05-26', 'holiday', 'orange'),
('Cuti Bersama Natal', 'Cuti Bersama Hari Raya Natal', '2026-12-24', '2026-12-24', 'holiday', 'orange');

-- ==========================================
-- DONE!
-- ==========================================
