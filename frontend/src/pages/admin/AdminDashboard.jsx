import { useState, useEffect } from 'react';
import { 
  Users, 
  UserCheck, 
  Clock, 
  AlertCircle,
  TrendingUp,
  Calendar,
  CheckCircle,
  FileText,
  ArrowUpRight,
  Activity
} from 'lucide-react';
import api from '../../utils/api';
import { format, parseISO } from 'date-fns';
import { id } from 'date-fns/locale';

// Modern StatCard Component
function StatCard({ title, value, icon: Icon, gradient, iconBg }) {
  return (
    <div className={`relative overflow-hidden bg-gradient-to-br ${gradient} rounded-2xl p-4 sm:p-5 text-white shadow-lg hover:shadow-xl transition-all duration-300 hover:scale-[1.02] group`}>
      <div className="relative z-10">
        <div className="flex items-center justify-between mb-2">
          <div className={`p-2 rounded-xl ${iconBg} backdrop-blur-sm`}>
            <Icon className="w-5 h-5 text-white" />
          </div>
          <ArrowUpRight className="w-4 h-4 text-white/60 group-hover:text-white transition-colors" />
        </div>
        <p className="text-2xl sm:text-3xl font-bold">{value}</p>
        <p className="text-xs sm:text-sm text-white/80 font-medium">{title}</p>
      </div>
      {/* Decorative circle */}
      <div className="absolute -bottom-4 -right-4 w-20 h-20 bg-white/10 rounded-full blur-2xl" />
    </div>
  );
}

function AdminDashboard() {
  const [stats, setStats] = useState(null);
  const [weeklyData, setWeeklyData] = useState([]);
  const [recentIzin, setRecentIzin] = useState([]);
  const [error, setError] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    fetchDashboardData();
  }, []);

  const fetchDashboardData = async () => {
    try {
      setLoading(true);
      setError(null);
      
      // Fetch dashboard stats
      const dashboardRes = await api.get('/admin/dashboard');
      if (dashboardRes?.data?.statistics) {
        setStats(dashboardRes.data.statistics);
      }
      
      // Fetch weekly data
      const chartRes = await api.get('/admin/attendance-chart');
      if (chartRes?.data?.weekly) {
        setWeeklyData(chartRes.data.weekly);
      }
      
      // Fetch pending izin
      const izinRes = await api.get('/admin/izin?status=pending');
      if (izinRes?.data && Array.isArray(izinRes.data)) {
        setRecentIzin(izinRes.data.slice(0, 5));
      } else {
        setRecentIzin([]);
      }
      
    } catch (error) {
      console.error('Fetch dashboard error:', error);
      const errorMsg = error.response?.data?.message || error.message || 'Gagal memuat data dashboard';
      setError(`Error: ${errorMsg}. Silakan cek koneksi atau refresh halaman.`);
    } finally {
      setLoading(false);
    }
  };

  const getStatusBadge = (status) => {
    switch (status) {
      case 'tepat_waktu':
        return <span className="px-2 py-1 bg-green-100 text-green-700 rounded-full text-xs font-medium">Tepat Waktu</span>;
      case 'terlambat':
        return <span className="px-2 py-1 bg-yellow-100 text-yellow-700 rounded-full text-xs font-medium">Terlambat</span>;
      case 'izin':
        return <span className="px-2 py-1 bg-blue-100 text-blue-700 rounded-full text-xs font-medium">Izin</span>;
      case 'tidak_hadir':
        return <span className="px-2 py-1 bg-red-100 text-red-700 rounded-full text-xs font-medium">Alpha</span>;
      default:
        return <span className="px-2 py-1 bg-gray-100 text-gray-700 rounded-full text-xs font-medium">{status}</span>;
    }
  };

  if (loading) {
    return (
      <div className="flex items-center justify-center min-h-screen bg-gradient-to-br from-slate-50 to-slate-100">
        <div className="relative">
          <div className="animate-spin rounded-full h-16 w-16 border-4 border-blue-100 border-t-blue-600"></div>
          <div className="absolute inset-0 animate-pulse rounded-full h-16 w-16 border-4 border-transparent border-t-blue-400 opacity-50"></div>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gradient-to-br from-slate-50 via-white to-slate-100 p-4 sm:p-6 lg:p-8">
      <div className="max-w-7xl mx-auto">
        {/* Error Message */}
        {error && (
          <div className="mb-6 p-4 bg-red-50 border border-red-200 rounded-xl">
            <p className="text-red-600 text-center">{error}</p>
          </div>
        )}
        
        {/* Header */}
        <div className="mb-8 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
          <div>
            <h1 className="text-2xl sm:text-3xl font-bold bg-gradient-to-r from-slate-800 to-slate-600 bg-clip-text text-transparent">
              Dashboard Admin
            </h1>
            <p className="text-slate-500 mt-1 text-sm sm:text-base">Monitoring absensi dan kehadiran peserta Prakerin</p>
          </div>
          <div className="flex items-center gap-2 text-sm text-slate-500 bg-white/80 backdrop-blur-sm px-4 py-2 rounded-full shadow-sm border border-slate-200">
            <Activity className="w-4 h-4 text-green-500" />
            <span>Live Data</span>
          </div>
        </div>

        {/* Stats Cards - Modern Glassmorphism */}
        <div className="grid grid-cols-2 lg:grid-cols-5 gap-4 mb-8">
          <StatCard 
            title="Total Peserta" 
            value={stats?.totalPeserta || 0} 
            icon={Users}
            gradient="from-blue-500 to-indigo-600"
            iconBg="bg-blue-500/20"
          />
          <StatCard 
            title="Hadir Hari Ini" 
            value={stats?.hadirHariIni || 0} 
            icon={UserCheck}
            gradient="from-emerald-500 to-teal-600"
            iconBg="bg-emerald-500/20"
          />
          <StatCard 
            title="Terlambat" 
            value={stats?.terlambat || 0} 
            icon={Clock}
            gradient="from-amber-500 to-orange-600"
            iconBg="bg-amber-500/20"
          />
          <StatCard 
            title="Izin Pending" 
            value={stats?.izinPending || 0} 
            icon={FileText}
            gradient="from-violet-500 to-purple-600"
            iconBg="bg-violet-500/20"
          />
          <StatCard 
            title="Tidak Hadir" 
            value={stats?.tidakHadirHariIni || 0} 
            icon={AlertCircle}
            gradient="from-rose-500 to-pink-600"
            iconBg="bg-rose-500/20"
          />
        </div>

        {/* Weekly Attendance */}
        <div className="bg-white/80 backdrop-blur-sm rounded-2xl shadow-lg border border-slate-200/50 p-6 mb-8">
          <div className="flex items-center justify-between mb-6">
            <h2 className="text-lg sm:text-xl font-bold text-slate-800 flex items-center gap-2">
              <div className="p-2 bg-blue-100 rounded-xl">
                <TrendingUp className="w-5 h-5 text-blue-600" />
              </div>
              Kehadiran 7 Hari Terakhir
            </h2>
          </div>

        {weeklyData.length === 0 ? (
          <div className="text-center py-12 text-gray-400">
            <TrendingUp className="w-16 h-16 mx-auto mb-4 opacity-30" />
            <p>Belum ada data absensi 7 hari terakhir</p>
          </div>
        ) : (
          <div className="space-y-3">
            {weeklyData.map((day, index) => (
              <div key={index} className="flex items-center justify-between p-4 bg-gray-50 rounded-xl">
                <div className="flex items-center gap-4">
                  <div className="w-12 h-12 bg-blue-100 rounded-xl flex items-center justify-center">
                    <span className="text-lg font-bold text-blue-600">
                      {day.tanggal ? format(parseISO(day.tanggal), 'dd') : '-'}
                    </span>
                  </div>
                  <div>
                    <p className="font-semibold text-gray-900">
                      {day.tanggal ? format(parseISO(day.tanggal), 'EEEE', { locale: id }) : '-'}
                    </p>
                    <p className="text-sm text-gray-500">
                      {day.tanggal ? format(parseISO(day.tanggal), 'dd MMMM yyyy', { locale: id }) : '-'}
                    </p>
                  </div>
                </div>
                <div className="flex items-center gap-4 text-sm">
                  <div className="flex items-center gap-1">
                    <div className="w-2 h-2 bg-green-500 rounded-full"></div>
                    <span className="text-gray-700">{day.hadir || 0}</span>
                  </div>
                  <div className="flex items-center gap-1">
                    <div className="w-2 h-2 bg-yellow-500 rounded-full"></div>
                    <span className="text-gray-700">{day.terlambat || 0}</span>
                  </div>
                  <div className="flex items-center gap-1">
                    <div className="w-2 h-2 bg-red-500 rounded-full"></div>
                    <span className="text-gray-700">{day.tidak_hadir || 0}</span>
                  </div>
                  <div className="flex items-center gap-1">
                    <div className="w-2 h-2 bg-blue-500 rounded-full"></div>
                    <span className="text-gray-700">{day.izin || 0}</span>
                  </div>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>

      {/* Pending Izin */}
      <div className="bg-white rounded-2xl shadow-lg p-6">
        <div className="flex items-center justify-between mb-6">
          <h2 className="text-xl font-bold text-gray-900 flex items-center gap-2">
            <Calendar className="w-6 h-6 text-blue-600" />
            Pengajuan Izin Pending
          </h2>
          <a 
            href="/admin/izin" 
            className="text-sm text-blue-600 hover:text-blue-700 font-medium"
          >
            Lihat Semua →
          </a>
        </div>

        {recentIzin.length === 0 ? (
          <div className="text-center py-12 text-gray-400">
            <CheckCircle className="w-16 h-16 mx-auto mb-4 opacity-30" />
            <p>Tidak ada pengajuan izin pending</p>
          </div>
        ) : (
          <div className="space-y-3">
            {recentIzin.map((izin) => (
              <div key={izin.id} className="flex items-center justify-between p-4 bg-gray-50 rounded-xl">
                <div className="flex items-center gap-4">
                  <div className="w-10 h-10 bg-blue-100 rounded-full flex items-center justify-center">
                    <FileText className="w-5 h-5 text-blue-600" />
                  </div>
                  <div>
                    <p className="font-semibold text-gray-900">{izin.nama || izin.nama_peserta || '-'}</p>
                    <p className="text-sm text-gray-500">
                      {izin.jenis || '-'} • {izin.tanggal_mulai || '-'} s/d {izin.tanggal_selesai || '-'}
                    </p>
                  </div>
                </div>
                <span className="px-3 py-1 bg-yellow-100 text-yellow-700 rounded-full text-sm font-medium">
                  Pending
                </span>
              </div>
            ))}
          </div>
        )}
        </div>
      </div>
    </div>
  );
}

export default AdminDashboard;
