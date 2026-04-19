import { BrowserRouter, Routes, Route, Outlet, Navigate } from 'react-router-dom';
import { useEffect, useState } from 'react';

// Pages - PKL
import Login from './pages/Login';
import Dashboard from './pages/Dashboard';
import Absen from './pages/Absen';
import Jurnal from './pages/Jurnal';
import Izin from './pages/Izin';
import History from './pages/History';
import Kalender from './pages/admin/Kalender';

// Pages - Admin
import AdminLogin from './pages/admin/AdminLogin';
import AdminDashboard from './pages/admin/AdminDashboard';
import PesertaList from './pages/admin/PesertaList';
import Laporan from './pages/admin/Laporan';
import AdminIzin from './pages/admin/AdminIzin';
import Settings from './pages/admin/Settings';
import AdminPhotoView from './pages/admin/AdminPhotoView';
import AdminProfile from './pages/admin/AdminProfile';
import Penilaian from './pages/admin/Penilaian';

// Components
import Navbar from './components/Navbar';
import AdminNavbar from './components/AdminNavbar';
import BottomNav from './components/BottomNav';

// Get user from localStorage helper
function getStoredUser() {
  const userStr = localStorage.getItem('user');
  if (userStr) {
    try {
      return JSON.parse(userStr);
    } catch (e) {
      return null;
    }
  }
  return null;
}

// Simple layout without auto-redirect - let pages handle auth
function PKLLayout() {
  const [user, setUser] = useState(() => getStoredUser());
  
  const handleLogout = () => {
    localStorage.removeItem('token');
    localStorage.removeItem('user');
    setUser(null);
    window.location.href = '/login';
  };
  
  return (
    <>
      <Navbar user={user} onLogout={handleLogout} />
      <div className="md:pb-0 pb-16">
        <Outlet />
      </div>
      <BottomNav />
    </>
  );
}

function AdminLayout() {
  const [user, setUser] = useState(() => getStoredUser());
  
  const handleLogout = () => {
    localStorage.removeItem('token');
    localStorage.removeItem('user');
    setUser(null);
    window.location.href = '/admin/login';
  };
  
  return (
    <>
      <AdminNavbar user={user} onLogout={handleLogout} />
      <Outlet />
    </>
  );
}

// Simple auth guard for login pages - no auto redirect to avoid loops
function PublicRoute({ children, user }) {
  // Just render children, let parent handle redirects
  return children;
}

function App() {
  const handleLogin = (data) => {
    localStorage.setItem('token', data.token);
    localStorage.setItem('user', JSON.stringify(data.user));
    // No redirect - Login component will handle navigation
  };

  // No auto-redirect here - let pages handle their own auth

  return (
    <BrowserRouter>
      <Routes>
        {/* Public Routes - PKL */}
        <Route 
          path="/login" 
          element={<Login onLogin={handleLogin} />} 
        />
        
        {/* Admin login - redirect to main login */}
        <Route 
          path="/admin/login" 
          element={<Navigate to="/login" replace />} 
        />
        <Route 
          path="/admin" 
          element={<Navigate to="/admin/dashboard" replace />} 
        />

        {/* PKL Protected Routes */}
        <Route element={<PKLLayout />}>
          <Route path="/dashboard" element={<Dashboard user={getStoredUser()} />} />
          <Route path="/absen" element={<Absen />} />
          <Route path="/jurnal" element={<Jurnal />} />
          <Route path="/izin" element={<Izin />} />
          <Route path="/history" element={<History />} />
          <Route path="/kalender" element={<Kalender readOnly={true} />} />
        </Route>

        {/* Redirect root to login */}
        <Route path="/" element={<Navigate to="/login" replace />} />

        {/* Admin Protected Routes */}
        <Route element={<AdminLayout />}>
          <Route path="/admin/dashboard" element={<AdminDashboard />} />
          <Route path="/admin/peserta" element={<PesertaList />} />
          <Route path="/admin/laporan" element={<Laporan />} />
          <Route path="/admin/izin" element={<AdminIzin />} />
          <Route path="/admin/settings" element={<Settings />} />
          <Route path="/admin/photos" element={<AdminPhotoView />} />
          <Route path="/admin/profile" element={<AdminProfile />} />
          <Route path="/admin/kalender" element={<Kalender />} />
          <Route path="/admin/penilaian" element={<Penilaian />} />
        </Route>

        {/* Redirect unknown routes */}
        <Route path="*" element={<div style={{display: 'none'}} />} />
      </Routes>
    </BrowserRouter>
  );
}

export default App;
