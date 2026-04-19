import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { Eye, EyeOff, Lock, User, Shield, GraduationCap } from 'lucide-react';
import api from '../utils/api';
import { LogoKominfoLarge } from '../components/LogoKominfo';

function Login({ onLogin }) {
  const [nama, setNama] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [loginType, setLoginType] = useState('user'); // 'user' or 'admin'
  const navigate = useNavigate();

  const handleSubmit = async (e) => {
    e.preventDefault();
    setLoading(true);
    setError('');

    try {
      let response;
      
      if (loginType === 'admin') {
        // Try admin login first
        try {
          response = await api.post('/auth/admin/login', { username: nama, password });
          console.log('Admin login response:', response.data);
          
          localStorage.setItem('token', response.data.token);
          localStorage.setItem('user', JSON.stringify(response.data.admin));
          localStorage.setItem('role', 'admin');
          
          onLogin({ ...response.data, role: 'admin' });
          navigate('/admin');
          return;
        } catch (adminErr) {
          // If admin login fails, show error
          throw adminErr;
        }
      } else {
        // User (PKL) login
        response = await api.post('/auth/login', { nama, password });
        console.log('PKL login response:', response.data);
        
        localStorage.setItem('token', response.data.token);
        localStorage.setItem('user', JSON.stringify(response.data.user));
        localStorage.setItem('role', 'user');
        
        onLogin({ ...response.data, role: 'user' });
        navigate('/dashboard');
      }
    } catch (err) {
      console.error('Login error:', err);
      setError(err.response?.data?.message || 'Login gagal. Periksa kembali username/password Anda.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen bg-gradient-to-br from-blue-50 via-white to-cyan-50 flex items-center justify-center p-4">
      <div className="w-full max-w-md">
        {/* Logo Kominfo */}
        <div className="mb-8">
          <LogoKominfoLarge />
        </div>

        {/* Login Card */}
        <div className="card p-8">
          <div className="text-center mb-8">
            <h1 className="text-4xl font-extrabold bg-gradient-to-r from-blue-600 via-blue-700 to-indigo-800 bg-clip-text text-transparent tracking-tight">
              Absensi Prakerin
            </h1>
            <p className="text-lg text-slate-600 mt-2 font-medium tracking-wide">
              Login Sistem Absensi
            </p>
            <div className="w-20 h-1 bg-gradient-to-r from-blue-500 to-indigo-600 rounded-full mx-auto mt-4"></div>
          </div>

          {error && (
            <div className="mb-4 p-3 bg-red-50 border border-red-200 rounded-lg">
              <p className="text-sm text-red-600">{error}</p>
            </div>
          )}

          {/* Role Selector Tabs */}
          <div className="flex bg-gray-100 rounded-xl p-1 mb-6">
            <button
              type="button"
              onClick={() => setLoginType('user')}
              className={`flex-1 flex items-center justify-center gap-2 py-3 px-4 rounded-lg transition-all ${
                loginType === 'user'
                  ? 'bg-white text-blue-600 shadow-md font-semibold'
                  : 'text-gray-500 hover:text-gray-700'
              }`}
            >
              <GraduationCap className="w-5 h-5" />
              <span>Peserta Prakerin</span>
            </button>
            <button
              type="button"
              onClick={() => setLoginType('admin')}
              className={`flex-1 flex items-center justify-center gap-2 py-3 px-4 rounded-lg transition-all ${
                loginType === 'admin'
                  ? 'bg-white text-purple-600 shadow-md font-semibold'
                  : 'text-gray-500 hover:text-gray-700'
              }`}
            >
              <Shield className="w-5 h-5" />
              <span>Administrator</span>
            </button>
          </div>

          <form onSubmit={handleSubmit} className="space-y-5">
            <div>
              <label className="label">
                {loginType === 'admin' ? 'Username' : 'Nama Lengkap'}
              </label>
              <div className="relative">
                <User className="absolute left-3 top-1/2 -translate-y-1/2 w-5 h-5 text-gray-400" />
                <input
                  type="text"
                  value={nama}
                  onChange={(e) => setNama(e.target.value)}
                  className="input pl-10"
                  placeholder={loginType === 'admin' ? 'Masukkan username' : 'Masukkan nama lengkap'}
                  required
                />
              </div>
            </div>

            <div>
              <label className="label">Password</label>
              <div className="relative">
                <Lock className="absolute left-3 top-1/2 -translate-y-1/2 w-5 h-5 text-gray-400" />
                <input
                  type={showPassword ? 'text' : 'password'}
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  className="input pl-10 pr-10"
                  placeholder="Masukkan password"
                  required
                />
                <button
                  type="button"
                  onClick={() => setShowPassword(!showPassword)}
                  className="absolute right-3 top-1/2 -translate-y-1/2 text-gray-400 hover:text-gray-600"
                >
                  {showPassword ? <EyeOff className="w-5 h-5" /> : <Eye className="w-5 h-5" />}
                </button>
              </div>
            </div>

            <button
              type="submit"
              disabled={loading}
              className={`btn-primary w-full py-3 ${
                loginType === 'admin' ? 'bg-purple-600 hover:bg-purple-700' : ''
              }`}
            >
              {loading ? (
                <div className="flex items-center justify-center space-x-2">
                  <div className="animate-spin rounded-full h-5 w-5 border-b-2 border-white"></div>
                  <span>Memproses...</span>
                </div>
              ) : (
                loginType === 'admin' ? 'Login Admin' : 'Login'
              )}
            </button>
          </form>

          <div className="mt-6 text-center">
            <p className="text-xs text-center text-gray-500 mt-4">Absensi Prakerin Kominfo Kabupaten Batu Bara
            </p>
          </div>
        </div>
      </div>
    </div>
  );
}

export default Login;
