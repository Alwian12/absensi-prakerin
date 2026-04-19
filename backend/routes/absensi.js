const express = require('express');
const { pool } = require('../config/database');
const { verifyToken } = require('../middleware/auth');
const { isWithinGeofence } = require('../utils/geofencing');
const { format } = require('date-fns');

const router = express.Router();

// Security validation for location data
const validateLocationSecurity = async (userId, latitude, longitude, accuracy) => {
  const alerts = [];
  
  // 1. Check for impossibly perfect accuracy (fake GPS signature)
  if (accuracy === 0 || accuracy < 5) {
    alerts.push('Akurasi lokasi terlalu sempurna - suspect fake GPS');
  }
  
  // 2. Check for teleportation (impossible movement speed)
  const [lastRecord] = await pool.query(
    `SELECT lat_check_out, lng_check_out, check_out 
     FROM absensi 
     WHERE user_id = ? AND lat_check_out IS NOT NULL
     ORDER BY tanggal DESC, check_out DESC 
     LIMIT 1`,
    [userId]
  );
  
  if (lastRecord.length > 0) {
    const last = lastRecord[0];
    const timeDiff = (new Date() - new Date(last.check_out)) / 1000 / 60; // minutes
    
    if (timeDiff > 0 && timeDiff < 60) { // Within 1 hour
      const distance = calculateDistance(
        last.lat_check_out, last.lng_check_out,
        latitude, longitude
      );
      const speed = distance / (timeDiff / 60); // km/h
      
      if (speed > 150) { // More than 150 km/h
        alerts.push(`Kecepatan tidak wajar: ${speed.toFixed(0)} km/h dalam ${timeDiff.toFixed(0)} menit`);
      }
    }
  }
  
  // 3. Check for duplicate coordinates (common in fake GPS apps)
  const [recentRecords] = await pool.query(
    `SELECT lat_check_in, lng_check_in 
     FROM absensi 
     WHERE user_id = ? 
     AND lat_check_in = ? AND lng_check_in = ?
     AND tanggal >= DATE_SUB(CURDATE(), INTERVAL 7 DAY)`,
    [userId, latitude, longitude]
  );
  
  if (recentRecords.length > 2) {
    alerts.push('Koordinat identik dengan absensi sebelumnya - possible spoofing');
  }
  
  return {
    isSuspicious: alerts.length > 0,
    alerts: alerts
  };
};

// Calculate distance between two coordinates (Haversine formula)
const calculateDistance = (lat1, lon1, lat2, lon2) => {
  const R = 6371; // Earth's radius in km
  const dLat = (lat2 - lat1) * Math.PI / 180;
  const dLon = (lon2 - lon1) * Math.PI / 180;
  const a = Math.sin(dLat/2) * Math.sin(dLat/2) +
            Math.cos(lat1 * Math.PI / 180) * Math.cos(lat2 * Math.PI / 180) *
            Math.sin(dLon/2) * Math.sin(dLon/2);
  const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1-a));
  return R * c;
};

// Get office location
router.get('/office-location', verifyToken, async (req, res) => {
  try {
    const [rows] = await pool.query(
      'SELECT latitude, longitude, radius_meter FROM unit_kantor WHERE id = ?',
      [req.user.unit_id]
    );
    
    if (rows.length === 0) {
      return res.status(404).json({ message: 'Lokasi kantor tidak ditemukan' });
    }
    
    res.json({
      latitude: rows[0].latitude,
      longitude: rows[0].longitude,
      radius: rows[0].radius_meter
    });
  } catch (error) {
    console.error('Get office location error:', error);
    res.status(500).json({ message: 'Terjadi kesalahan server' });
  }
});

// Check-in
router.post('/checkin', verifyToken, async (req, res) => {
  try {
    const { latitude, longitude, foto } = req.body;
    const userId = req.user.id;
    const today = format(new Date(), 'yyyy-MM-dd');
    const currentTime = format(new Date(), 'HH:mm:ss');
    
    // Check if weekend (Saturday or Sunday) - 0=Sunday, 6=Saturday
    const dayOfWeek = new Date().getDay();
    if (dayOfWeek === 0 || dayOfWeek === 6) {
      const dayName = dayOfWeek === 0 ? 'Minggu' : 'Sabtu';
      return res.status(403).json({
        message: `Hari ini hari ${dayName}. Hari libur, tidak perlu absen.`,
        isWeekend: true,
        day: dayName
      });
    }
    
    // Check if national holiday
    const [holidayRows] = await pool.query(
      'SELECT judul FROM events WHERE tipe = ? AND tanggal_mulai = ?',
      ['libur', today]
    );
    
    if (holidayRows.length > 0) {
      const holidayName = holidayRows[0].judul;
      return res.status(403).json({
        message: `Hari ini hari libur nasional: ${holidayName}. Tidak perlu absen.`,
        isHoliday: true,
        holidayName: holidayName
      });
    }
    
    // Get office location
    const [officeRows] = await pool.query(
      'SELECT latitude, longitude, radius_meter FROM unit_kantor WHERE id = ?',
      [req.user.unit_id]
    );
    
    if (officeRows.length === 0) {
      return res.status(404).json({ message: 'Lokasi kantor tidak ditemukan' });
    }
    
    const office = officeRows[0];
    
    // Check geofence
    const geofence = isWithinGeofence(
      parseFloat(latitude), 
      parseFloat(longitude), 
      office.latitude, 
      office.longitude, 
      office.radius_meter
    );
    
    if (!geofence.within) {
      return res.status(400).json({
        message: `Anda berada di luar radius kantor (${geofence.distance}m dari kantor, batas: ${geofence.radius}m)`,
        distance: geofence.distance,
        within: false
      });
    }
    
    // SECURITY: Validate location for fake GPS
    const securityCheck = await validateLocationSecurity(userId, latitude, longitude, req.body.accuracy);
    if (securityCheck.isSuspicious) {
      console.warn(`[SECURITY] User ${userId} suspicious activity:`, securityCheck.alerts);
      // Log to database for admin review
      await pool.query(
        `INSERT INTO absensi_security_logs (user_id, tanggal, check_type, alerts, created_at) 
         VALUES (?, ?, 'checkin', ?, NOW())`,
        [userId, today, JSON.stringify(securityCheck.alerts)]
      );
      // Still allow but flag for review - or block if policy requires
      // For now, we'll allow but add warning
    }
    
    // Check if already checked in today
    const [existingRows] = await pool.query(
      'SELECT * FROM absensi WHERE user_id = ? AND tanggal = ?',
      [userId, today]
    );
    
    if (existingRows.length > 0 && existingRows[0].check_in) {
      return res.status(400).json({ message: 'Anda sudah check-in hari ini' });
    }
    
    // Check attendance time: 08:00-09:00 = on-time, after 09:00 = late
    const startTime = '08:00:00';
    const lateTime = '09:00:00';
    let statusCheckIn;
    
    if (currentTime < startTime) {
      statusCheckIn = 'belum_waktu'; // Before 08:00 - not yet time
    } else if (currentTime <= lateTime) {
      statusCheckIn = 'tepat_waktu'; // 08:00-09:00 - on time
    } else {
      statusCheckIn = 'terlambat'; // After 09:00 - late
    }
    
    if (existingRows.length > 0) {
      // Update existing record
      await pool.query(
        `UPDATE absensi 
         SET check_in = ?, lat_check_in = ?, lng_check_in = ?, status_check_in = ?, foto_check_in = ?
         WHERE user_id = ? AND tanggal = ?`,
        [currentTime, latitude, longitude, statusCheckIn, foto || null, userId, today]
      );
    } else {
      // Insert new record
      await pool.query(
        `INSERT INTO absensi (user_id, tanggal, check_in, lat_check_in, lng_check_in, status_check_in, foto_check_in)
         VALUES (?, ?, ?, ?, ?, ?, ?)`,
        [userId, today, currentTime, latitude, longitude, statusCheckIn, foto || null]
      );
    }
    
    res.json({
      message: 'Check-in berhasil',
      time: currentTime,
      status: statusCheckIn,
      distance: geofence.distance,
      within: true
    });
  } catch (error) {
    console.error('Check-in error:', error);
    res.status(500).json({ message: 'Terjadi kesalahan server' });
  }
});

// Check-out
router.post('/checkout', verifyToken, async (req, res) => {
  try {
    const { latitude, longitude, foto } = req.body;
    const userId = req.user.id;
    const today = format(new Date(), 'yyyy-MM-dd');
    const currentTime = format(new Date(), 'HH:mm:ss');
    
    // Check if weekend (Saturday or Sunday) - 0=Sunday, 6=Saturday
    const dayOfWeek = new Date().getDay();
    if (dayOfWeek === 0 || dayOfWeek === 6) {
      const dayName = dayOfWeek === 0 ? 'Minggu' : 'Sabtu';
      return res.status(403).json({
        message: `Hari ini hari ${dayName}. Hari libur, tidak perlu absen.`,
        isWeekend: true,
        day: dayName
      });
    }
    
    // Get office location
    const [officeRows] = await pool.query(
      'SELECT latitude, longitude, radius_meter FROM unit_kantor WHERE id = ?',
      [req.user.unit_id]
    );
    
    if (officeRows.length === 0) {
      return res.status(404).json({ message: 'Lokasi kantor tidak ditemukan' });
    }
    
    const office = officeRows[0];
    
    // Check geofence
    const geofence = isWithinGeofence(
      parseFloat(latitude), 
      parseFloat(longitude), 
      office.latitude, 
      office.longitude, 
      office.radius_meter
    );
    
    if (!geofence.within) {
      return res.status(400).json({
        message: `Anda berada di luar radius kantor (${geofence.distance}m dari kantor, batas: ${geofence.radius}m)`,
        distance: geofence.distance,
        within: false
      });
    }
    
    // SECURITY: Validate location for fake GPS
    const securityCheck = await validateLocationSecurity(userId, latitude, longitude, req.body.accuracy);
    if (securityCheck.isSuspicious) {
      console.warn(`[SECURITY] User ${userId} suspicious activity:`, securityCheck.alerts);
      // Log to database for admin review
      await pool.query(
        `INSERT INTO absensi_security_logs (user_id, tanggal, check_type, alerts, created_at) 
         VALUES (?, ?, 'checkout', ?, NOW())`,
        [userId, today, JSON.stringify(securityCheck.alerts)]
      );
      // Still allow but flag for review
    }
    
    // Check if checked in today
    const [existingRows] = await pool.query(
      'SELECT * FROM absensi WHERE user_id = ? AND tanggal = ?',
      [userId, today]
    );
    
    if (existingRows.length === 0 || !existingRows[0].check_in) {
      return res.status(400).json({ message: 'Anda belum check-in hari ini' });
    }
    
    if (existingRows[0].check_out) {
      return res.status(400).json({ message: 'Anda sudah check-out hari ini' });
    }
    
    // Check checkout time - Friday at 15:00, other days at 16:30
    const checkoutDayOfWeek = new Date().getDay(); // 0=Sunday, 1=Monday, ..., 5=Friday
    const isFriday = checkoutDayOfWeek === 5;
    const normalCheckout = isFriday ? '15:00:00' : '16:30:00';
    
    let statusCheckOut;
    
    if (currentTime < normalCheckout) {
      // Check if user has approved izin for today using MySQL native date
      console.log(`[DEBUG] Checking izin for user ${userId} on ${today}`);
      console.log(`[DEBUG] Current time: ${currentTime}, Normal checkout: ${normalCheckout}`);
      
      const [izinRows] = await pool.query(
        `SELECT * FROM izin 
         WHERE user_id = ? 
         AND status = 'disetujui'
         AND CURDATE() BETWEEN tanggal_mulai AND tanggal_selesai`,
        [userId]
      );
      
      console.log(`[DEBUG] Found ${izinRows.length} approved izin for today`);
      if (izinRows.length > 0) {
        console.log(`[DEBUG] Izin details:`, izinRows[0]);
      }
      
      if (izinRows.length === 0) {
        return res.status(403).json({
          message: `Check-out ditolak! Waktu normal check-out adalah ${normalCheckout.substring(0, 5)}. Anda mencoba check-out pada ${currentTime}. Silakan ajukan izin pulang cepat melalui menu Izin untuk mendapatkan persetujuan pembimbing.`,
          currentTime: currentTime,
          normalCheckout: normalCheckout,
          requiresIzin: true
        });
      }
      
      statusCheckOut = 'pulang_cepat_izin';
    } else {
      statusCheckOut = 'tepat_waktu';
    }
    
    await pool.query(
      `UPDATE absensi 
       SET check_out = ?, lat_check_out = ?, lng_check_out = ?, status_check_out = ?, foto_check_out = ?
       WHERE user_id = ? AND tanggal = ?`,
      [currentTime, latitude, longitude, statusCheckOut, foto || null, userId, today]
    );
    
    res.json({
      message: 'Check-out berhasil',
      time: currentTime,
      status: statusCheckOut,
      distance: geofence.distance,
      within: true
    });
  } catch (error) {
    console.error('Check-out error:', error);
    console.error('Error details:', {
      message: error.message,
      code: error.code,
      sql: error.sql,
      sqlState: error.sqlState
    });
    res.status(500).json({ 
      message: 'Terjadi kesalahan server: ' + error.message,
      error: error.message 
    });
  }
});

// Get today's status
router.get('/today', verifyToken, async (req, res) => {
  try {
    const userId = req.user.id;
    const today = format(new Date(), 'yyyy-MM-dd');
    
    const [rows] = await pool.query(
      'SELECT * FROM absensi WHERE user_id = ? AND tanggal = ?',
      [userId, today]
    );
    
    res.json({
      hasCheckedIn: rows.length > 0 && rows[0].check_in !== null,
      hasCheckedOut: rows.length > 0 && rows[0].check_out !== null,
      checkInTime: rows[0]?.check_in || null,
      checkOutTime: rows[0]?.check_out || null,
      statusCheckIn: rows[0]?.status_check_in || null,
      statusCheckOut: rows[0]?.status_check_out || null
    });
  } catch (error) {
    console.error('Get today status error:', error);
    res.status(500).json({ message: 'Terjadi kesalahan server' });
  }
});

// Get attendance history
router.get('/history', verifyToken, async (req, res) => {
  try {
    const userId = req.user.id;
    const { limit = 30 } = req.query;
    
    const [rows] = await pool.query(
      `SELECT * FROM absensi 
       WHERE user_id = ? 
       ORDER BY tanggal DESC 
       LIMIT ?`,
      [userId, parseInt(limit)]
    );
    
    res.json(rows);
  } catch (error) {
    console.error('Get history error:', error);
    res.status(500).json({ message: 'Terjadi kesalahan server' });
  }
});

// Get attendance statistics for current user
router.get('/statistics', verifyToken, async (req, res) => {
  try {
    const userId = req.user.id;
    const currentMonth = new Date().getMonth() + 1;
    const currentYear = new Date().getFullYear();
    
    // Total attendance this month
    const [monthlyStats] = await pool.query(
      `SELECT 
        COUNT(*) as totalDays,
        SUM(CASE WHEN check_in IS NOT NULL THEN 1 ELSE 0 END) as hadir,
        SUM(CASE WHEN check_in IS NULL THEN 1 ELSE 0 END) as tidakHadir,
        SUM(CASE WHEN status_check_in = 'terlambat' THEN 1 ELSE 0 END) as terlambat,
        SUM(CASE WHEN status_check_out = 'pulang_cepat' OR status_check_out = 'pulang_cepat_izin' THEN 1 ELSE 0 END) as pulangCepat
       FROM absensi 
       WHERE user_id = ? 
       AND MONTH(tanggal) = ? 
       AND YEAR(tanggal) = ?`,
      [userId, currentMonth, currentYear]
    );
    
    // Get izin statistics
    const [izinStats] = await pool.query(
      `SELECT 
        COUNT(*) as totalIzin,
        SUM(CASE WHEN jenis = 'sakit' THEN 1 ELSE 0 END) as sakit,
        SUM(CASE WHEN jenis = 'cuti' THEN 1 ELSE 0 END) as cuti,
        SUM(CASE WHEN jenis = 'dispensasi' THEN 1 ELSE 0 END) as dispensasi
       FROM izin 
       WHERE user_id = ? 
       AND MONTH(tanggal_mulai) = ? 
       AND YEAR(tanggal_mulai) = ?
       AND status = 'disetujui'`,
      [userId, currentMonth, currentYear]
    );
    
    // Calculate attendance percentage
    const stats = monthlyStats[0];
    const totalHariKerja = stats.totalDays || 1;
    const kehadiranPercentage = Math.round((stats.hadir / totalHariKerja) * 100);
    
    res.json({
      monthly: {
        totalDays: stats.totalDays || 0,
        hadir: stats.hadir || 0,
        tidakHadir: stats.tidakHadir || 0,
        terlambat: stats.terlambat || 0,
        pulangCepat: stats.pulangCepat || 0,
        kehadiranPercentage: kehadiranPercentage || 0,
        alpha: (stats.tidakHadir || 0) - (izinStats[0].totalIzin || 0)
      },
      izin: {
        total: izinStats[0].totalIzin || 0,
        sakit: izinStats[0].sakit || 0,
        cuti: izinStats[0].cuti || 0,
        dispensasi: izinStats[0].dispensasi || 0
      }
    });
  } catch (error) {
    console.error('Get statistics error:', error);
    res.status(500).json({ message: 'Terjadi kesalahan server' });
  }
});

module.exports = router;
