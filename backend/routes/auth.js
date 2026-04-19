const express = require('express');
const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');
const { pool } = require('../config/database');
const { sanitizeInput, validateRequired } = require('../middleware/validator');

const router = express.Router();

// Apply sanitization to all auth routes
router.use(sanitizeInput);

// Login PKL
router.post('/login', validateRequired(['nama', 'password']), async (req, res) => {
  try {
    const { nama, password } = req.body;
    
    console.log('Login attempt:', { nama, password: password ? '***' : 'empty' });
    
    if (!nama || !password) {
      return res.status(400).json({ message: 'Nama dan password wajib diisi' });
    }
    
    const [rows] = await pool.query(
      'SELECT * FROM users_pkl WHERE nama = ? AND status = "aktif"',
      [nama]
    );
    
    console.log('User found:', rows.length > 0 ? 'YES' : 'NO');
    
    if (rows.length === 0) {
      return res.status(401).json({ message: 'Nama atau password salah' });
    }
    
    const user = rows[0];
    const isValidPassword = await bcrypt.compare(password, user.password);
    
    if (!isValidPassword) {
      return res.status(401).json({ message: 'Nama atau password salah' });
    }
    
    const token = jwt.sign(
      { 
        id: user.id, 
        nama: user.nama, 
        role: 'pkl',
        unit_id: user.unit_id 
      },
      process.env.JWT_SECRET,
      { expiresIn: process.env.JWT_EXPIRES_IN }
    );
    
    res.json({
      message: 'Login berhasil',
      token,
      user: {
        id: user.id,
        nama: user.nama,
        email: user.email,
        asal_sekolah: user.asal_sekolah,
        jurusan: user.jurusan
      }
    });
  } catch (error) {
    console.error('Login error:', error);
    res.status(500).json({ message: 'Terjadi kesalahan server' });
  }
});

// Login Admin
router.post('/admin/login', validateRequired(['username', 'password']), async (req, res) => {
  try {
    const { username, password } = req.body;
    
    if (!username || !password) {
      return res.status(400).json({ message: 'Username dan password wajib diisi' });
    }
    
    const [rows] = await pool.query(
      'SELECT * FROM admins WHERE username = ?',
      [username]
    );
    
    if (rows.length === 0) {
      return res.status(401).json({ message: 'Username atau password salah' });
    }
    
    const admin = rows[0];
    const isValidPassword = await bcrypt.compare(password, admin.password);
    
    if (!isValidPassword) {
      return res.status(401).json({ message: 'Username atau password salah' });
    }
    
    const token = jwt.sign(
      { 
        id: admin.id, 
        nama: admin.nama, 
        role: 'admin',
        unit_id: admin.unit_id 
      },
      process.env.JWT_SECRET,
      { expiresIn: process.env.JWT_EXPIRES_IN }
    );
    
    res.json({
      message: 'Login berhasil',
      token,
      user: {
        id: admin.id,
        nama: admin.nama,
        username: admin.username,
        role: 'admin'
      }
    });
  } catch (error) {
    console.error('Admin login error:', error);
    res.status(500).json({ message: 'Terjadi kesalahan server' });
  }
});

module.exports = router;
