import { useState, useEffect } from 'react';
import { 
  MapPin, 
  BookOpen, 
  FileText, 
  Clock, 
  Calendar,
  CheckCircle,
  AlertCircle,
  PieChart,
  Sparkles,
  TrendingUp,
  Award,
  Target,
  Zap,
  Sun,
  Moon,
  Building2,
  PartyPopper,
  Umbrella,
  Heart
} from 'lucide-react';
import api from '../utils/api';
import { format, getDay } from 'date-fns';
import { id } from 'date-fns/locale';

function Dashboard({ user: userProp }) {
  // Fallback to localStorage if prop is not available
  const [user, setUser] = useState(() => {
    if (userProp) return userProp;
    try {
      const userStr = localStorage.getItem('user');
      return userStr ? JSON.parse(userStr) : null;
    } catch {
      return null;
    }
  });
  
  const [todayStatus, setTodayStatus] = useState(null);
  const [todayJurnal, setTodayJurnal] = useState(null);
  const [statistics, setStatistics] = useState(null);
  const [holidayInfo, setHolidayInfo] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    fetchTodayData();
    checkHolidayStatus();
  }, []);

  const fetchTodayData = async () => {
    try {
      const [absenRes, jurnalRes, statsRes] = await Promise.all([
        api.get('/absensi/today').catch(() => ({ data: null })),
        api.get('/jurnal/today').catch(() => ({ data: null })),
        api.get('/absensi/statistics').catch(() => ({ data: null }))
      ]);
      setTodayStatus(absenRes.data);
      setTodayJurnal(jurnalRes.data);
      setStatistics(statsRes.data);
    } catch (error) {
      console.error('Fetch error:', error);
    } finally {
      setLoading(false);
    }
  };

  // Check if today is weekend or holiday
  const checkHolidayStatus = async () => {
    const today = new Date();
    const dayOfWeek = getDay(today); // 0 = Sunday, 6 = Saturday
    
    // Check weekend
    if (dayOfWeek === 0 || dayOfWeek === 6) {
      setHolidayInfo({
        isHoliday: true,
        type: 'weekend',
        message: dayOfWeek === 0 ? 'Selamat hari Minggu!' : 'Selamat hari Sabtu!',
        subMessage: 'Nikmati waktu istirahatmu'
      });
      return;
    }

    // Check national holiday from API
    try {
      const todayStr = format(today, 'yyyy-MM-dd');
      const response = await api.get(`/events/holidays?date=${todayStr}`).catch(() => ({ data: null }));
      
      if (response.data && response.data.length > 0) {
        const holiday = response.data[0];
        setHolidayInfo({
          isHoliday: true,
          type: 'holiday',
          message: `Selamat ${holiday.judul || 'Hari Libur'}!`,
          subMessage: 'Nikmati hari libur nasionalmu'
        });
      }
    } catch (error) {
      console.error('Holiday check error:', error);
    }
  };

  const getGreeting = () => {
    const hour = new Date().getHours();
    if (hour < 11) return 'Selamat pagi';
    if (hour < 15) return 'Selamat siang';
    if (hour < 18) return 'Selamat sore';
    return 'Selamat malam';
  };

  if (loading) {
    return (
      <div className="min-h-screen bg-gray-50 flex items-center justify-center">
        <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-primary-600"></div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gray-50/50 py-6">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        {/* Hero Welcome Section */}
        <div className="relative overflow-hidden bg-gradient-to-r from-blue-600 via-blue-700 to-indigo-800 rounded-3xl p-8 mb-8 text-white shadow-2xl shadow-blue-500/30">
          <div className="absolute top-0 right-0 -mt-8 -mr-8 w-64 h-64 bg-white/10 rounded-full blur-3xl"></div>
          <div className="absolute bottom-0 left-0 -mb-8 -ml-8 w-48 h-48 bg-indigo-500/20 rounded-full blur-2xl"></div>
          <div className="relative z-10">
            <div className="flex items-center gap-3 mb-2">
              <Sparkles className="w-6 h-6 text-yellow-300" />
              <span className="text-blue-100 text-sm font-medium">Dashboard Prakerin</span>
            </div>
            <h1 className="text-3xl md:text-4xl font-bold mb-2">
              {getGreeting()}, {user?.nama}!
            </h1>
            <p className="text-blue-100 text-lg">
              {format(new Date(), 'EEEE, dd MMMM yyyy', { locale: id })}
            </p>
            <div className="mt-4 flex items-center gap-4 text-sm">
              <div className="flex items-center gap-2 bg-white/20 px-4 py-2 rounded-full backdrop-blur-sm">
                <Building2 className="w-4 h-4" />
                <span>{user?.unit_nama || 'Unit Prakerin'}</span>
              </div>
              <div className="flex items-center gap-2 bg-white/20 px-4 py-2 rounded-full backdrop-blur-sm">
                {holidayInfo?.isHoliday ? (
                  <>
                    <Heart className="w-4 h-4 text-pink-300" />
                    <span>Nikmati Hari Liburmu!</span>
                  </>
                ) : (
                  <>
                    <Zap className="w-4 h-4 text-yellow-300" />
                    <span>Semangat Bekerja!</span>
                  </>
                )}
              </div>
            </div>
          </div>
        </div>

          {/* Modern Stats Overview */}
        {statistics && (
          <div className="grid grid-cols-2 md:grid-cols-4 gap-4 mb-8">
            <div className="bg-gradient-to-br from-emerald-500 to-emerald-600 rounded-2xl p-5 text-white shadow-lg shadow-emerald-500/30">
              <div className="flex items-center justify-between mb-3">
                <CheckCircle className="w-8 h-8 text-emerald-100" />
                <span className="text-emerald-100 text-xs font-medium">Total</span>
              </div>
              <p className="text-3xl font-bold">{statistics.monthly?.hadir || 0}</p>
              <p className="text-emerald-100 text-sm">Hadir</p>
            </div>
            <div className="bg-gradient-to-br from-amber-500 to-orange-500 rounded-2xl p-5 text-white shadow-lg shadow-amber-500/30">
              <div className="flex items-center justify-between mb-3">
                <AlertCircle className="w-8 h-8 text-amber-100" />
                <span className="text-amber-100 text-xs font-medium">Total</span>
              </div>
              <p className="text-3xl font-bold">{statistics.monthly?.terlambat || 0}</p>
              <p className="text-amber-100 text-sm">Terlambat</p>
            </div>
            <div className="bg-gradient-to-br from-blue-500 to-blue-600 rounded-2xl p-5 text-white shadow-lg shadow-blue-500/30">
              <div className="flex items-center justify-between mb-3">
                <FileText className="w-8 h-8 text-blue-100" />
                <span className="text-blue-100 text-xs font-medium">Total</span>
              </div>
              <p className="text-3xl font-bold">{statistics.izin?.total || 0}</p>
              <p className="text-blue-100 text-sm">Izin</p>
            </div>
            <div className="bg-gradient-to-br from-purple-500 to-purple-600 rounded-2xl p-5 text-white shadow-lg shadow-purple-500/30">
              <div className="flex items-center justify-between mb-3">
                <Award className="w-8 h-8 text-purple-100" />
                <span className="text-purple-100 text-xs font-medium">Rate</span>
              </div>
              <p className="text-3xl font-bold">{statistics.monthly?.kehadiranPercentage || 0}%</p>
              <p className="text-purple-100 text-sm">Kehadiran</p>
            </div>
          </div>
        )}

        {/* Status Cards */}
        <div className="grid grid-cols-1 md:grid-cols-3 gap-6 mb-8">
          {/* Absen Status */}
          <div className={`relative overflow-hidden rounded-2xl p-6 text-white shadow-lg transition-all duration-300 hover:shadow-xl hover:scale-[1.02] ${
            holidayInfo?.isHoliday
              ? 'bg-gradient-to-br from-violet-500 via-purple-500 to-fuchsia-500 shadow-purple-500/30'
              : todayStatus?.hasCheckedIn 
                ? 'bg-gradient-to-br from-emerald-500 to-emerald-600 shadow-emerald-500/30' 
                : 'bg-gradient-to-br from-amber-500 to-orange-500 shadow-amber-500/30'
          }`}>
            <div className="absolute top-0 right-0 -mt-4 -mr-4 w-24 h-24 bg-white/10 rounded-full blur-2xl"></div>
            <div className="relative z-10">
              <div className="flex items-center justify-between mb-4">
                <div className="p-3 bg-white/20 rounded-xl backdrop-blur-sm">
                  {holidayInfo?.isHoliday ? (
                    <PartyPopper className="w-7 h-7 text-white" />
                  ) : (
                    <MapPin className="w-7 h-7 text-white" />
                  )}
                </div>
                <span className="bg-white/20 px-3 py-1 rounded-full text-sm font-medium backdrop-blur-sm">
                  {holidayInfo?.isHoliday ? 'Libur' : (todayStatus?.hasCheckedIn ? 'Sudah Absen' : 'Belum Absen')}
                </span>
              </div>
              <h3 className="text-white/80 text-sm font-medium mb-1">
                {holidayInfo?.isHoliday ? holidayInfo.message : 'Status Absen Hari Ini'}
              </h3>
              <div className="mt-2">
                {holidayInfo?.isHoliday ? (
                  <div>
                    <p className="text-2xl font-bold">Libur</p>
                    <p className="text-white/80 text-sm mt-1">{holidayInfo.subMessage}</p>
                  </div>
                ) : todayStatus?.hasCheckedIn ? (
                  <div>
                    <p className="text-3xl font-bold">{todayStatus.checkInTime}</p>
                    {todayStatus.checkOutTime && (
                      <p className="text-white/70 text-sm mt-1">Pulang: {todayStatus.checkOutTime}</p>
                    )}
                  </div>
                ) : (
                  <p className="text-xl font-medium">Ayo check-in sekarang!</p>
                )}
              </div>
            </div>
          </div>

          {/* Jurnal Status */}
          <div className={`relative overflow-hidden rounded-2xl p-6 text-white shadow-lg transition-all duration-300 hover:shadow-xl hover:scale-[1.02] ${
            holidayInfo?.isHoliday
              ? 'bg-gradient-to-br from-teal-400 via-cyan-500 to-blue-500 shadow-cyan-500/30'
              : todayJurnal?.hasJurnal 
                ? 'bg-gradient-to-br from-purple-500 to-purple-600 shadow-purple-500/30' 
                : 'bg-gradient-to-br from-rose-500 to-pink-500 shadow-rose-500/30'
          }`}>
            <div className="absolute top-0 right-0 -mt-4 -mr-4 w-24 h-24 bg-white/10 rounded-full blur-2xl"></div>
            <div className="relative z-10">
              <div className="flex items-center justify-between mb-4">
                <div className="p-3 bg-white/20 rounded-xl backdrop-blur-sm">
                  {holidayInfo?.isHoliday ? (
                    <Umbrella className="w-7 h-7 text-white" />
                  ) : (
                    <BookOpen className="w-7 h-7 text-white" />
                  )}
                </div>
                <span className="bg-white/20 px-3 py-1 rounded-full text-sm font-medium backdrop-blur-sm">
                  {holidayInfo?.isHoliday ? 'Libur' : (todayJurnal?.hasJurnal ? 'Sudah Mengisi' : 'Belum Mengisi')}
                </span>
              </div>
              <h3 className="text-white/80 text-sm font-medium mb-1">
                {holidayInfo?.isHoliday ? 'Istirahat Sejenak' : 'Jurnal Harian'}
              </h3>
              <p className="text-2xl font-bold mt-2">
                {holidayInfo?.isHoliday ? 'Libur' : (todayJurnal?.hasJurnal ? 'Sudah' : 'Belum')}
              </p>
              <p className="text-white/70 text-sm mt-1">
                {holidayInfo?.isHoliday 
                  ? 'Tidak perlu mengisi jurnal hari ini'
                  : todayJurnal?.hasJurnal 
                    ? (todayJurnal.jurnal?.kegiatan?.substring(0, 50) ?? '') + '...'
                    : 'Isi jurnal kegiatan hari ini'
                }
              </p>
            </div>
          </div>

          {/* Time Info - Modern Gradient */}
          <div className="relative overflow-hidden bg-gradient-to-br from-orange-400 to-red-500 rounded-2xl p-6 text-white shadow-lg shadow-orange-500/30">
            <div className="absolute top-0 right-0 -mt-4 -mr-4 w-24 h-24 bg-white/10 rounded-full blur-2xl"></div>
            <div className="relative z-10">
              <div className="flex items-center justify-between mb-4">
                <div className="p-3 bg-white/20 rounded-xl backdrop-blur-sm">
                  <Clock className="w-7 h-7 text-white" />
                </div>
                <span className="bg-white/20 px-3 py-1 rounded-full text-sm font-medium backdrop-blur-sm">
                  Jam Kerja
                </span>
              </div>
              <h3 className="text-white/80 text-sm font-medium mb-3">Informasi Waktu</h3>
              <div className="space-y-3">
                <div className="flex justify-between items-center text-sm">
                  <span className="text-white/70 flex items-center gap-2">
                    <Sun className="w-4 h-4" /> Masuk
                  </span>
                  <span className="font-bold text-lg">08:00 - 09:00</span>
                </div>
                <div className="flex justify-between items-center text-sm">
                  <span className="text-white/70 flex items-center gap-2">
                    <Moon className="w-4 h-4" /> Pulang
                  </span>
                  <span className="font-bold text-lg">16:30</span>
                </div>
                <div className="pt-2 border-t border-white/20">
                  <p className="text-xs text-white/60">
                    Terlambat: Setelah 09:00
                  </p>
                </div>
              </div>
            </div>
          </div>
        </div>

        {/* Quick Actions - Modern Glassmorphism */}
        <div className="card p-6 mb-8">
          <div className="flex items-center gap-2 mb-6">
            <div className="p-2 bg-blue-100 rounded-lg">
              <Target className="w-5 h-5 text-blue-600" />
            </div>
            <h1 className="text-2xl font-bold text-gray-900">Absensi Prakerin</h1>
          </div>
          <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
            <a 
              href="/absen" 
              className="group flex flex-col items-center p-5 rounded-2xl bg-gradient-to-br from-blue-50 to-blue-100 hover:from-blue-100 hover:to-blue-200 transition-all duration-300 hover:shadow-lg hover:shadow-blue-500/20 hover:scale-[1.02]"
            >
              <div className="p-3 bg-white rounded-xl shadow-sm mb-3 group-hover:shadow-md transition-shadow">
                <MapPin className="w-6 h-6 text-blue-600" />
              </div>
              <span className="text-sm font-semibold text-blue-900">Absen</span>
              <span className="text-xs text-blue-600 mt-1">Lokasi & Foto</span>
            </a>
            <a 
              href="/jurnal" 
              className="group flex flex-col items-center p-5 rounded-2xl bg-gradient-to-br from-purple-50 to-purple-100 hover:from-purple-100 hover:to-purple-200 transition-all duration-300 hover:shadow-lg hover:shadow-purple-500/20 hover:scale-[1.02]"
            >
              <div className="p-3 bg-white rounded-xl shadow-sm mb-3 group-hover:shadow-md transition-shadow">
                <BookOpen className="w-6 h-6 text-purple-600" />
              </div>
              <span className="text-sm font-semibold text-purple-900">Jurnal</span>
              <span className="text-xs text-purple-600 mt-1">Catat Kegiatan</span>
            </a>
            <a 
              href="/izin" 
              className="group flex flex-col items-center p-5 rounded-2xl bg-gradient-to-br from-amber-50 to-amber-100 hover:from-amber-100 hover:to-amber-200 transition-all duration-300 hover:shadow-lg hover:shadow-amber-500/20 hover:scale-[1.02]"
            >
              <div className="p-3 bg-white rounded-xl shadow-sm mb-3 group-hover:shadow-md transition-shadow">
                <FileText className="w-6 h-6 text-amber-600" />
              </div>
              <span className="text-sm font-semibold text-amber-900">Izin</span>
              <span className="text-xs text-amber-600 mt-1">Ajukan Izin</span>
            </a>
            <a 
              href="/history" 
              className="group flex flex-col items-center p-5 rounded-2xl bg-gradient-to-br from-emerald-50 to-emerald-100 hover:from-emerald-100 hover:to-emerald-200 transition-all duration-300 hover:shadow-lg hover:shadow-emerald-500/20 hover:scale-[1.02]"
            >
              <div className="p-3 bg-white rounded-xl shadow-sm mb-3 group-hover:shadow-md transition-shadow">
                <Calendar className="w-6 h-6 text-emerald-600" />
              </div>
              <span className="text-sm font-semibold text-emerald-900">Riwayat</span>
              <span className="text-xs text-emerald-600 mt-1">Lihat Data</span>
            </a>
          </div>
        </div>

        {/* Attendance Statistics - Modern */}
        {statistics && (
          <div className="card p-6">
            <div className="flex items-center gap-2 mb-6">
              <div className="p-2 bg-indigo-100 rounded-lg">
                <TrendingUp className="w-5 h-5 text-indigo-600" />
              </div>
              <h3 className="text-lg font-semibold text-gray-900">Statistik Kehadiran Bulan Ini</h3>
            </div>
            
            <div className="grid grid-cols-2 md:grid-cols-4 gap-4 mb-6">
              <div className="relative overflow-hidden bg-gradient-to-br from-emerald-500 to-emerald-600 rounded-2xl p-5 text-white">
                <div className="absolute top-0 right-0 -mt-2 -mr-2 w-12 h-12 bg-white/10 rounded-full blur-xl"></div>
                <p className="text-3xl font-bold">{statistics.monthly?.hadir || 0}</p>
                <p className="text-emerald-100 text-sm mt-1">Hadir</p>
              </div>
              <div className="relative overflow-hidden bg-gradient-to-br from-rose-500 to-rose-600 rounded-2xl p-5 text-white">
                <div className="absolute top-0 right-0 -mt-2 -mr-2 w-12 h-12 bg-white/10 rounded-full blur-xl"></div>
                <p className="text-3xl font-bold">{statistics.monthly?.alpha || 0}</p>
                <p className="text-rose-100 text-sm mt-1">Alpha</p>
              </div>
              <div className="relative overflow-hidden bg-gradient-to-br from-amber-500 to-amber-600 rounded-2xl p-5 text-white">
                <div className="absolute top-0 right-0 -mt-2 -mr-2 w-12 h-12 bg-white/10 rounded-full blur-xl"></div>
                <p className="text-3xl font-bold">{statistics.izin?.total || 0}</p>
                <p className="text-amber-100 text-sm mt-1">Izin</p>
              </div>
              <div className="relative overflow-hidden bg-gradient-to-br from-blue-500 to-blue-600 rounded-2xl p-5 text-white">
                <div className="absolute top-0 right-0 -mt-2 -mr-2 w-12 h-12 bg-white/10 rounded-full blur-xl"></div>
                <p className="text-3xl font-bold">{statistics.monthly?.kehadiranPercentage || 0}%</p>
                <p className="text-blue-100 text-sm mt-1">Persentase</p>
              </div>
            </div>

            <div className="grid grid-cols-3 gap-4 text-center text-sm">
              <div className="p-4 bg-gradient-to-br from-orange-50 to-orange-100 rounded-xl">
                <p className="text-2xl font-bold text-orange-600">{statistics.monthly?.terlambat || 0}x</p>
                <p className="text-orange-700 mt-1">Terlambat</p>
              </div>
              <div className="p-4 bg-gradient-to-br from-purple-50 to-purple-100 rounded-xl">
                <p className="text-2xl font-bold text-purple-600">{statistics.monthly?.pulangCepat || 0}x</p>
                <p className="text-purple-700 mt-1">Pulang Cepat</p>
              </div>
              <div className="p-4 bg-gradient-to-br from-pink-50 to-pink-100 rounded-xl">
                <p className="text-2xl font-bold text-pink-600">{statistics.izin?.sakit || 0}x</p>
                <p className="text-pink-700 mt-1">Sakit</p>
              </div>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}

export default Dashboard;
