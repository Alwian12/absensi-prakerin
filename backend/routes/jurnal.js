const express = require('express');
const { pool } = require('../config/database');
const { verifyToken } = require('../middleware/auth');
const { format } = require('date-fns');

const router = express.Router();

// Create jurnal
router.post('/', verifyToken, async (req, res) => {
  try {
    const { kegiatan, deskripsi } = req.body;
    const userId = req.user.id;
    const today = format(new Date(), 'yyyy-MM-dd');
    
    if (!kegiatan) {
      return res.status(400).json({ message: 'Kegiatan wajib diisi' });
    }
    
    // Check if jurnal already exists for today
    const [existingRows] = await pool.query(
      'SELECT * FROM jurnal WHERE user_id = ? AND tanggal = ?',
      [userId, today]
    );
    
    if (existingRows.length > 0) {
      // Update existing
      await pool.query(
        'UPDATE jurnal SET kegiatan = ?, deskripsi = ? WHERE user_id = ? AND tanggal = ?',
        [kegiatan, deskripsi, userId, today]
      );
      
      return res.json({ message: 'Jurnal berhasil diperbarui' });
    }
    
    // Insert new
    await pool.query(
      'INSERT INTO jurnal (user_id, tanggal, kegiatan, deskripsi) VALUES (?, ?, ?, ?)',
      [userId, today, kegiatan, deskripsi]
    );
    
    res.json({ message: 'Jurnal berhasil disimpan' });
  } catch (error) {
    console.error('Create jurnal error:', error);
    res.status(500).json({ message: 'Terjadi kesalahan server' });
  }
});

// Get user's jurnal history
router.get('/', verifyToken, async (req, res) => {
  try {
    const userId = req.user.id;
    const { limit = 30 } = req.query;
    
    const [rows] = await pool.query(
      `SELECT * FROM jurnal 
       WHERE user_id = ? 
       ORDER BY tanggal DESC 
       LIMIT ?`,
      [userId, parseInt(limit)]
    );
    
    res.json(rows);
  } catch (error) {
    console.error('Get jurnal error:', error);
    res.status(500).json({ message: 'Terjadi kesalahan server' });
  }
});

// Get today's jurnal
router.get('/today', verifyToken, async (req, res) => {
  try {
    const userId = req.user.id;
    const today = format(new Date(), 'yyyy-MM-dd');
    
    const [rows] = await pool.query(
      'SELECT * FROM jurnal WHERE user_id = ? AND tanggal = ?',
      [userId, today]
    );
    
    res.json({
      hasJurnal: rows.length > 0,
      jurnal: rows[0] || null
    });
  } catch (error) {
    console.error('Get today jurnal error:', error);
    res.status(500).json({ message: 'Terjadi kesalahan server' });
  }
});

// Get jurnal by ID
router.get('/:id', verifyToken, async (req, res) => {
  try {
    const { id } = req.params;
    const userId = req.user.id;
    
    const [rows] = await pool.query(
      'SELECT * FROM jurnal WHERE id = ? AND user_id = ?',
      [id, userId]
    );
    
    if (rows.length === 0) {
      return res.status(404).json({ message: 'Jurnal tidak ditemukan' });
    }
    
    res.json(rows[0]);
  } catch (error) {
    console.error('Get jurnal by ID error:', error);
    res.status(500).json({ message: 'Terjadi kesalahan server' });
  }
});

// Delete jurnal
router.delete('/:id', verifyToken, async (req, res) => {
  try {
    const { id } = req.params;
    const userId = req.user.id;
    
    const [result] = await pool.query(
      'DELETE FROM jurnal WHERE id = ? AND user_id = ?',
      [id, userId]
    );
    
    if (result.affectedRows === 0) {
      return res.status(404).json({ message: 'Jurnal tidak ditemukan' });
    }
    
    res.json({ message: 'Jurnal berhasil dihapus' });
  } catch (error) {
    console.error('Delete jurnal error:', error);
    res.status(500).json({ message: 'Terjadi kesalahan server' });
  }
});

module.exports = router;
