import { useState, useEffect } from 'react';
import { FileText, Send, CheckCircle, Clock, XCircle, History, LogOut, AlertCircle, Info } from 'lucide-react';
import api from '../utils/api';
import { format } from 'date-fns';
import { id } from 'date-fns/locale';

function Izin() {
  const [formData, setFormData] = useState({
    tanggal_mulai: '',
    tanggal_selesai: '',
    jenis: 'izin',
    alasan: ''
  });
  const [izinList, setIzinList] = useState([]);
  const [loading, setLoading] = useState(false);
  const [message, setMessage] = useState({ type: '', text: '' });
  
  // Get today's checkout time info
  const today = new Date();
  const dayOfWeek = today.getDay();
  const isFriday = dayOfWeek === 5;
  const normalCheckout = isFriday ? '15:00' : '16:00';
  const dayName = isFriday ? 'Jumat' : 'ini';
  
  // Quick pulang cepat function
  const setPulangCepat = () => {
    const todayStr = format(new Date(), 'yyyy-MM-dd');
    setFormData({
      tanggal_mulai: todayStr,
      tanggal_selesai: todayStr,
      jenis: 'izin',
      alasan: `Pulang cepat pada hari ${dayName} (melebihi jam ${normalCheckout})`
    });
    // Scroll to form
    document.getElementById('izin-form')?.scrollIntoView({ behavior: 'smooth' });
  };

  useEffect(() => {
    fetchIzinList();
  }, []);

  const fetchIzinList = async () => {
    try {
      const response = await api.get('/izin');
      setIzinList(response.data);
    } catch (error) {
      console.error('Fetch izin error:', error);
    }
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setLoading(true);
    setMessage({ type: '', text: '' });

    try {
      await api.post('/izin', formData);
      setMessage({ type: 'success', text: 'Pengajuan izin berhasil dikirim!' });
      setFormData({
        tanggal_mulai: '',
        tanggal_selesai: '',
        jenis: 'izin',
        alasan: ''
      });
      fetchIzinList();
    } catch (error) {
      setMessage({ 
        type: 'error', 
        text: error.response?.data?.message || 'Gagal mengajukan izin' 
      });
    } finally {
      setLoading(false);
    }
  };

  const handleDelete = async (id) => {
    if (!confirm('Yakin ingin membatalkan pengajuan izin ini?')) return;

    try {
      await api.delete(`/izin/${id}`);
      setMessage({ type: 'success', text: 'Pengajuan izin berhasil dibatalkan' });
      fetchIzinList();
    } catch (error) {
      setMessage({ 
        type: 'error', 
        text: error.response?.data?.message || 'Gagal membatalkan izin' 
      });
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
      case 'izin': return 'Izin';
      case 'cuti': return 'Cuti';
      default: return jenis;
    }
  };

  return (
    <div className="min-h-screen bg-gray-50 py-6">
      <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8">
        {/* Header */}
        <div className="mb-6">
          <h1 className="text-2xl font-bold text-gray-900">Pengajuan Izin</h1>
          <p className="text-gray-600">
            Ajukan izin sakit, izin tidak masuk, atau cuti
          </p>
        </div>

        {/* Checkout Info Box */}
        <div className="mb-6 bg-blue-50 border border-blue-200 rounded-lg p-4">
          <div className="flex items-start">
            <Info className="w-5 h-5 text-blue-600 mr-2 mt-0.5" />
            <div className="flex-1">
              <h3 className="font-medium text-blue-900">Informasi Waktu Check-out</h3>
              <p className="text-sm text-blue-800 mt-1">
                Hari ini ({format(today, 'EEEE', { locale: id })}): Check-out normal jam <strong>{normalCheckout}</strong>
                {isFriday && <span className="ml-2">(Hari Jumat)</span>}
              </p>
              <p className="text-sm text-blue-700 mt-2">
                Ingin check-out lebih awal? Ajukan izin pulang cepat terlebih dahulu untuk mendapat persetujuan pembimbing.
              </p>
              <button
                onClick={setPulangCepat}
                className="mt-3 inline-flex items-center px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 transition text-sm"
              >
                <LogOut className="w-4 h-4 mr-2" />
                Ajukan Pulang Cepat Hari Ini
              </button>
            </div>
          </div>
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
                <FileText className="w-5 h-5 text-red-500 mr-2" />
              )}
              <p className={message.type === 'success' ? 'text-green-800' : 'text-red-800'}>
                {message.text}
              </p>
            </div>
          </div>
        )}

        {/* Form */}
        <div id="izin-form" className="card p-6 mb-6">
          <h2 className="text-lg font-semibold text-gray-900 mb-6">Form Pengajuan Izin</h2>

          <form onSubmit={handleSubmit} className="space-y-5">
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div>
                <label className="label">Tanggal Mulai *</label>
                <input
                  type="date"
                  value={formData.tanggal_mulai}
                  onChange={(e) => setFormData({ ...formData, tanggal_mulai: e.target.value })}
                  className="input"
                  required
                />
              </div>
              <div>
                <label className="label">Tanggal Selesai *</label>
                <input
                  type="date"
                  value={formData.tanggal_selesai}
                  onChange={(e) => setFormData({ ...formData, tanggal_selesai: e.target.value })}
                  className="input"
                  required
                />
              </div>
            </div>

            <div>
              <label className="label">Jenis Izin *</label>
              <select
                value={formData.jenis}
                onChange={(e) => setFormData({ ...formData, jenis: e.target.value })}
                className="input"
                required
              >
                <option value="izin">Izin Tidak Masuk</option>
                <option value="sakit">Sakit</option>
                <option value="cuti">Cuti</option>
              </select>
            </div>

            <div>
              <label className="label">Alasan *</label>
              <textarea
                value={formData.alasan}
                onChange={(e) => setFormData({ ...formData, alasan: e.target.value })}
                rows={3}
                className="input"
                placeholder="Jelaskan alasan pengajuan izin..."
                required
              />
            </div>

            <button
              type="submit"
              disabled={loading}
              className="btn-primary w-full py-3"
            >
              {loading ? (
                <div className="flex items-center justify-center space-x-2">
                  <div className="animate-spin rounded-full h-5 w-5 border-b-2 border-white"></div>
                  <span>Mengirim...</span>
                </div>
              ) : (
                <>
                  <Send className="w-5 h-5 mr-2" />
                  Ajukan Izin
                </>
              )}
            </button>
          </form>
        </div>

        {/* History */}
        <div className="card p-6">
          <h3 className="text-lg font-semibold text-gray-900 mb-4 flex items-center">
            <History className="w-5 h-5 mr-2" />
            Riwayat Pengajuan
          </h3>

          {izinList.length === 0 ? (
            <div className="text-center py-8 text-gray-500">
              <FileText className="w-12 h-12 mx-auto mb-3 text-gray-300" />
              <p>Belum ada pengajuan izin</p>
            </div>
          ) : (
            <div className="space-y-4">
              {izinList.map((izin) => (
                <div 
                  key={izin.id} 
                  className="border border-gray-200 rounded-lg p-4"
                >
                  <div className="flex items-start justify-between">
                    <div className="flex-1">
                      <div className="flex items-center space-x-3 mb-2">
                        <span className="badge-info">{getJenisLabel(izin.jenis)}</span>
                        {getStatusBadge(izin.status)}
                      </div>
                      <p className="text-sm text-gray-500 mb-1">
                        {format(new Date(izin.tanggal_mulai), 'dd MMM yyyy', { locale: id })} - 
                        {format(new Date(izin.tanggal_selesai), 'dd MMM yyyy', { locale: id })}
                      </p>
                      <p className="text-gray-900">{izin.alasan}</p>
                      <p className="text-xs text-gray-400 mt-2">
                        Diajukan: {format(new Date(izin.created_at), 'dd MMM yyyy HH:mm', { locale: id })}
                      </p>
                    </div>
                    {izin.status === 'pending' && (
                      <button
                        onClick={() => handleDelete(izin.id)}
                        className="text-red-500 hover:text-red-700 text-sm ml-4"
                      >
                        Batalkan
                      </button>
                    )}
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}

export default Izin;
