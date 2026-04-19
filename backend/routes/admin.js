const express = require('express');
const { pool } = require('../config/database');
const { verifyAdmin } = require('../middleware/auth');
const bcrypt = require('bcryptjs');

const router = express.Router();

// Dashboard statistics
router.get('/dashboard', verifyAdmin, async (req, res) => {
  try {
    // Total peserta
    const [totalPeserta] = await pool.query(
      'SELECT COUNT(*) as total FROM users_pkl WHERE status = "aktif"'
    );
    
    // Hadir hari ini
    const [hadirHariIni] = await pool.query(
      `SELECT COUNT(DISTINCT a.user_id) as total 
       FROM absensi a 
       JOIN users_pkl u ON a.user_id = u.id 
       WHERE a.tanggal = CURDATE() AND a.check_in IS NOT NULL`
    );
    
    // Terlambat hari ini
    const [terlambat] = await pool.query(
      `SELECT COUNT(*) as total 
       FROM absensi a 
       JOIN users_pkl u ON a.user_id = u.id 
       WHERE a.tanggal = CURDATE() AND a.status_check_in = 'terlambat'`
    );
    
    // Izin pending
    const [izinPending] = await pool.query(
      `SELECT COUNT(*) as total 
       FROM izin i 
       JOIN users_pkl u ON i.user_id = u.id 
       WHERE i.status = 'pending'`
    );
    
    // Tidak hadir hari ini (belum absen dan tidak ada izin)
    const [tidakHadirHariIni] = await pool.query(
      `SELECT COUNT(*) as total 
       FROM users_pkl u
       WHERE u.status = 'aktif'
       AND NOT EXISTS (
         SELECT 1 FROM absensi a 
         WHERE a.user_id = u.id AND a.tanggal = CURDATE()
       )
       AND NOT EXISTS (
         SELECT 1 FROM izin i 
         WHERE i.user_id = u.id 
         AND i.status = 'disetujui'
         AND CURDATE() BETWEEN i.tanggal_mulai AND i.tanggal_selesai
       )`
    );
    
    // Weekly attendance data for chart
    const [weeklyData] = await pool.query(
      `SELECT 
        DATE_FORMAT(a.tanggal, '%Y-%m-%d') as tanggal,
        COUNT(DISTINCT CASE WHEN a.check_in IS NOT NULL THEN a.user_id END) as hadir,
        COUNT(DISTINCT CASE WHEN a.status_check_in = 'terlambat' THEN a.user_id END) as terlambat,
        COUNT(DISTINCT CASE WHEN i.status = 'disetujui' THEN i.user_id END) as izin
       FROM (SELECT CURDATE() - INTERVAL n DAY as tanggal 
             FROM (SELECT 0 as n UNION SELECT 1 UNION SELECT 2 UNION SELECT 3 
                   UNION SELECT 4 UNION SELECT 5 UNION SELECT 6) nums) dates
       LEFT JOIN absensi a ON dates.tanggal = a.tanggal
       LEFT JOIN users_pkl u ON a.user_id = u.id
       LEFT JOIN izin i ON dates.tanggal BETWEEN i.tanggal_mulai AND i.tanggal_selesai 
                         AND i.status = 'disetujui' AND i.user_id = u.id
       WHERE dates.tanggal >= CURDATE() - INTERVAL 6 DAY
       GROUP BY dates.tanggal
       ORDER BY dates.tanggal`
    );
    
    res.json({
      statistics: {
        totalPeserta: totalPeserta[0].total,
        hadirHariIni: hadirHariIni[0].total,
        terlambat: terlambat[0].total,
        izinPending: izinPending[0].total,
        tidakHadirHariIni: tidakHadirHariIni[0].total
      },
      weeklyChart: weeklyData
    });
  } catch (error) {
    console.error('Dashboard error:', error);
    res.status(500).json({ message: 'Terjadi kesalahan server' });
  }
});

// Get all peserta
router.get('/peserta', verifyAdmin, async (req, res) => {
  try {
    console.log('[DEBUG] Fetching peserta...');
    
    const [rows] = await pool.query(
      `SELECT id, nama, email, asal_sekolah, jurusan, 
              tanggal_mulai, tanggal_selesai, status, created_at 
       FROM users_pkl 
       ORDER BY created_at DESC`
    );
    
    console.log('[DEBUG] Peserta rows:', rows.length);
    if (rows.length > 0) {
      console.log('[DEBUG] Sample peserta:', rows[0]);
    }
    
    res.json(rows);
  } catch (error) {
    console.error('Get peserta error:', error);
    res.status(500).json({ message: 'Terjadi kesalahan server: ' + error.message });
  }
});

// Add new peserta
router.post('/peserta', verifyAdmin, async (req, res) => {
  try {
    const { nama, email, password, asal_sekolah, jurusan, tanggal_mulai, tanggal_selesai } = req.body;
    
    if (!nama || !password) {
      return res.status(400).json({ message: 'Nama dan password wajib diisi' });
    }
    
    const hashedPassword = await bcrypt.hash(password, 10);
    
    const [result] = await pool.query(
      `INSERT INTO users_pkl (nama, email, password, asal_sekolah, jurusan, 
                             tanggal_mulai, tanggal_selesai) 
       VALUES (?, ?, ?, ?, ?, ?, ?)`,
      [nama, email, hashedPassword, asal_sekolah, jurusan, tanggal_mulai, tanggal_selesai]
    );
    
    res.json({ 
      message: 'Peserta berhasil ditambahkan',
      id: result.insertId
    });
  } catch (error) {
    console.error('Add peserta error:', error);
    console.error('Error details:', {
      message: error.message,
      code: error.code,
      sql: error.sql,
      sqlState: error.sqlState
    });
    if (error.code === 'ER_DUP_ENTRY') {
      return res.status(400).json({ message: 'Email sudah terdaftar' });
    }
    res.status(500).json({ message: 'Terjadi kesalahan server: ' + error.message });
  }
});

// Update peserta
router.put('/peserta/:id', verifyAdmin, async (req, res) => {
  try {
    const { id } = req.params;
    const { nama, email, asal_sekolah, jurusan, tanggal_mulai, tanggal_selesai, status } = req.body;
    
    await pool.query(
      `UPDATE users_pkl 
       SET nama = ?, email = ?, asal_sekolah = ?, jurusan = ?, 
           tanggal_mulai = ?, tanggal_selesai = ?, status = ?
       WHERE id = ?`,
      [nama, email, asal_sekolah, jurusan, tanggal_mulai, tanggal_selesai, status, id]
    );
    
    res.json({ message: 'Peserta berhasil diperbarui' });
  } catch (error) {
    console.error('Update peserta error:', error);
    console.error('Error details:', {
      message: error.message,
      code: error.code,
      sql: error.sql,
      sqlState: error.sqlState
    });
    res.status(500).json({ message: 'Terjadi kesalahan server: ' + error.message });
  }
});

// Delete peserta
router.delete('/peserta/:id', verifyAdmin, async (req, res) => {
  try {
    const { id } = req.params;
    
    // Start transaction
    const connection = await pool.getConnection();
    await connection.beginTransaction();
    
    try {
      // Delete related records first (to avoid foreign key constraint errors)
      await connection.query('DELETE FROM absensi WHERE user_id = ?', [id]);
      await connection.query('DELETE FROM jurnal WHERE user_id = ?', [id]);
      await connection.query('DELETE FROM izin WHERE user_id = ?', [id]);
      
      // Now delete the user
      await connection.query('DELETE FROM users_pkl WHERE id = ?', [id]);
      
      await connection.commit();
      connection.release();
      
      res.json({ message: 'Peserta berhasil dihapus' });
    } catch (err) {
      await connection.rollback();
      connection.release();
      throw err;
    }
  } catch (error) {
    console.error('Delete peserta error:', error);
    res.status(500).json({ message: 'Gagal menghapus peserta: ' + error.message });
  }
});

// Get all absensi with filter
router.get('/absensi', verifyAdmin, async (req, res) => {
  try {
    const { tanggal, user_id, bulan, tahun } = req.query;
    
    console.log('[DEBUG] Absensi query params:', { tanggal, user_id, bulan, tahun });
    
    // Use LEFT JOIN to show absensi even if user was deleted
    let query = `
      SELECT a.*, u.nama as nama_peserta, u.asal_sekolah 
      FROM absensi a 
      LEFT JOIN users_pkl u ON a.user_id = u.id 
      WHERE 1=1
    `;
    const params = [];
    
    if (tanggal) {
      query += ' AND a.tanggal = ?';
      params.push(tanggal);
    }
    
    if (user_id) {
      query += ' AND a.user_id = ?';
      params.push(user_id);
    }
    
    if (bulan && tahun) {
      query += ' AND MONTH(a.tanggal) = ? AND YEAR(a.tanggal) = ?';
      params.push(parseInt(bulan), parseInt(tahun));
    }
    
    query += ' ORDER BY a.tanggal DESC, a.check_in DESC';
    
    console.log('[DEBUG] Final query:', query);
    console.log('[DEBUG] Query params:', params);
    
    const [rows] = await pool.query(query, params);
    console.log('[DEBUG] Result rows:', rows.length);
    
    // Show sample data if any
    if (rows.length > 0) {
      console.log('[DEBUG] Sample row:', rows[0]);
    }
    
    res.json(rows);
  } catch (error) {
    console.error('Get absensi error:', error);
    res.status(500).json({ message: 'Terjadi kesalahan server' });
  }
});

// Update absensi (admin only) - untuk mengubah data absen jika hari libur atau koreksi
router.put('/absensi/:id', verifyAdmin, async (req, res) => {
  try {
    const absensiId = req.params.id;
    const { check_in, check_out, status_check_in, status_check_out, keterangan } = req.body;
    
    // Get existing data
    const [existingRows] = await pool.query(
      'SELECT * FROM absensi WHERE id = ?',
      [absensiId]
    );
    
    if (existingRows.length === 0) {
      return res.status(404).json({ message: 'Data absensi tidak ditemukan' });
    }
    
    const existing = existingRows[0];
    
    // Build update query
    let updateFields = [];
    let params = [];
    
    if (check_in !== undefined) {
      updateFields.push('check_in = ?');
      params.push(check_in);
    }
    if (check_out !== undefined) {
      updateFields.push('check_out = ?');
      params.push(check_out);
    }
    if (status_check_in !== undefined) {
      updateFields.push('status_check_in = ?');
      params.push(status_check_in);
    }
    if (status_check_out !== undefined) {
      updateFields.push('status_check_out = ?');
      params.push(status_check_out);
    }
    
    if (updateFields.length === 0) {
      return res.status(400).json({ message: 'Tidak ada data yang diupdate' });
    }
    
    params.push(absensiId);
    
    const query = `UPDATE absensi SET ${updateFields.join(', ')} WHERE id = ?`;
    await pool.query(query, params);
    
    res.json({ 
      message: 'Data absensi berhasil diupdate',
      id: absensiId,
      updated_fields: updateFields
    });
  } catch (error) {
    console.error('Update absensi error:', error);
    res.status(500).json({ message: 'Terjadi kesalahan server' });
  }
});

// Get all izin
router.get('/izin', verifyAdmin, async (req, res) => {
  try {
    const { status } = req.query;
    
    let query = `
      SELECT i.*, u.nama as nama_peserta 
      FROM izin i 
      JOIN users_pkl u ON i.user_id = u.id 
      WHERE 1=1
    `;
    const params = [];
    
    if (status) {
      query += ' AND i.status = ?';
      params.push(status);
    }
    
    query += ' ORDER BY i.created_at DESC';
    
    const [rows] = await pool.query(query, params);
    res.json(rows);
  } catch (error) {
    console.error('Get izin error:', error);
    res.status(500).json({ message: 'Terjadi kesalahan server' });
  }
});

// Approve izin - auto create absensi records for the date range
router.put('/izin/:id/approve', verifyAdmin, async (req, res) => {
  const connection = await pool.getConnection();
  
  try {
    await connection.beginTransaction();
    
    const { id } = req.params;
    
    // Get izin details
    const [izinData] = await connection.query(
      'SELECT user_id, tanggal_mulai, tanggal_selesai, jenis, alasan FROM izin WHERE id = ?',
      [id]
    );
    
    if (izinData.length === 0) {
      await connection.rollback();
      connection.release();
      return res.status(404).json({ message: 'Izin tidak ditemukan' });
    }
    
    const { user_id, tanggal_mulai, tanggal_selesai, jenis, alasan } = izinData[0];
    
    // Update izin status to approved
    await connection.query(
      'UPDATE izin SET status = ? WHERE id = ?',
      ['disetujui', id]
    );
    
    // Generate absensi records for each day in the range
    const startDate = new Date(tanggal_mulai);
    const endDate = new Date(tanggal_selesai);
    const createdRecords = [];
    
    for (let d = new Date(startDate); d <= endDate; d.setDate(d.getDate() + 1)) {
      const dateStr = d.toISOString().split('T')[0];
      
      // Check if absensi record already exists for this date
      const [existingAbsen] = await connection.query(
        'SELECT id FROM absensi WHERE user_id = ? AND tanggal = ?',
        [user_id, dateStr]
      );
      
      if (existingAbsen.length === 0) {
        // Create absensi record with "izin" status
        await connection.query(
          `INSERT INTO absensi (user_id, tanggal, check_in, check_out, status_check_in, status_check_out, created_at) 
           VALUES (?, ?, NULL, NULL, 'izin', 'izin', NOW())`,
          [user_id, dateStr]
        );
        createdRecords.push(dateStr);
      }
    }
    
    await connection.commit();
    connection.release();
    
    res.json({ 
      message: 'Izin berhasil disetujui',
      absensiCreated: createdRecords.length,
      dates: createdRecords
    });
    
  } catch (error) {
    await connection.rollback();
    connection.release();
    console.error('Approve izin error:', error);
    res.status(500).json({ message: 'Terjadi kesalahan server: ' + error.message });
  }
});

// Reject izin
router.put('/izin/:id/reject', verifyAdmin, async (req, res) => {
  try {
    const { id } = req.params;
    
    await pool.query(
      'UPDATE izin SET status = ? WHERE id = ?',
      ['ditolak', id]
    );
    
    res.json({ message: 'Izin berhasil ditolak' });
  } catch (error) {
    console.error('Reject izin error:', error);
    res.status(500).json({ message: 'Terjadi kesalahan server' });
  }
});

// Generic Approve/Reject izin (backward compatibility)
router.put('/izin/:id', verifyAdmin, async (req, res) => {
  try {
    const { id } = req.params;
    const { status } = req.body; // 'disetujui' or 'ditolak'
    
    if (!['disetujui', 'ditolak'].includes(status)) {
      return res.status(400).json({ message: 'Status tidak valid' });
    }
    
    await pool.query(
      'UPDATE izin SET status = ? WHERE id = ?',
      [status, id]
    );
    
    res.json({ message: `Izin berhasil ${status}` });
  } catch (error) {
    console.error('Update izin error:', error);
    res.status(500).json({ message: 'Terjadi kesalahan server' });
  }
});

// Get attendance chart data for all participants
router.get('/attendance-chart', verifyAdmin, async (req, res) => {
  try {
    const unitId = req.user.unit_id;
    const currentMonth = new Date().getMonth() + 1;
    const currentYear = new Date().getFullYear();
    
    // Get weekly data for current month (filtered by unit)
    const [weeklyData] = await pool.query(
      `SELECT 
        WEEK(a.tanggal) as week,
        COUNT(*) as totalDays,
        SUM(CASE WHEN a.check_in IS NOT NULL THEN 1 ELSE 0 END) as hadir,
        SUM(CASE WHEN a.check_in IS NULL THEN 1 ELSE 0 END) as tidakHadir,
        SUM(CASE WHEN a.status_check_in = 'terlambat' THEN 1 ELSE 0 END) as terlambat,
        SUM(CASE WHEN a.status_check_out IN ('pulang_cepat', 'pulang_cepat_izin') THEN 1 ELSE 0 END) as pulangCepat
       FROM absensi a
       JOIN users_pkl u ON a.user_id = u.id
       WHERE u.unit_id = ? AND MONTH(a.tanggal) = ? AND YEAR(a.tanggal) = ?
       GROUP BY WEEK(a.tanggal)
       ORDER BY WEEK(a.tanggal)`,
      [unitId, currentMonth, currentYear]
    );
    
    // Get individual participant stats (filtered by unit)
    const [participantStats] = await pool.query(
      `SELECT 
        up.nama,
        up.unit_id,
        COUNT(a.id) as totalDays,
        SUM(CASE WHEN a.check_in IS NOT NULL THEN 1 ELSE 0 END) as hadir,
        SUM(CASE WHEN a.check_in IS NULL THEN 1 ELSE 0 END) as tidakHadir
       FROM users_pkl up
       LEFT JOIN absensi a ON up.id = a.user_id 
         AND MONTH(a.tanggal) = ? 
         AND YEAR(a.tanggal) = ?
       WHERE up.unit_id = ?
       GROUP BY up.id, up.nama, up.unit_id
       ORDER BY hadir DESC`,
      [currentMonth, currentYear, unitId]
    );
    
    // Get izin summary (filtered by unit)
    const [izinSummary] = await pool.query(
      `SELECT 
        i.jenis,
        COUNT(*) as total
       FROM izin i
       JOIN users_pkl u ON i.user_id = u.id
       WHERE MONTH(i.tanggal_mulai) = ? 
         AND YEAR(i.tanggal_mulai) = ?
         AND i.status = 'disetujui'
         AND u.unit_id = ?
       GROUP BY i.jenis`,
      [currentMonth, currentYear, unitId]
    );
    
    res.json({
      weekly: weeklyData,
      participants: participantStats,
      izin: izinSummary
    });
  } catch (error) {
    console.error('Get chart data error:', error);
    res.status(500).json({ message: 'Terjadi kesalahan server' });
  }
});

// Auto approve izin for absent participants who have submitted izin/sakit requests
// Others who are absent without submission will be marked as Alpha (no izin created)
router.post('/auto-izin-absen', verifyAdmin, async (req, res) => {
  try {
    // Get all participants who haven't checked in today
    const [absentParticipants] = await pool.query(
      `SELECT up.id, up.nama, up.email 
       FROM users_pkl up
       LEFT JOIN absensi a ON up.id = a.user_id AND a.tanggal = CURDATE()
       WHERE a.id IS NULL OR a.check_in IS NULL`
    );
    
    if (absentParticipants.length === 0) {
      return res.json({ 
        message: 'Tidak ada peserta yang absen hari ini',
        approved: 0,
        alpha: 0
      });
    }
    
    const approvedIzin = [];
    const alphaList = [];
    
    for (const participant of absentParticipants) {
      // Check if there's a pending izin request for today
      const [pendingIzin] = await pool.query(
        `SELECT id, jenis, alasan FROM izin 
         WHERE user_id = ? 
         AND CURDATE() BETWEEN tanggal_mulai AND tanggal_selesai
         AND status = 'pending'`,
        [participant.id]
      );
      
      if (pendingIzin.length > 0) {
        // Auto-approve the existing izin request
        await pool.query(
          `UPDATE izin SET status = 'disetujui', updated_at = NOW() 
           WHERE id = ?`,
          [pendingIzin[0].id]
        );
        
        approvedIzin.push({
          id: pendingIzin[0].id,
          user_id: participant.id,
          nama: participant.nama,
          jenis: pendingIzin[0].jenis,
          alasan: pendingIzin[0].alasan
        });
      } else {
        // Check if already has approved izin (to avoid double counting)
        const [approvedIzinCheck] = await pool.query(
          `SELECT id FROM izin 
           WHERE user_id = ? 
           AND CURDATE() BETWEEN tanggal_mulai AND tanggal_selesai
           AND status = 'disetujui'`,
          [participant.id]
        );
        
        if (approvedIzinCheck.length === 0) {
          // No izin submitted - this participant is Alpha (absent without permission)
          alphaList.push({
            user_id: participant.id,
            nama: participant.nama
          });
        }
      }
    }
    
    res.json({
      message: `Proses selesai: ${approvedIzin.length} izin disetujui, ${alphaList.length} peserta dianggap Alpha`,
      approved: approvedIzin.length,
      alpha: alphaList.length,
      approvedData: approvedIzin,
      alphaData: alphaList
    });
    
  } catch (error) {
    console.error('Auto izin absen error:', error);
    res.status(500).json({ message: 'Terjadi kesalahan server: ' + error.message });
  }
});

// Get attendance photos for verification
router.get('/attendance-photos', verifyAdmin, async (req, res) => {
  try {
    const { date, type = 'all' } = req.query;
    
    let query = `
      SELECT 
        a.id,
        a.user_id,
        up.nama,
        a.tanggal,
        a.check_in,
        a.check_out,
        a.lat_check_in,
        a.lng_check_in,
        a.lat_check_out,
        a.lng_check_out,
        a.foto_check_in,
        a.foto_check_out,
        a.status_check_in,
        a.status_check_out
      FROM absensi a
      JOIN users_pkl up ON a.user_id = up.id
      WHERE 1=1
    `;
    
    const params = [];
    
    if (date) {
      query += ' AND a.tanggal = ?';
      params.push(date);
    }
    
    if (type === 'check_in') {
      query += ' AND a.foto_check_in IS NOT NULL';
    } else if (type === 'check_out') {
      query += ' AND a.foto_check_out IS NOT NULL';
    } else {
      query += ' AND (a.foto_check_in IS NOT NULL OR a.foto_check_out IS NOT NULL)';
    }
    
    query += ' ORDER BY a.tanggal DESC, a.check_in DESC';
    
    const [rows] = await pool.query(query, params);
    
    res.json(rows);
  } catch (error) {
    console.error('Get attendance photos error:', error);
    res.status(500).json({ message: 'Terjadi kesalahan server' });
  }
});

// Update Admin Profile
router.put('/profile', verifyAdmin, async (req, res) => {
  try {
    const adminId = req.user.id;
    const { nama, username, password } = req.body;
    
    // Validate input
    if (!nama || !username) {
      return res.status(400).json({ message: 'Nama dan username wajib diisi' });
    }
    
    // Check if username already exists (for other admins)
    const [existingUsers] = await pool.query(
      'SELECT id FROM admins WHERE username = ? AND id != ?',
      [username, adminId]
    );
    
    if (existingUsers.length > 0) {
      return res.status(400).json({ message: 'Username sudah digunakan oleh admin lain' });
    }
    
    // Build update query
    let updateQuery = 'UPDATE admins SET nama = ?, username = ?';
    let params = [nama, username];
    
    // Update password if provided
    if (password && password.trim() !== '') {
      if (password.length < 6) {
        return res.status(400).json({ message: 'Password minimal 6 karakter' });
      }
      const hashedPassword = await bcrypt.hash(password, 10);
      updateQuery += ', password = ?';
      params.push(hashedPassword);
    }
    
    updateQuery += ' WHERE id = ?';
    params.push(adminId);
    
    await pool.query(updateQuery, params);
    
    res.json({ 
      message: 'Profil berhasil diperbarui',
      user: {
        id: adminId,
        nama,
        username
      }
    });
  } catch (error) {
    console.error('Update profile error:', error);
    res.status(500).json({ message: 'Terjadi kesalahan server' });
  }
});

// Admin Management Routes - DISABLED (single admin per unit only)
// router.get('/admin/all', verifyAdmin, async (req, res) => { ... });
// router.post('/admin/create', verifyAdmin, async (req, res) => { ... });
// router.delete('/admin/:id', verifyAdmin, async (req, res) => { ... });

module.exports = router;
