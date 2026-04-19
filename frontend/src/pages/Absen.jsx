import { useState, useEffect, useRef } from 'react';
import { MapContainer, TileLayer, Circle, Marker } from 'react-leaflet';
import { 
  MapPin, 
  Navigation, 
  Clock, 
  CheckCircle, 
  AlertCircle,
  LogOut,
  LogIn,
  Camera,
  RefreshCw,
  X,
  FileText
} from 'lucide-react';
import { Link } from 'react-router-dom';
import api from '../utils/api';
import { format } from 'date-fns';
import { id } from 'date-fns/locale';
import L from 'leaflet';

// Fix Leaflet default icon
import icon from 'leaflet/dist/images/marker-icon.png';
import iconShadow from 'leaflet/dist/images/marker-shadow.png';

let DefaultIcon = L.icon({
  iconUrl: icon,
  shadowUrl: iconShadow,
  iconSize: [25, 41],
  iconAnchor: [12, 41]
});

L.Marker.prototype.options.icon = DefaultIcon;

// Motivational messages for different attendance statuses
const motivationalMessages = {
  checkIn: {
    tepat_waktu: [
      "Pagi yang produktif dimulai dengan kedatangan tepat waktu! ",
      "Selamat pagi! Semangat kerjanya hari ini! ",
      "Tepat waktu adalah kunci kesuksesan! ",
      "Hebat! Terus jaga kedisiplinan ya! ",
      "Selamat beraktivitas, semoga hari ini penuh prestasi! "
    ],
    terlambat: [
      "Terlambat, tapi tetap semangat! Pagi ini masih panjang! ",
      "Ayo bangkit! Jangan biarkan keterlambatan menghentikanmu! ",
      "Fokus pada yang bisa dilakukan hari ini! ",
      "Setiap hari adalah kesempatan baru, semangat! "
    ]
  },
  checkOut: {
    tepat_waktu: [
      "Hari yang produktif! Selamat beristirahat! ",
      "Kerja bagus! Besok kita semangat lagi! ",
      "Selamat sore! Pulang dengan perasaan puas ya! ",
      "Terima kasih untuk kontribusinya hari ini! "
    ],
    pulang_cepat_izin: [
      "Semoga lekas membaik! Jaga kesehatan ya! ",
      "Izin disetujui, pulang dengan tenang! ",
      "Jangan lupa istirahat yang cukup! ",
      "Kesehatan itu penting, semoga cepat sembuh! "
    ],
    pulang_cepat: [
      "Pulang tepat waktu! Jaga keseimbangan ya! ",
      "Selamat sore! Nikmati waktu bersama keluarga! ",
      "Kerja keras bayarannya istirahat yang cukup! "
    ]
  }
};

function getMotivationalMessage(type, status) {
  const messages = motivationalMessages[type]?.[status];
  if (messages && messages.length > 0) {
    return messages[Math.floor(Math.random() * messages.length)];
  }
  return type === 'checkIn' ? 'Selamat bekerja!' : 'Selamat beristirahat!';
}

function Absen() {
  const [officeLocation, setOfficeLocation] = useState(null);
  const [userLocation, setUserLocation] = useState(null);
  const [todayStatus, setTodayStatus] = useState(null);
  const [loading, setLoading] = useState(false);
  const [message, setMessage] = useState({ type: '', text: '' });
  const [currentTime, setCurrentTime] = useState(new Date());
  
  // Check if weekend (0=Sunday, 6=Saturday)
  const dayOfWeek = currentTime.getDay();
  const isWeekend = dayOfWeek === 0 || dayOfWeek === 6;
  const dayName = format(currentTime, 'EEEE', { locale: id });
  
  // Camera states
  const [showCamera, setShowCamera] = useState(false);
  const [capturedPhoto, setCapturedPhoto] = useState(null);
  const [pendingAction, setPendingAction] = useState(null); // 'checkin' or 'checkout'
  const videoRef = useRef(null);
  const canvasRef = useRef(null);
  const streamRef = useRef(null);

  useEffect(() => {
    fetchOfficeLocation();
    fetchTodayStatus();
    const timer = setInterval(() => setCurrentTime(new Date()), 1000);
    return () => clearInterval(timer);
  }, []);

  const fetchOfficeLocation = async () => {
    try {
      const response = await api.get('/absensi/office-location');
      setOfficeLocation(response.data);
    } catch (error) {
      console.error('Fetch office error:', error);
      setMessage({ type: 'error', text: 'Gagal memuat lokasi kantor' });
    }
  };

  const fetchTodayStatus = async () => {
    try {
      const response = await api.get('/absensi/today');
      setTodayStatus(response.data);
    } catch (error) {
      console.error('Fetch status error:', error);
    }
  };

  const getCurrentPosition = () => {
    return new Promise((resolve, reject) => {
      if (!navigator.geolocation) {
        reject(new Error('Geolocation tidak didukung browser ini'));
        return;
      }

      // Check for mock location / fake GPS
      const checkMockLocation = (position) => {
        // Check if coords are mock/simulated (Chrome 132+ and some mobile browsers)
        if (position.coords.mock === true || position.coords.simulated === true) {
          return { isMock: true, reason: 'Lokasi terdeteksi sebagai simulated/mock' };
        }
        
        // Check accuracy - if too perfect (0 or very low), might be fake
        if (position.coords.accuracy === 0 || position.coords.accuracy < 5) {
          return { isMock: true, reason: 'Akurasi lokasi terlalu sempurna (suspect fake GPS)' };
        }
        
        // Check altitude consistency (mock apps often don't set this properly)
        if (position.coords.altitude === null && position.coords.altitudeAccuracy === null) {
          // This could be suspicious but not definitive - real devices can also return null
          // So we'll just log it but not block
          console.warn('Altitude data not available - possible mock location');
        }
        
        return { isMock: false };
      };

      // Check device time against server time
      const checkDeviceTime = async () => {
        try {
          const startTime = Date.now();
          const response = await api.get('/settings');
          const endTime = Date.now();
          const roundTrip = endTime - startTime;
          const serverTime = new Date(response.data.serverTime);
          const deviceTime = new Date();
          const timeDiff = Math.abs(deviceTime - serverTime);
          
          // If time difference > 5 minutes, possible time manipulation
          if (timeDiff > 5 * 60 * 1000) {
            return { isManipulated: true, reason: 'Waktu device tidak sinkron dengan server' };
          }
          
          return { isManipulated: false };
        } catch (error) {
          console.warn('Failed to check server time:', error);
          return { isManipulated: false }; // Allow on error
        }
      };

      navigator.geolocation.getCurrentPosition(
        async (position) => {
          // Check for mock location
          const mockCheck = checkMockLocation(position);
          if (mockCheck.isMock) {
            reject(new Error(`Keamanan: ${mockCheck.reason}. Mohon gunakan lokasi asli Anda.`));
            return;
          }
          
          // Check device time
          const timeCheck = await checkDeviceTime();
          if (timeCheck.isManipulated) {
            reject(new Error(`Keamanan: ${timeCheck.reason}. Mohon atur waktu device dengan benar.`));
            return;
          }
          
          // Check speed (if moving too fast between checks, might be spoofing)
          if (position.coords.speed !== null && position.coords.speed > 100) { // > 360 km/h
            reject(new Error('Keamanan: Kecepatan lokasi tidak wajar. Mohon gunakan lokasi asli Anda.'));
            return;
          }
          
          resolve({
            lat: position.coords.latitude,
            lng: position.coords.longitude,
            accuracy: position.coords.accuracy,
            speed: position.coords.speed,
            heading: position.coords.heading
          });
        },
        (error) => {
          reject(new Error('Gagal mendapatkan lokasi: ' + error.message));
        },
        {
          enableHighAccuracy: true,
          timeout: 10000,
          maximumAge: 0
        }
      );
    });
  };

  const startCamera = async () => {
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ 
        video: { facingMode: 'user' }, // Use front camera
        audio: false 
      });
      streamRef.current = stream;
      if (videoRef.current) {
        videoRef.current.srcObject = stream;
      }
    } catch (error) {
      console.error('Camera error:', error);
      setMessage({ type: 'error', text: 'Gagal mengakses kamera. Pastikan izin kamera diberikan.' });
    }
  };

  const stopCamera = () => {
    if (streamRef.current) {
      streamRef.current.getTracks().forEach(track => track.stop());
      streamRef.current = null;
    }
  };

  const capturePhoto = () => {
    if (!videoRef.current || !canvasRef.current) return;
    
    const video = videoRef.current;
    const canvas = canvasRef.current;
    const context = canvas.getContext('2d');
    
    // Set canvas size to match video
    canvas.width = video.videoWidth;
    canvas.height = video.videoHeight;
    
    // Draw video frame to canvas
    context.drawImage(video, 0, 0, canvas.width, canvas.height);
    
    // Convert to base64 (compressed)
    const photoData = canvas.toDataURL('image/jpeg', 0.7);
    setCapturedPhoto(photoData);
    stopCamera();
  };

  const retakePhoto = () => {
    setCapturedPhoto(null);
    startCamera();
  };

  const openCamera = (action) => {
    setPendingAction(action);
    setShowCamera(true);
    setCapturedPhoto(null);
    startCamera();
  };

  const closeCamera = () => {
    stopCamera();
    setShowCamera(false);
    setCapturedPhoto(null);
    setPendingAction(null);
  };

  const submitCheckIn = async () => {
    if (!capturedPhoto) {
      setMessage({ type: 'error', text: 'Silakan ambil foto terlebih dahulu' });
      return;
    }
    
    setLoading(true);
    setMessage({ type: '', text: '' });

    try {
      const position = await getCurrentPosition();
      setUserLocation(position);

      const response = await api.post('/absensi/checkin', {
        latitude: position.lat,
        longitude: position.lng,
        foto: capturedPhoto
      });

      const motivasi = getMotivationalMessage('checkIn', response.data.status);
      setMessage({ 
        type: 'success', 
        text: `${motivasi} Check-in ${response.data.time} ${response.data.status === 'tepat_waktu' ? '✅' : '⏰'}` 
      });
      closeCamera();
      fetchTodayStatus();
    } catch (error) {
      setMessage({ 
        type: 'error', 
        text: error.response?.data?.message || error.message || 'Gagal check-in' 
      });
    } finally {
      setLoading(false);
    }
  };

  const submitCheckOut = async () => {
    if (!capturedPhoto) {
      setMessage({ type: 'error', text: 'Silakan ambil foto terlebih dahulu' });
      return;
    }
    
    setLoading(true);
    setMessage({ type: '', text: '' });

    try {
      const position = await getCurrentPosition();
      setUserLocation(position);

      const response = await api.post('/absensi/checkout', {
        latitude: position.lat,
        longitude: position.lng,
        foto: capturedPhoto
      });

      const motivasi = getMotivationalMessage('checkOut', response.data.status_check_out || 'tepat_waktu');
      setMessage({ 
        type: 'success', 
        text: `${motivasi} Check-out ${response.data.time} 👋` 
      });
      closeCamera();
      fetchTodayStatus();
    } catch (error) {
      const errorData = error.response?.data;
      if (errorData?.requiresIzin) {
        // Special message for early checkout without izin
        setMessage({ 
          type: 'error', 
          text: errorData.message,
          requiresIzin: true,
          izinLink: '/izin'
        });
      } else {
        setMessage({ 
          type: 'error', 
          text: errorData?.message || error.message || 'Gagal check-out' 
        });
      }
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen bg-gray-50 py-6">
      <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8">
        {/* Header */}
        <div className="mb-6">
          <h1 className="text-2xl font-bold text-gray-900">Absensi GPS</h1>
          <p className="text-gray-600">
            {format(currentTime, 'EEEE, dd MMMM yyyy HH:mm:ss', { locale: id })}
          </p>
        </div>

        {/* Work Schedule Info */}
        <div className={`rounded-lg p-4 mb-6 ${isWeekend ? 'bg-green-50 border border-green-200' : 'bg-blue-50 border border-blue-200'}`}>
          <h4 className={`font-medium mb-2 flex items-center ${isWeekend ? 'text-green-900' : 'text-blue-900'}`}>
            <Clock className="w-4 h-4 mr-2" />
            {isWeekend ? `Hari Libur - ${dayName}` : 'Jadwal Kerja PKL'}
          </h4>
          {isWeekend ? (
            <div className="text-green-800 text-sm">
              <p className="font-medium">Hari ini hari libur! 🎉</p>
              <p className="text-green-600 text-xs">Selamat beristirahat, tidak perlu absen hari ini.</p>
            </div>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4 text-sm">
              <div>
                <p className="text-blue-800">
                  <span className="font-medium">Masuk:</span> 08:00 - 09:00
                </p>
                <p className="text-blue-600 text-xs">
                  Sebelum 08:00 = Belum waktu | 08:00-09:00 = Tepat waktu | Setelah 09:00 = Terlambat
                </p>
              </div>
              <div>
                <p className="text-blue-800">
                  <span className="font-medium">Pulang:</span>{' '}
                  {dayName === 'Jumat' 
                    ? '15:00 (Hari Jumat)' 
                    : '16:30 (Senin-Kamis)'}
                </p>
                <p className="text-blue-600 text-xs">
                  Sebelum jam pulang = Perlu izin | Sesudah jam pulang = Tepat waktu
                </p>
              </div>
            </div>
          )}
        </div>

        {/* Status Message */}
        {message.text && (
          <div className={`mb-6 p-4 rounded-lg ${
            message.type === 'success' ? 'bg-green-50 border border-green-200' : 'bg-red-50 border border-red-200'
          }`}>
            <div className="flex items-start">
              {message.type === 'success' ? (
                <CheckCircle className="w-5 h-5 text-green-500 mr-2 mt-0.5" />
              ) : (
                <AlertCircle className="w-5 h-5 text-red-500 mr-2 mt-0.5" />
              )}
              <div className="flex-1">
                <p className={message.type === 'success' ? 'text-green-800' : 'text-red-800'}>
                  {message.text}
                </p>
                {message.requiresIzin && (
                  <div className="mt-3">
                    <Link
                      to="/izin"
                      className="inline-flex items-center px-4 py-2 bg-primary-600 text-white rounded-lg hover:bg-primary-700 transition text-sm"
                    >
                      <FileText className="w-4 h-4 mr-2" />
                      Ajukan Izin Pulang Cepat
                    </Link>
                  </div>
                )}
              </div>
            </div>
          </div>
        )}

        {/* Today's Status */}
        <div className="grid grid-cols-1 md:grid-cols-2 gap-6 mb-6">
          <div className="card p-6">
            <div className="flex items-center space-x-3 mb-4">
              <div className={`p-3 rounded-lg ${
                todayStatus?.hasCheckedIn ? 'bg-green-100' : 'bg-gray-100'
              }`}>
                <LogIn className={`w-6 h-6 ${
                  todayStatus?.hasCheckedIn ? 'text-green-600' : 'text-gray-400'
                }`} />
              </div>
              <div>
                <p className="text-sm text-gray-500">Check-in</p>
                <p className="text-lg font-semibold">
                  {todayStatus?.hasCheckedIn ? todayStatus.checkInTime : 'Belum'}
                </p>
              </div>
            </div>
            {todayStatus?.statusCheckIn && (
              <span className={`badge ${
                todayStatus.statusCheckIn === 'tepat_waktu' ? 'badge-success' : 'badge-warning'
              }`}>
                {todayStatus.statusCheckIn === 'tepat_waktu' ? 'Tepat Waktu' : 'Terlambat'}
              </span>
            )}
          </div>

          <div className="card p-6">
            <div className="flex items-center space-x-3 mb-4">
              <div className={`p-3 rounded-lg ${
                todayStatus?.hasCheckedOut ? 'bg-blue-100' : 'bg-gray-100'
              }`}>
                <LogOut className={`w-6 h-6 ${
                  todayStatus?.hasCheckedOut ? 'text-blue-600' : 'text-gray-400'
                }`} />
              </div>
              <div>
                <p className="text-sm text-gray-500">Check-out</p>
                <p className="text-lg font-semibold">
                  {todayStatus?.hasCheckedOut ? todayStatus.checkOutTime : 'Belum'}
                </p>
              </div>
            </div>
            {todayStatus?.statusCheckOut && (
              <span className={`badge ${
                todayStatus.statusCheckOut === 'tepat_waktu' 
                  ? 'badge-success' 
                  : todayStatus.statusCheckOut === 'pulang_cepat_izin'
                    ? 'badge-info'
                    : 'badge-warning'
              }`}>
                {todayStatus.statusCheckOut === 'tepat_waktu' 
                  ? 'Tepat Waktu' 
                  : todayStatus.statusCheckOut === 'pulang_cepat_izin'
                    ? 'Pulang Cepat (Izin)'
                    : 'Pulang Cepat'}
              </span>
            )}
          </div>
        </div>

        {/* Map */}
        {officeLocation && (
          <div className="card p-4 mb-6">
            <h3 className="text-lg font-semibold text-gray-900 mb-4 flex items-center">
              <MapPin className="w-5 h-5 mr-2" />
              Lokasi Kantor
            </h3>
            <div className="h-80 rounded-lg overflow-hidden">
              <MapContainer
                center={[officeLocation.latitude, officeLocation.longitude]}
                zoom={16}
                style={{ height: '100%', width: '100%' }}
              >
                <TileLayer
                  url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png"
                  attribution='&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a>'
                />
                <Circle
                  center={[officeLocation.latitude, officeLocation.longitude]}
                  radius={officeLocation.radius}
                  pathOptions={{ color: 'blue', fillColor: 'blue', fillOpacity: 0.1 }}
                />
                <Marker position={[officeLocation.latitude, officeLocation.longitude]} />
                {userLocation && (
                  <Marker 
                    position={[userLocation.lat, userLocation.lng]}
                    icon={L.divIcon({
                      className: 'custom-marker',
                      html: '<div style="background-color: red; width: 15px; height: 15px; border-radius: 50%; border: 3px solid white; box-shadow: 0 2px 4px rgba(0,0,0,0.3);"></div>',
                      iconSize: [15, 15],
                      iconAnchor: [7, 7]
                    })}
                  />
                )}
              </MapContainer>
            </div>
            <div className="mt-4 flex items-center justify-between text-sm">
              <div className="flex items-center space-x-4">
                <div className="flex items-center">
                  <div className="w-4 h-4 rounded-full bg-blue-500 mr-2"></div>
                  <span>Lokasi Kantor</span>
                </div>
                <div className="flex items-center">
                  <div className="w-4 h-4 rounded-full bg-red-500 mr-2"></div>
                  <span>Lokasi Anda</span>
                </div>
              </div>
              <p className="text-gray-500">
                Radius: {officeLocation.radius} meter
              </p>
            </div>
          </div>
        )}

        {/* Action Buttons */}
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <button
            onClick={() => openCamera('checkin')}
            disabled={loading || todayStatus?.hasCheckedIn || isWeekend}
            className={`btn py-4 text-lg ${
              todayStatus?.hasCheckedIn || isWeekend
                ? 'bg-gray-300 cursor-not-allowed' 
                : 'btn-success'
            }`}
          >
            {isWeekend ? (
              <>
                <CheckCircle className="w-5 h-5 mr-2" />
                Hari Libur
              </>
            ) : todayStatus?.hasCheckedIn ? (
              <>
                <CheckCircle className="w-5 h-5 mr-2" />
                Sudah Check-in
              </>
            ) : (
              <>
                <Camera className="w-5 h-5 mr-2" />
                Check-in + Foto
              </>
            )}
          </button>

          <button
            onClick={() => openCamera('checkout')}
            disabled={loading || !todayStatus?.hasCheckedIn || todayStatus?.hasCheckedOut || isWeekend}
            className={`btn py-4 text-lg ${
              !todayStatus?.hasCheckedIn || todayStatus?.hasCheckedOut || isWeekend
                ? 'bg-gray-300 cursor-not-allowed' 
                : 'btn-primary'
            }`}
          >
            {todayStatus?.hasCheckedOut ? (
              <>
                <CheckCircle className="w-5 h-5 mr-2" />
                Sudah Check-out
              </>
            ) : (
              <>
                <Camera className="w-5 h-5 mr-2" />
                Check-out + Foto
              </>
            )}
          </button>
        </div>

        <p className="mt-4 text-sm text-gray-500 text-center">
          <Navigation className="w-4 h-4 inline mr-1" />
          Pastikan GPS aktif dan berada dalam radius kantor ({officeLocation?.radius || 100}m)
        </p>

        {/* Camera Modal */}
        {showCamera && (
          <div className="fixed inset-0 bg-black bg-opacity-90 z-50 flex items-center justify-center p-4">
            <div className="bg-white rounded-xl max-w-lg w-full overflow-hidden">
              {/* Header */}
              <div className="bg-gray-900 text-white px-4 py-3 flex items-center justify-between">
                <h3 className="font-semibold flex items-center">
                  <Camera className="w-5 h-5 mr-2" />
                  {pendingAction === 'checkin' ? 'Foto Check-in' : 'Foto Check-out'}
                </h3>
                <button onClick={closeCamera} className="text-gray-400 hover:text-white">
                  <X className="w-6 h-6" />
                </button>
              </div>

              {/* Camera Preview or Captured Photo */}
              <div className="relative bg-black">
                {!capturedPhoto ? (
                  <>
                    <video
                      ref={videoRef}
                      autoPlay
                      playsInline
                      className="w-full h-80 object-cover"
                    />
                    <div className="absolute bottom-4 left-0 right-0 flex justify-center">
                      <button
                        onClick={capturePhoto}
                        className="bg-white rounded-full p-4 shadow-lg hover:bg-gray-100 transition"
                      >
                        <div className="w-12 h-12 rounded-full border-4 border-primary-600"></div>
                      </button>
                    </div>
                  </>
                ) : (
                  <>
                    <img
                      src={capturedPhoto}
                      alt="Captured"
                      className="w-full h-80 object-cover"
                    />
                    <div className="absolute bottom-4 left-0 right-0 flex justify-center space-x-4">
                      <button
                        onClick={retakePhoto}
                        className="bg-gray-600 text-white px-4 py-2 rounded-lg flex items-center"
                      >
                        <RefreshCw className="w-4 h-4 mr-2" />
                        Ulangi
                      </button>
                    </div>
                  </>
                )}
              </div>

              {/* Hidden Canvas */}
              <canvas ref={canvasRef} className="hidden" />

              {/* Actions */}
              <div className="p-4 bg-gray-50 border-t">
                {capturedPhoto ? (
                  <div className="flex space-x-3">
                    <button
                      onClick={closeCamera}
                      className="flex-1 btn-secondary"
                      disabled={loading}
                    >
                      Batal
                    </button>
                    <button
                      onClick={pendingAction === 'checkin' ? submitCheckIn : submitCheckOut}
                      className="flex-1 btn-success"
                      disabled={loading}
                    >
                      {loading ? (
                        <div className="flex items-center justify-center space-x-2">
                          <div className="animate-spin rounded-full h-4 w-4 border-b-2 border-white"></div>
                          <span>Memproses...</span>
                        </div>
                      ) : (
                        <>
                          <CheckCircle className="w-4 h-4 mr-2 inline" />
                          {pendingAction === 'checkin' ? 'Konfirmasi Check-in' : 'Konfirmasi Check-out'}
                        </>
                      )}
                    </button>
                  </div>
                ) : (
                  <p className="text-center text-sm text-gray-500">
                    Ambil foto wajah Anda untuk bukti absensi
                  </p>
                )}
              </div>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}

export default Absen;
