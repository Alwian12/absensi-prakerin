const express = require('express');
const { pool } = require('../config/database');
const { verifyToken } = require('../middleware/auth');

const router = express.Router();

// Create izin request
router.post('/', verifyToken, async (req, res) => {
  try {
    const { tanggal_mulai, tanggal_selesai, jenis, alasan } = req.body;
    const userId = req.user.id;
    
    if (!tanggal_mulai || !tanggal_selesai || !jenis || !alasan) {
      return res.status(400).json({ message: 'Semua field wajib diisi' });
    }
    
    await pool.query(
      'INSERT INTO izin (user_id, tanggal_mulai, tanggal_selesai, jenis, alasan) VALUES (?, ?, ?, ?, ?)',
      [userId, tanggal_mulai, tanggal_selesai, jenis, alasan]
    );
    
    res.json({ message: 'Pengajuan izin berhasil dikirim' });
  } catch (error) {
    console.error('Create izin error:', error);
    res.status(500).json({ message: 'Terjadi kesalahan server' });
  }
});

// Get user's izin history
router.get('/', verifyToken, async (req, res) => {
  try {
    const userId = req.user.id;
    
    const [rows] = await pool.query(
      `SELECT * FROM izin 
       WHERE user_id = ? 
       ORDER BY created_at DESC`,
      [userId]
    );
    
    res.json(rows);
  } catch (error) {
    console.error('Get izin error:', error);
    res.status(500).json({ message: 'Terjadi kesalahan server' });
  }
});

// Get izin by ID
router.get('/:id', verifyToken, async (req, res) => {
  try {
    const { id } = req.params;
    const userId = req.user.id;
    
    const [rows] = await pool.query(
      'SELECT * FROM izin WHERE id = ? AND user_id = ?',
      [id, userId]
    );
    
    if (rows.length === 0) {
      return res.status(404).json({ message: 'Data izin tidak ditemukan' });
    }
    
    res.json(rows[0]);
  } catch (error) {
    console.error('Get izin by ID error:', error);
    res.status(500).json({ message: 'Terjadi kesalahan server' });
  }
});

// Cancel izin (only if still pending)
router.delete('/:id', verifyToken, async (req, res) => {
  try {
    const { id } = req.params;
    const userId = req.user.id;
    
    const [rows] = await pool.query(
      'SELECT status FROM izin WHERE id = ? AND user_id = ?',
      [id, userId]
    );
    
    if (rows.length === 0) {
      return res.status(404).json({ message: 'Data izin tidak ditemukan' });
    }
    
    if (rows[0].status !== 'pending') {
      return res.status(400).json({ message: 'Izin yang sudah diproses tidak dapat dibatalkan' });
    }
    
    await pool.query(
      'DELETE FROM izin WHERE id = ? AND user_id = ?',
      [id, userId]
    );
    
    res.json({ message: 'Pengajuan izin berhasil dibatalkan' });
  } catch (error) {
    console.error('Delete izin error:', error);
    res.status(500).json({ message: 'Terjadi kesalahan server' });
  }
});

module.exports = router;
