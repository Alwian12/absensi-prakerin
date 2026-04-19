const express = require('express');
const { pool } = require('../config/database');
const { verifyAdmin, verifyToken } = require('../middleware/auth');

const router = express.Router();

// Get all penilaian with peserta info (admin only)
router.get('/', verifyAdmin, async (req, res) => {
  try {
    const { user_id, periode } = req.query;
    
    // Use LEFT JOIN to show penilaian even if user was deleted
    let query = `
      SELECT 
        p.*,
        u.nama as nama_peserta,
        u.asal_sekolah,
        a.nama as nama_pembimbing
      FROM penilaian p
      LEFT JOIN users_pkl u ON p.user_id = u.id
      LEFT JOIN admins a ON p.created_by = a.id
      WHERE 1=1
    `;
    const params = [];
    
    if (user_id) {
      query += ' AND p.user_id = ?';
      params.push(user_id);
    }
    
    if (periode) {
      query += ' AND ? BETWEEN p.periode_mulai AND p.periode_selesai';
      params.push(periode);
    }
    
    query += ' ORDER BY p.created_at DESC';
    
    const [rows] = await pool.query(query, params);
    res.json(rows);
  } catch (error) {
    console.error('Get penilaian error:', error);
    res.status(500).json({ message: 'Terjadi kesalahan server', error: error.message });
  }
});

// Get penilaian by ID
router.get('/:id', verifyAdmin, async (req, res) => {
  try {
    const penilaianId = req.params.id;
    
    const [rows] = await pool.query(
      `SELECT 
        p.*,
        u.nama as nama_peserta,
        u.asal_sekolah,
        a.nama as nama_pembimbing
      FROM penilaian p
      JOIN users_pkl u ON p.user_id = u.id
      LEFT JOIN admins a ON p.created_by = a.id
      WHERE p.id = ?`,
      [penilaianId]
    );
    
    if (rows.length === 0) {
      return res.status(404).json({ message: 'Data penilaian tidak ditemukan' });
    }
    
    res.json(rows[0]);
  } catch (error) {
    console.error('Get penilaian by id error:', error);
    res.status(500).json({ message: 'Terjadi kesalahan server' });
  }
});

// Get penilaian for specific user (for user view)
router.get('/user/:userId', verifyToken, async (req, res) => {
  try {
    const userId = req.params.userId;
    
    // Only allow user to view their own penilaian
    if (req.user.role !== 'admin' && req.user.id !== parseInt(userId)) {
      return res.status(403).json({ message: 'Akses ditolak' });
    }
    
    const [rows] = await pool.query(
      `SELECT * FROM penilaian 
       WHERE user_id = ? AND status = 'final'
       ORDER BY periode_selesai DESC`,
      [userId]
    );
    
    res.json(rows);
  } catch (error) {
    console.error('Get user penilaian error:', error);
    res.status(500).json({ message: 'Terjadi kesalahan server' });
  }
});

// Create new penilaian (admin only)
router.post('/', verifyAdmin, async (req, res) => {
  try {
    const {
      user_id,
      periode_mulai,
      periode_selesai,
      kehadiran_nilai,
      kehadiran_keterangan,
      sikap_nilai,
      sikap_keterangan,
      kinerja_nilai,
      kinerja_keterangan,
      jurnal_nilai,
      jurnal_keterangan,
      laporan_nilai,
      laporan_keterangan,
      catatan_pembimbing,
      status
    } = req.body;
    
    if (!user_id || !periode_mulai || !periode_selesai) {
      return res.status(400).json({ 
        message: 'User ID, periode mulai, dan periode selesai wajib diisi' 
      });
    }
    
    const [result] = await pool.query(
      `INSERT INTO penilaian (
        user_id, periode_mulai, periode_selesai,
        kehadiran_nilai, kehadiran_keterangan,
        sikap_nilai, sikap_keterangan,
        kinerja_nilai, kinerja_keterangan,
        jurnal_nilai, jurnal_keterangan,
        laporan_nilai, laporan_keterangan,
        catatan_pembimbing, status, created_by
      ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
      [
        user_id, periode_mulai, periode_selesai,
        kehadiran_nilai || 0, kehadiran_keterangan,
        sikap_nilai || 0, sikap_keterangan,
        kinerja_nilai || 0, kinerja_keterangan,
        jurnal_nilai || 0, jurnal_keterangan,
        laporan_nilai || 0, laporan_keterangan,
        catatan_pembimbing, status || 'draft', req.user.id
      ]
    );
    
    res.json({
      message: 'Penilaian berhasil ditambahkan',
      id: result.insertId
    });
  } catch (error) {
    console.error('Create penilaian error:', error);
    if (error.code === 'ER_DUP_ENTRY') {
      return res.status(400).json({ 
        message: 'Penilaian untuk periode ini sudah ada' 
      });
    }
    res.status(500).json({ message: 'Terjadi kesalahan server' });
  }
});

// Update penilaian (admin only)
router.put('/:id', verifyAdmin, async (req, res) => {
  try {
    const penilaianId = req.params.id;
    const {
      kehadiran_nilai,
      kehadiran_keterangan,
      sikap_nilai,
      sikap_keterangan,
      kinerja_nilai,
      kinerja_keterangan,
      jurnal_nilai,
      jurnal_keterangan,
      laporan_nilai,
      laporan_keterangan,
      catatan_pembimbing,
      status
    } = req.body;
    
    await pool.query(
      `UPDATE penilaian SET
        kehadiran_nilai = ?, kehadiran_keterangan = ?,
        sikap_nilai = ?, sikap_keterangan = ?,
        kinerja_nilai = ?, kinerja_keterangan = ?,
        jurnal_nilai = ?, jurnal_keterangan = ?,
        laporan_nilai = ?, laporan_keterangan = ?,
        catatan_pembimbing = ?, status = ?
      WHERE id = ?`,
      [
        kehadiran_nilai, kehadiran_keterangan,
        sikap_nilai, sikap_keterangan,
        kinerja_nilai, kinerja_keterangan,
        jurnal_nilai, jurnal_keterangan,
        laporan_nilai, laporan_keterangan,
        catatan_pembimbing, status, penilaianId
      ]
    );
    
    res.json({ message: 'Penilaian berhasil diperbarui' });
  } catch (error) {
    console.error('Update penilaian error:', error);
    res.status(500).json({ message: 'Terjadi kesalahan server' });
  }
});

// Delete penilaian (admin only)
router.delete('/:id', verifyAdmin, async (req, res) => {
  try {
    const penilaianId = req.params.id;
    
    await pool.query('DELETE FROM penilaian WHERE id = ?', [penilaianId]);
    
    res.json({ message: 'Penilaian berhasil dihapus' });
  } catch (error) {
    console.error('Delete penilaian error:', error);
    res.status(500).json({ message: 'Terjadi kesalahan server' });
  }
});

// Get kriteria penilaian
router.get('/kriteria/all', verifyToken, async (req, res) => {
  try {
    const [rows] = await pool.query(
      'SELECT * FROM kriteria_penilaian ORDER BY kategori'
    );
    res.json(rows);
  } catch (error) {
    console.error('Get kriteria error:', error);
    res.status(500).json({ message: 'Terjadi kesalahan server' });
  }
});

// Get rekap penilaian per peserta (for laporan)
router.get('/rekap/all', verifyAdmin, async (req, res) => {
  try {
    const { periode_mulai, periode_selesai } = req.query;
    
    let query = `
      SELECT 
        u.id as user_id,
        u.nama,
        u.asal_sekolah,
        AVG(p.total_nilai) as rata_rata_nilai,
        COUNT(p.id) as jumlah_penilaian,
        MAX(p.grade) as grade_terakhir
      FROM users_pkl u
      LEFT JOIN penilaian p ON u.id = p.user_id
      WHERE u.status = 'aktif'
    `;
    const params = [];
    
    if (periode_mulai && periode_selesai) {
      query += ' AND p.periode_mulai >= ? AND p.periode_selesai <= ?';
      params.push(periode_mulai, periode_selesai);
    }
    
    query += ' GROUP BY u.id, u.nama, u.asal_sekolah ORDER BY u.nama';
    
    const [rows] = await pool.query(query, params);
    res.json(rows);
  } catch (error) {
    console.error('Get rekap penilaian error:', error);
    res.status(500).json({ message: 'Terjadi kesalahan server' });
  }
});

module.exports = router;
