const express = require('express');
const cors = require('cors');
const helmet = require('helmet');
const rateLimit = require('express-rate-limit');
require('dotenv').config();

const { testConnection, pool } = require('./config/database');

const app = express();
const PORT = process.env.PORT || 3000;

// Security Middleware
app.use(helmet({
  contentSecurityPolicy: {
    directives: {
      defaultSrc: ["'self'"],
      styleSrc: ["'self'", "'unsafe-inline'"],
      scriptSrc: ["'self'", "'unsafe-inline'"],
      imgSrc: ["'self'", "data:", "blob:"],
      mediaSrc: ["'self'", "data:", "blob:"],
      connectSrc: ["'self'", "http://localhost:*", "ws://localhost:*"],
      fontSrc: ["'self'", "data:"],
    },
  },
}));

// Rate limiting
const limiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  max: 100,
  message: 'Terlalu banyak request, silakan coba lagi nanti'
});
app.use(limiter);

// Stricter rate limit for auth endpoints
const authLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  max: 5,
  message: 'Terlalu banyak percobaan login, silakan coba lagi dalam 15 menit'
});

// CORS configuration - allow all localhost origins
app.use(cors({
  origin: ['http://localhost:5173', 'http://127.0.0.1:5173', 'http://localhost:3000'],
  credentials: true,
  methods: ['GET', 'POST', 'PUT', 'DELETE', 'OPTIONS'],
  allowedHeaders: ['Content-Type', 'Authorization']
}));

app.use(express.json({ limit: '10mb' }));
app.use(express.urlencoded({ extended: true, limit: '10mb' }));

// Routes with rate limiting
app.use('/api/auth', authLimiter, require('./routes/auth'));
app.use('/api/absensi', require('./routes/absensi'));
app.use('/api/jurnal', require('./routes/jurnal'));
app.use('/api/izin', require('./routes/izin'));
app.use('/api/admin', require('./routes/admin'));
app.use('/api/export', require('./routes/export'));
app.use('/api/admin', require('./routes/settings'));
app.use('/api/events', require('./routes/events'));
app.use('/api/penilaian', require('./routes/penilaian'));

// Root endpoint
app.get('/', (req, res) => {
  res.json({
    message: 'Absensi PKL API',
    status: 'running',
    timestamp: new Date().toISOString(),
    endpoints: ['/api/auth', '/api/admin', '/api/health']
  });
});

// Health check endpoint
app.get('/api/health', async (req, res) => {
  try {
    const connection = await pool.getConnection();
    await connection.query('SELECT 1');
    connection.release();
    res.json({
      status: 'ok',
      database: 'connected',
      timestamp: new Date().toISOString()
    });
  } catch (error) {
    res.status(500).json({
      status: 'error',
      database: 'disconnected',
      error: error.message,
      timestamp: new Date().toISOString()
    });
  }
});

// Initialize database
const initDatabase = async () => {
  try {
    const connection = await pool.getConnection();
    
    // Create database if not exists
    await connection.query(`CREATE DATABASE IF NOT EXISTS ${process.env.DB_NAME || 'absensi_pkl'}`);
    await connection.query(`USE ${process.env.DB_NAME || 'absensi_pkl'}`);
    
    // Create tables
    await connection.query(`
      CREATE TABLE IF NOT EXISTS unit_kantor (
        id INT AUTO_INCREMENT PRIMARY KEY,
        nama_unit VARCHAR(100) NOT NULL,
        alamat TEXT,
        latitude DECIMAL(10, 8) NOT NULL,
        longitude DECIMAL(11, 8) NOT NULL,
        radius_meter INT DEFAULT 100,
        created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
      )
    `);
    
    await connection.query(`
      CREATE TABLE IF NOT EXISTS admins (
        id INT AUTO_INCREMENT PRIMARY KEY,
        nama VARCHAR(100) NOT NULL,
        username VARCHAR(50) NOT NULL UNIQUE,
        password VARCHAR(255) NOT NULL,
        unit_id INT,
        created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
        FOREIGN KEY (unit_id) REFERENCES unit_kantor(id)
      )
    `);
    
    await connection.query(`
      CREATE TABLE IF NOT EXISTS users_pkl (
        id INT AUTO_INCREMENT PRIMARY KEY,
        nama VARCHAR(100) NOT NULL,
        email VARCHAR(100) UNIQUE,
        password VARCHAR(255) NOT NULL,
        asal_sekolah VARCHAR(100),
        jurusan VARCHAR(50),
        tanggal_mulai DATE,
        tanggal_selesai DATE,
        unit_id INT,
        status ENUM('aktif', 'selesai', 'nonaktif') DEFAULT 'aktif',
        created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
        FOREIGN KEY (unit_id) REFERENCES unit_kantor(id)
      )
    `);
    
    await connection.query(`
      CREATE TABLE IF NOT EXISTS absensi (
        id INT AUTO_INCREMENT PRIMARY KEY,
        user_id INT NOT NULL,
        tanggal DATE NOT NULL,
        check_in TIME,
        check_out TIME,
        lat_check_in DECIMAL(10, 8),
        lng_check_in DECIMAL(11, 8),
        lat_check_out DECIMAL(10, 8),
        lng_check_out DECIMAL(11, 8),
        foto_check_in TEXT,
        foto_check_out TEXT,
        status_check_in ENUM('tepat_waktu', 'terlambat', 'tidak_hadir', 'izin') DEFAULT 'tidak_hadir',
        status_check_out ENUM('tepat_waktu', 'pulang_cepat', 'pulang_cepat_izin', 'lewat') DEFAULT 'lewat',
        created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
        FOREIGN KEY (user_id) REFERENCES users_pkl(id),
        UNIQUE KEY unique_absensi_per_hari (user_id, tanggal)
      )
    `);
    
    // Alter table to add foto columns if they don't exist (for existing tables)
    try {
      await connection.query(`ALTER TABLE absensi ADD COLUMN IF NOT EXISTS foto_check_in TEXT`);
      await connection.query(`ALTER TABLE absensi ADD COLUMN IF NOT EXISTS foto_check_out TEXT`);
    } catch (alterError) {
      // Columns might already exist, ignore error
      console.log('Note: foto columns may already exist');
    }
    
    // Alter table to update ENUMs
    try {
      await connection.query(`
        ALTER TABLE absensi 
        MODIFY COLUMN status_check_out 
        ENUM('tepat_waktu', 'pulang_cepat', 'pulang_cepat_izin', 'lewat') 
        DEFAULT 'lewat'
      `);
      console.log('✅ ENUM status_check_out updated');
    } catch (enumError) {
      console.log('Note: ENUM status_check_out may already be correct');
    }
    
    try {
      await connection.query(`
        ALTER TABLE absensi 
        MODIFY COLUMN status_check_in 
        ENUM('tepat_waktu', 'terlambat', 'tidak_hadir', 'izin') 
        DEFAULT 'tidak_hadir'
      `);
      console.log('✅ ENUM status_check_in updated');
    } catch (enumError) {
      console.log('Note: ENUM status_check_in may already be correct');
    }
    
    // Create security logs table for anti-fake GPS monitoring
    await connection.query(`
      CREATE TABLE IF NOT EXISTS absensi_security_logs (
        id INT AUTO_INCREMENT PRIMARY KEY,
        user_id INT NOT NULL,
        tanggal DATE NOT NULL,
        check_type ENUM('checkin', 'checkout') NOT NULL,
        alerts JSON NOT NULL,
        created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
        FOREIGN KEY (user_id) REFERENCES users_pkl(id)
      )
    `);
    
    await connection.query(`
      CREATE TABLE IF NOT EXISTS jurnal (
        id INT AUTO_INCREMENT PRIMARY KEY,
        user_id INT NOT NULL,
        tanggal DATE NOT NULL,
        kegiatan TEXT NOT NULL,
        deskripsi TEXT,
        created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
        FOREIGN KEY (user_id) REFERENCES users_pkl(id)
      )
    `);
    
    await connection.query(`
      CREATE TABLE IF NOT EXISTS izin (
        id INT AUTO_INCREMENT PRIMARY KEY,
        user_id INT NOT NULL,
        tanggal_mulai DATE NOT NULL,
        tanggal_selesai DATE NOT NULL,
        jenis ENUM('sakit', 'izin', 'cuti') NOT NULL,
        alasan TEXT NOT NULL,
        status ENUM('pending', 'disetujui', 'ditolak') DEFAULT 'pending',
        created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
        FOREIGN KEY (user_id) REFERENCES users_pkl(id)
      )
    `);
    
    // Insert default data
    const [unitRows] = await connection.query('SELECT COUNT(*) as count FROM unit_kantor');
    if (unitRows[0].count === 0) {
      await connection.query(`
        INSERT INTO unit_kantor (nama_unit, alamat, latitude, longitude, radius_meter) 
        VALUES ('Dinas Kominfo', 'Jl. Contoh No. 123, Kota', -6.2088, 106.8456, 100)
      `);
    }
    
    const [adminRows] = await connection.query('SELECT COUNT(*) as count FROM admins');
    if (adminRows[0].count === 0) {
      const bcrypt = require('bcryptjs');
      const hashedPassword = await bcrypt.hash('admin123', 10);
      await connection.query(`
        INSERT INTO admins (nama, username, password, unit_id) 
        VALUES ('Administrator', 'admin', ?, 1)
      `, [hashedPassword]);
    }
    
    const [userRows] = await connection.query('SELECT COUNT(*) as count FROM users_pkl');
    if (userRows[0].count === 0) {
      const bcrypt = require('bcryptjs');
      const hashedPassword = await bcrypt.hash('pkl123', 10);
      await connection.query(`
        INSERT INTO users_pkl (nama, email, password, asal_sekolah, jurusan, tanggal_mulai, tanggal_selesai, unit_id) 
        VALUES ('Peserta Demo', 'pkl@demo.com', ?, 'SMK Demo', 'RPL', '2024-01-01', '2024-06-30', 1)
      `, [hashedPassword]);
    }
    
    console.log('✅ Database initialized');
    connection.release();
  } catch (error) {
    console.error('❌ Database initialization failed:', error);
  }
};

// Start server
const startServer = async () => {
  await testConnection();
  await initDatabase();
  
  app.listen(PORT, () => {
    console.log(`🚀 Server running on http://localhost:${PORT}`);
  });
};

startServer();
