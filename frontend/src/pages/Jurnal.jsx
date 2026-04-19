import { useState, useEffect } from 'react';
import { BookOpen, Save, CheckCircle, History } from 'lucide-react';
import api from '../utils/api';
import { format } from 'date-fns';
import { id } from 'date-fns/locale';

function Jurnal() {
  const [kegiatan, setKegiatan] = useState('');
  const [deskripsi, setDeskripsi] = useState('');
  const [jurnalList, setJurnalList] = useState([]);
  const [loading, setLoading] = useState(false);
  const [message, setMessage] = useState({ type: '', text: '' });
  const [hasTodayJurnal, setHasTodayJurnal] = useState(false);

  useEffect(() => {
    fetchJurnalList();
    fetchTodayJurnal();
  }, []);

  const fetchJurnalList = async () => {
    try {
      const response = await api.get('/jurnal');
      setJurnalList(response.data);
    } catch (error) {
      console.error('Fetch jurnal error:', error);
    }
  };

  const fetchTodayJurnal = async () => {
    try {
      const response = await api.get('/jurnal/today');
      setHasTodayJurnal(response.data.hasJurnal);
      if (response.data.hasJurnal) {
        setKegiatan(response.data.jurnal.kegiatan);
        setDeskripsi(response.data.jurnal.deskripsi || '');
      }
    } catch (error) {
      console.error('Fetch today jurnal error:', error);
    }
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setLoading(true);
    setMessage({ type: '', text: '' });

    try {
      await api.post('/jurnal', { kegiatan, deskripsi });
      setMessage({ 
        type: 'success', 
        text: hasTodayJurnal ? 'Jurnal berhasil diperbarui!' : 'Jurnal berhasil disimpan!' 
      });
      setHasTodayJurnal(true);
      fetchJurnalList();
    } catch (error) {
      setMessage({ 
        type: 'error', 
        text: error.response?.data?.message || 'Gagal menyimpan jurnal' 
      });
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen bg-gray-50 py-6">
      <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8">
        {/* Header */}
        <div className="mb-6">
          <h1 className="text-2xl font-bold text-gray-900">Jurnal Harian</h1>
          <p className="text-gray-600">
            Catat kegiatan PKL Anda setiap hari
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
                <BookOpen className="w-5 h-5 text-red-500 mr-2" />
              )}
              <p className={message.type === 'success' ? 'text-green-800' : 'text-red-800'}>
                {message.text}
              </p>
            </div>
          </div>
        )}

        {/* Today's Jurnal Form */}
        <div className="card p-6 mb-6">
          <div className="flex items-center justify-between mb-6">
            <h2 className="text-lg font-semibold text-gray-900">
              {format(new Date(), 'EEEE, dd MMMM yyyy', { locale: id })}
            </h2>
            {hasTodayJurnal && (
              <span className="badge-success">Sudah Mengisi</span>
            )}
          </div>

          <form onSubmit={handleSubmit} className="space-y-5">
            <div>
              <label className="label">Kegiatan Hari Ini *</label>
              <textarea
                value={kegiatan}
                onChange={(e) => setKegiatan(e.target.value)}
                rows={4}
                className="input"
                placeholder="Deskripsikan kegiatan yang Anda lakukan hari ini..."
                required
              />
            </div>

            <div>
              <label className="label">Deskripsi Detail (Opsional)</label>
              <textarea
                value={deskripsi}
                onChange={(e) => setDeskripsi(e.target.value)}
                rows={3}
                className="input"
                placeholder="Tambahkan detail atau catatan penting..."
              />
            </div>

            <button
              type="submit"
              disabled={loading || !kegiatan.trim()}
              className="btn-primary w-full py-3"
            >
              {loading ? (
                <div className="flex items-center justify-center space-x-2">
                  <div className="animate-spin rounded-full h-5 w-5 border-b-2 border-white"></div>
                  <span>Menyimpan...</span>
                </div>
              ) : (
                <>
                  <Save className="w-5 h-5 mr-2" />
                  {hasTodayJurnal ? 'Perbarui Jurnal' : 'Simpan Jurnal'}
                </>
              )}
            </button>
          </form>
        </div>

        {/* Jurnal History */}
        <div className="card p-6">
          <h3 className="text-lg font-semibold text-gray-900 mb-4 flex items-center">
            <History className="w-5 h-5 mr-2" />
            Riwayat Jurnal
          </h3>

          {jurnalList.length === 0 ? (
            <div className="text-center py-8 text-gray-500">
              <BookOpen className="w-12 h-12 mx-auto mb-3 text-gray-300" />
              <p>Belum ada jurnal tersimpan</p>
            </div>
          ) : (
            <div className="space-y-4">
              {jurnalList.map((jurnal) => (
                <div 
                  key={jurnal.id} 
                  className="border border-gray-200 rounded-lg p-4 hover:bg-gray-50 transition-colors"
                >
                  <div className="flex items-start justify-between">
                    <div>
                      <p className="text-sm text-gray-500 mb-1">
                        {format(new Date(jurnal.tanggal), 'EEEE, dd MMMM yyyy', { locale: id })}
                      </p>
                      <p className="font-medium text-gray-900">{jurnal.kegiatan}</p>
                      {jurnal.deskripsi && (
                        <p className="text-sm text-gray-600 mt-2">{jurnal.deskripsi}</p>
                      )}
                    </div>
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

export default Jurnal;
