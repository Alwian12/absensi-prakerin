import { useState, useEffect } from 'react';
import { 
  Calendar, 
  CheckCircle, 
  XCircle, 
  Clock, 
  Filter,
  Search,
  ArrowLeft
} from 'lucide-react';
import api from '../../utils/api';
import { format, parseISO } from 'date-fns';
import { id } from 'date-fns/locale';
import { Link } from 'react-router-dom';

function AdminIzin() {
  const [izinList, setIzinList] = useState([]);
  const [loading, setLoading] = useState(true);
  const [filter, setFilter] = useState('all'); // all, pending, disetujui, ditolak
  const [searchTerm, setSearchTerm] = useState('');
  const [message, setMessage] = useState({ type: '', text: '' });

  useEffect(() => {
    fetchIzinList();
  }, [filter]);

  const fetchIzinList = async () => {
    try {
      setLoading(true);
      let url = '/admin/izin';
      if (filter !== 'all') {
        url += `?status=${filter}`;
      }
      const response = await api.get(url);
      setIzinList(response.data);
    } catch (error) {
      console.error('Fetch izin error:', error);
    } finally {
      setLoading(false);
    }
  };

  const handleApprove = async (id) => {
    try {
      const response = await api.put(`/admin/izin/${id}/approve`);
      if (response.data.absensiCreated > 0) {
        setMessage({ 
          type: 'success', 
          text: `Izin disetujui! ${response.data.absensiCreated} absensi otomatis dibuat.` 
        });
      } else {
        setMessage({ type: 'success', text: 'Izin berhasil disetujui!' });
      }
      fetchIzinList();
    } catch (error) {
      setMessage({ type: 'error', text: 'Gagal menyetujui izin' });
    }
  };

  const handleReject = async (id) => {
    try {
      await api.put(`/admin/izin/${id}/reject`);
      setMessage({ type: 'success', text: 'Izin berhasil ditolak!' });
      fetchIzinList();
    } catch (error) {
      setMessage({ type: 'error', text: 'Gagal menolak izin' });
    }
  };

  const getStatusBadge = (status) => {
    switch (status) {
      case 'pending':
        return <span className="badge-warning flex items-center"><Clock className="w-3 h-3 mr-1" /> Pending</span>;
      case 'disetujui':
        return <span className="badge-success flex items-center"><CheckCircle className="w-3 h-3 mr-1" /> Disetujui</span>;
      case 'ditolak':
        return <span className="badge-danger flex items-center"><XCircle className="w-3 h-3 mr-1" /> Ditolak</span>;
      default:
        return <span className="badge">{status}</span>;
    }
  };

  const getJenisLabel = (jenis) => {
    switch (jenis) {
      case 'sakit': return 'Sakit';
      case 'cuti': return 'Cuti';
      case 'izin': return 'Izin';
      default: return jenis;
    }
  };

  const filteredIzin = izinList.filter(izin => 
    izin.nama_peserta?.toLowerCase().includes(searchTerm.toLowerCase()) ||
    izin.alasan?.toLowerCase().includes(searchTerm.toLowerCase())
  );

  if (loading) {
    return (
      <div className="min-h-screen bg-gray-50 flex items-center justify-center">
        <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-primary-600"></div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gray-50 py-6">
      <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8">
        {/* Header */}
        <div className="mb-6">
          <Link 
            to="/admin/dashboard" 
            className="text-gray-600 hover:text-gray-900 flex items-center mb-4"
          >
            <ArrowLeft className="w-4 h-4 mr-1" />
            Kembali ke Dashboard
          </Link>
          <h1 className="text-2xl font-bold text-gray-900 flex items-center">
            <Calendar className="w-6 h-6 mr-2" />
            Manajemen Izin & Cuti
          </h1>
          <p className="text-gray-600">
            Kelola pengajuan izin, sakit, dan cuti peserta PKL
          </p>
        </div>

        {/* Message */}
        {message.text && (
          <div className={`mb-6 p-4 rounded-lg ${
            message.type === 'success' ? 'bg-green-50 border border-green-200' : 'bg-red-50 border border-red-200'
          }`}>
            <div className="flex items-center">
              {message.type === 'success' ? (
                <CheckCircle className="w-5 h-5 text-green-500 mr-2" />
              ) : (
                <XCircle className="w-5 h-5 text-red-500 mr-2" />
              )}
              <p className={message.type === 'success' ? 'text-green-800' : 'text-red-800'}>
                {message.text}
              </p>
            </div>
          </div>
        )}

        {/* Filters */}
        <div className="card p-4 mb-6">
          <div className="flex flex-col md:flex-row md:items-center md:justify-between gap-4">
            {/* Search */}
            <div className="relative flex-1 max-w-md">
              <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-5 h-5 text-gray-400" />
              <input
                type="text"
                placeholder="Cari nama peserta atau alasan..."
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
                className="input pl-10 w-full"
              />
            </div>

            {/* Filter Buttons */}
            <div className="flex items-center space-x-2">
              <Filter className="w-5 h-5 text-gray-500" />
              <select
                value={filter}
                onChange={(e) => setFilter(e.target.value)}
                className="input py-2"
              >
                <option value="all">Semua Status</option>
                <option value="pending">Pending</option>
                <option value="disetujui">Disetujui</option>
                <option value="ditolak">Ditolak</option>
              </select>
            </div>
          </div>
        </div>

        {/* Stats */}
        <div className="grid grid-cols-2 md:grid-cols-4 gap-4 mb-6">
          <div className="card p-4 bg-yellow-50">
            <p className="text-sm text-yellow-600">Pending</p>
            <p className="text-2xl font-bold text-yellow-800">
              {izinList.filter(i => i.status === 'pending').length}
            </p>
          </div>
          <div className="card p-4 bg-green-50">
            <p className="text-sm text-green-600">Disetujui</p>
            <p className="text-2xl font-bold text-green-800">
              {izinList.filter(i => i.status === 'disetujui').length}
            </p>
          </div>
          <div className="card p-4 bg-red-50">
            <p className="text-sm text-red-600">Ditolak</p>
            <p className="text-2xl font-bold text-red-800">
              {izinList.filter(i => i.status === 'ditolak').length}
            </p>
          </div>
          <div className="card p-4 bg-blue-50">
            <p className="text-sm text-blue-600">Total</p>
            <p className="text-2xl font-bold text-blue-800">{izinList.length}</p>
          </div>
        </div>

        {/* Izin List */}
        <div className="card overflow-hidden">
          <div className="overflow-x-auto">
            <table className="min-w-full divide-y divide-gray-200">
              <thead className="bg-gray-50">
                <tr>
                  <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                    Peserta
                  </th>
                  <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                    Jenis & Tanggal
                  </th>
                  <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                    Alasan
                  </th>
                  <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                    Status
                  </th>
                  <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                    Aksi
                  </th>
                </tr>
              </thead>
              <tbody className="bg-white divide-y divide-gray-200">
                {filteredIzin.length === 0 ? (
                  <tr>
                    <td colSpan="5" className="px-6 py-8 text-center text-gray-500">
                      <Calendar className="w-12 h-12 mx-auto mb-3 text-gray-300" />
                      <p>Tidak ada data izin</p>
                    </td>
                  </tr>
                ) : (
                  filteredIzin.map((izin) => (
                    <tr key={izin.id} className="hover:bg-gray-50">
                      <td className="px-6 py-4 whitespace-nowrap">
                        <div className="flex items-center">
                          <div className="w-8 h-8 rounded-full bg-primary-100 flex items-center justify-center mr-3">
                            <span className="text-primary-600 font-medium text-sm">
                              {izin.nama_peserta?.charAt(0).toUpperCase()}
                            </span>
                          </div>
                          <div>
                            <p className="text-sm font-medium text-gray-900">{izin.nama_peserta}</p>
                          </div>
                        </div>
                      </td>
                      <td className="px-6 py-4 whitespace-nowrap">
                        <p className="text-sm font-medium text-gray-900">
                          {getJenisLabel(izin.jenis)}
                        </p>
                        <p className="text-sm text-gray-500">
                          {izin.tanggal_mulai ? format(parseISO(izin.tanggal_mulai), 'dd MMM yyyy', { locale: id }) : '-'} - {izin.tanggal_selesai ? format(parseISO(izin.tanggal_selesai), 'dd MMM yyyy', { locale: id }) : '-'}
                        </p>
                      </td>
                      <td className="px-6 py-4">
                        <p className="text-sm text-gray-900 max-w-xs truncate" title={izin.alasan}>
                          {izin.alasan}
                        </p>
                      </td>
                      <td className="px-6 py-4 whitespace-nowrap">
                        {getStatusBadge(izin.status)}
                      </td>
                      <td className="px-6 py-4 whitespace-nowrap">
                        {izin.status === 'pending' ? (
                          <div className="flex space-x-2">
                            <button
                              onClick={() => handleApprove(izin.id)}
                              className="btn-success py-1 px-3 text-sm"
                            >
                              <CheckCircle className="w-4 h-4 mr-1 inline" />
                              Setuju
                            </button>
                            <button
                              onClick={() => handleReject(izin.id)}
                              className="btn-danger py-1 px-3 text-sm"
                            >
                              <XCircle className="w-4 h-4 mr-1 inline" />
                              Tolak
                            </button>
                          </div>
                        ) : (
                          <span className="text-sm text-gray-500">
                            {izin.status === 'disetujui' ? '✓ Disetujui' : '✗ Ditolak'}
                          </span>
                        )}
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
        </div>
      </div>
    </div>
  );
}

export default AdminIzin;
