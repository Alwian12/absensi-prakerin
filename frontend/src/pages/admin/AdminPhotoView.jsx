import { useState, useEffect } from 'react';
import { Camera, X, Calendar, User, MapPin, CheckCircle, AlertCircle } from 'lucide-react';
import api from '../../utils/api';
import { format, parseISO } from 'date-fns';
import { id } from 'date-fns/locale';

function AdminPhotoView() {
  const [attendanceData, setAttendanceData] = useState([]);
  const [loading, setLoading] = useState(true);
  const [selectedPhoto, setSelectedPhoto] = useState(null);
  const [filter, setFilter] = useState({
    date: format(new Date(), 'yyyy-MM-dd'),
    type: 'all' // all, check_in, check_out
  });

  useEffect(() => {
    fetchAttendanceData();
  }, [filter]);

  const fetchAttendanceData = async () => {
    try {
      setLoading(true);
      const response = await api.get('/admin/attendance-photos', {
        params: {
          date: filter.date,
          type: filter.type
        }
      });
      setAttendanceData(response.data);
    } catch (error) {
      console.error('Fetch error:', error);
    } finally {
      setLoading(false);
    }
  };

  const getStatusBadge = (status) => {
    const styles = {
      tepat_waktu: 'bg-green-100 text-green-700',
      terlambat: 'bg-yellow-100 text-yellow-700',
      pulang_cepat: 'bg-orange-100 text-orange-700',
      pulang_cepat_izin: 'bg-blue-100 text-blue-700',
      lewat: 'bg-gray-100 text-gray-700'
    };
    
    const labels = {
      tepat_waktu: 'Tepat Waktu',
      terlambat: 'Terlambat',
      pulang_cepat: 'Pulang Cepat',
      pulang_cepat_izin: 'Pulang Cepat (Izin)',
      lewat: 'Lewat'
    };

    return (
      <span className={`inline-flex items-center gap-1 px-2 py-1 rounded-full text-xs font-medium ${styles[status] || 'bg-gray-100 text-gray-700'}`}>
        {status === 'tepat_waktu' ? <CheckCircle className="w-3 h-3" /> : <AlertCircle className="w-3 h-3" />}
        {labels[status] || status}
      </span>
    );
  };

  return (
    <div className="min-h-screen bg-gray-50 py-6">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="mb-6">
          <h1 className="text-2xl font-bold text-gray-900">Verifikasi Foto Absensi</h1>
          <p className="text-gray-600">Cek dan verifikasi foto kehadiran peserta PKL</p>
        </div>

        {/* Filters */}
        <div className="card p-4 mb-6">
          <div className="flex flex-wrap gap-4">
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">Tanggal</label>
              <input
                type="date"
                value={filter.date}
                onChange={(e) => setFilter({ ...filter, date: e.target.value })}
                className="input-field"
              />
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">Jenis Foto</label>
              <select
                value={filter.type}
                onChange={(e) => setFilter({ ...filter, type: e.target.value })}
                className="input-field"
              >
                <option value="all">Semua</option>
                <option value="check_in">Check-in</option>
                <option value="check_out">Check-out</option>
              </select>
            </div>
          </div>
        </div>

        {/* Photo Grid */}
        {loading ? (
          <div className="text-center py-12">
            <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-blue-600 mx-auto"></div>
            <p className="mt-4 text-gray-600">Memuat data...</p>
          </div>
        ) : attendanceData.length === 0 ? (
          <div className="card p-8 text-center">
            <Camera className="w-12 h-12 text-gray-400 mx-auto mb-4" />
            <p className="text-gray-600">Tidak ada foto absensi untuk tanggal ini</p>
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            {attendanceData.map((record) => (
              <div key={record.id} className="card overflow-hidden">
                {/* Check-in Photo */}
                {(filter.type === 'all' || filter.type === 'check_in') && record.foto_check_in && (
                  <div className="border-b border-gray-100 pb-4 mb-4">
                    <div className="flex items-center justify-between mb-2">
                      <span className="text-sm font-medium text-gray-700 flex items-center gap-1">
                        <Camera className="w-4 h-4" /> Check-in
                      </span>
                      <span className="text-xs text-gray-500">{record.check_in}</span>
                    </div>
                    <div 
                      className="relative aspect-square bg-gray-100 rounded-lg overflow-hidden cursor-pointer hover:opacity-90 transition-opacity"
                      onClick={() => setSelectedPhoto({
                        src: record.foto_check_in,
                        type: 'Check-in',
                        nama: record.nama,
                        time: record.check_in,
                        status: record.status_check_in,
                        location: { lat: record.lat_check_in, lng: record.lng_check_in }
                      })}
                    >
                      <img
                        src={record.foto_check_in}
                        alt={`Check-in ${record.nama}`}
                        className="w-full h-full object-cover"
                      />
                    </div>
                    <div className="mt-2 flex justify-between items-center">
                      {getStatusBadge(record.status_check_in)}
                      {record.lat_check_in && (
                        <span className="text-xs text-gray-500 flex items-center gap-1">
                          <MapPin className="w-3 h-3" />
                          Lokasi tercatat
                        </span>
                      )}
                    </div>
                  </div>
                )}

                {/* Check-out Photo */}
                {(filter.type === 'all' || filter.type === 'check_out') && record.foto_check_out && (
                  <div>
                    <div className="flex items-center justify-between mb-2">
                      <span className="text-sm font-medium text-gray-700 flex items-center gap-1">
                        <Camera className="w-4 h-4" /> Check-out
                      </span>
                      <span className="text-xs text-gray-500">{record.check_out}</span>
                    </div>
                    <div 
                      className="relative aspect-square bg-gray-100 rounded-lg overflow-hidden cursor-pointer hover:opacity-90 transition-opacity"
                      onClick={() => setSelectedPhoto({
                        src: record.foto_check_out,
                        type: 'Check-out',
                        nama: record.nama,
                        time: record.check_out,
                        status: record.status_check_out,
                        location: { lat: record.lat_check_out, lng: record.lng_check_out }
                      })}
                    >
                      <img
                        src={record.foto_check_out}
                        alt={`Check-out ${record.nama}`}
                        className="w-full h-full object-cover"
                      />
                    </div>
                    <div className="mt-2 flex justify-between items-center">
                      {getStatusBadge(record.status_check_out)}
                      {record.lat_check_out && (
                        <span className="text-xs text-gray-500 flex items-center gap-1">
                          <MapPin className="w-3 h-3" />
                          Lokasi tercatat
                        </span>
                      )}
                    </div>
                  </div>
                )}

                {/* User Info */}
                <div className="mt-4 pt-4 border-t border-gray-100">
                  <div className="flex items-center gap-2">
                    <User className="w-4 h-4 text-gray-400" />
                    <span className="font-medium text-gray-900">{record.nama}</span>
                  </div>
                  <div className="flex items-center gap-2 mt-1">
                    <Calendar className="w-4 h-4 text-gray-400" />
                    <span className="text-sm text-gray-600">
                      {record.tanggal ? format(parseISO(record.tanggal), 'EEEE, dd MMMM yyyy', { locale: id }) : '-'}
                    </span>
                  </div>
                </div>
              </div>
            ))}
          </div>
        )}

        {/* Photo Modal */}
        {selectedPhoto && (
          <div className="fixed inset-0 bg-black/80 z-50 flex items-center justify-center p-4">
            <div className="bg-white rounded-lg max-w-4xl w-full max-h-[90vh] overflow-hidden">
              <div className="flex items-center justify-between p-4 border-b">
                <div>
                  <h3 className="font-semibold text-gray-900">{selectedPhoto.type} - {selectedPhoto.nama}</h3>
                  <p className="text-sm text-gray-600">{selectedPhoto.time}</p>
                </div>
                <button
                  onClick={() => setSelectedPhoto(null)}
                  className="p-2 hover:bg-gray-100 rounded-full transition-colors"
                >
                  <X className="w-5 h-5" />
                </button>
              </div>
              <div className="p-4">
                <img
                  src={selectedPhoto.src}
                  alt={selectedPhoto.type}
                  className="w-full max-h-[60vh] object-contain rounded-lg"
                />
              </div>
              <div className="p-4 border-t bg-gray-50">
                <div className="flex flex-wrap gap-4 text-sm">
                  <div className="flex items-center gap-2">
                    <User className="w-4 h-4 text-gray-400" />
                    <span>{selectedPhoto.nama}</span>
                  </div>
                  <div className="flex items-center gap-2">
                    <Clock className="w-4 h-4 text-gray-400" />
                    <span>{selectedPhoto.time}</span>
                  </div>
                  {selectedPhoto.location?.lat && (
                    <div className="flex items-center gap-2">
                      <MapPin className="w-4 h-4 text-gray-400" />
                      <span>{selectedPhoto.location.lat.toFixed(6)}, {selectedPhoto.location.lng.toFixed(6)}</span>
                    </div>
                  )}
                  <div className="flex items-center gap-2">
                    {getStatusBadge(selectedPhoto.status)}
                  </div>
                </div>
              </div>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}

export default AdminPhotoView;
