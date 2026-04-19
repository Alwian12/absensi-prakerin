import { useState, useEffect } from 'react';
import { MapPin, Save, AlertCircle, CheckCircle, Navigation } from 'lucide-react';
import api from '../../utils/api';

function Settings() {
  const [office, setOffice] = useState({
    nama_unit: '',
    alamat: '',
    latitude: '',
    longitude: '',
    radius_meter: 100
  });
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [message, setMessage] = useState({ type: '', text: '' });

  useEffect(() => {
    fetchOfficeLocation();
  }, []);

  const fetchOfficeLocation = async () => {
    try {
      const response = await api.get('/absensi/office-location');
      setOffice({
        nama_unit: response.data.nama_unit || 'Dinas Kominfo',
        alamat: response.data.alamat || '',
        latitude: response.data.latitude,
        longitude: response.data.longitude,
        radius_meter: response.data.radius || 100
      });
    } catch (error) {
      console.error('Fetch office error:', error);
      setMessage({ type: 'error', text: 'Gagal memuat data lokasi' });
    } finally {
      setLoading(false);
    }
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setSaving(true);
    setMessage({ type: '', text: '' });

    try {
      await api.put('/admin/office-location', office);
      setMessage({ type: 'success', text: 'Pengaturan berhasil disimpan!' });
    } catch (error) {
      console.error('Save error:', error);
      setMessage({ type: 'error', text: 'Gagal menyimpan pengaturan' });
    } finally {
      setSaving(false);
    }
  };

  const getCurrentLocation = () => {
    if (!navigator.geolocation) {
      setMessage({ type: 'error', text: 'Browser tidak mendukung geolocation' });
      return;
    }

    navigator.geolocation.getCurrentPosition(
      (position) => {
        setOffice(prev => ({
          ...prev,
          latitude: position.coords.latitude,
          longitude: position.coords.longitude
        }));
        setMessage({ type: 'success', text: 'Lokasi berhasil diambil!' });
      },
      (error) => {
        setMessage({ type: 'error', text: 'Gagal mengambil lokasi: ' + error.message });
      }
    );
  };

  if (loading) {
    return (
      <div className="min-h-screen bg-gray-50 flex items-center justify-center">
        <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-primary-600"></div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gray-50 py-6">
      <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8">
        {/* Header */}
        <div className="mb-6">
          <h1 className="text-2xl font-bold text-gray-900 flex items-center">
            <MapPin className="w-6 h-6 mr-2" />
            Pengaturan Lokasi Kantor
          </h1>
          <p className="text-gray-600">
            Atur koordinat dan radius geofencing untuk absensi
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
                <AlertCircle className="w-5 h-5 text-red-500 mr-2" />
              )}
              <p className={message.type === 'success' ? 'text-green-800' : 'text-red-800'}>
                {message.text}
              </p>
            </div>
          </div>
        )}

        {/* Form */}
        <div className="card p-6">
          <form onSubmit={handleSubmit} className="space-y-6">
            {/* Unit Name */}
            <div>
              <label className="label">Nama Unit Kantor</label>
              <input
                type="text"
                value={office.nama_unit}
                onChange={(e) => setOffice({ ...office, nama_unit: e.target.value })}
                className="input"
                placeholder="Contoh: Dinas Kominfo"
                required
              />
            </div>

            {/* Address */}
            <div>
              <label className="label">Alamat Kantor</label>
              <textarea
                value={office.alamat}
                onChange={(e) => setOffice({ ...office, alamat: e.target.value })}
                className="input"
                rows={2}
                placeholder="Alamat lengkap kantor"
              />
            </div>

            {/* Coordinates */}
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div>
                <label className="label">Latitude</label>
                <input
                  type="number"
                  step="any"
                  value={office.latitude}
                  onChange={(e) => setOffice({ ...office, latitude: e.target.value })}
                  className="input"
                  placeholder="Contoh: -6.2088"
                  required
                />
              </div>
              <div>
                <label className="label">Longitude</label>
                <input
                  type="number"
                  step="any"
                  value={office.longitude}
                  onChange={(e) => setOffice({ ...office, longitude: e.target.value })}
                  className="input"
                  placeholder="Contoh: 106.8456"
                  required
                />
              </div>
            </div>

            {/* Get Current Location Button */}
            <div>
              <button
                type="button"
                onClick={getCurrentLocation}
                className="btn-secondary flex items-center"
              >
                <Navigation className="w-4 h-4 mr-2" />
                Ambil Lokasi Saat Ini
              </button>
              <p className="text-sm text-gray-500 mt-2">
                * Pastikan Anda berada di lokasi kantor saat mengambil koordinat
              </p>
            </div>

            {/* Radius */}
            <div>
              <label className="label">Radius Geofencing (meter)</label>
              <div className="flex items-center space-x-4">
                <input
                  type="range"
                  min="50"
                  max="500"
                  step="10"
                  value={office.radius_meter}
                  onChange={(e) => setOffice({ ...office, radius_meter: parseInt(e.target.value) })}
                  className="flex-1"
                />
                <span className="text-lg font-semibold text-primary-600 w-20 text-right">
                  {office.radius_meter}m
                </span>
              </div>
              <p className="text-sm text-gray-500 mt-2">
                Jarak maksimal dari kantor untuk bisa absen. Default: 100 meter.
              </p>
            </div>

            {/* Info */}
            <div className="bg-blue-50 border border-blue-200 rounded-lg p-4">
              <h4 className="font-medium text-blue-900 mb-2">Informasi Penting</h4>
              <ul className="text-sm text-blue-800 space-y-1 list-disc list-inside">
                <li>Peserta PKL harus berada dalam radius ini untuk bisa check-in/out</li>
                <li>Gunakan tombol "Ambil Lokasi Saat Ini" jika Anda berada di kantor</li>
                <li>Radius minimal 50m, maksimal 500m</li>
                <li>Koordinat default: Jakarta (-6.2088, 106.8456)</li>
              </ul>
            </div>

            {/* Submit */}
            <div className="flex items-center justify-end space-x-3 pt-4 border-t">
              <button
                type="submit"
                disabled={saving}
                className="btn-primary"
              >
                {saving ? (
                  <div className="flex items-center space-x-2">
                    <div className="animate-spin rounded-full h-4 w-4 border-b-2 border-white"></div>
                    <span>Menyimpan...</span>
                  </div>
                ) : (
                  <>
                    <Save className="w-4 h-4 mr-2" />
                    Simpan Pengaturan
                  </>
                )}
              </button>
            </div>
          </form>
        </div>
      </div>
    </div>
  );
}

export default Settings;
