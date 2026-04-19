import { NavLink, useLocation } from 'react-router-dom';
import { 
  Home, 
  MapPin, 
  BookOpen, 
  FileText, 
  History, 
  LogOut,
  Menu,
  X,
  Calendar
} from 'lucide-react';
import { useState } from 'react';
import { LogoKominfoSmall } from './LogoKominfo';

function Navbar({ user, onLogout }) {
  const [isOpen, setIsOpen] = useState(false);
  const location = useLocation();

  const navItems = [
    { path: '/dashboard', label: 'Dashboard', icon: Home },
    { path: '/absen', label: 'Absen', icon: MapPin },
    { path: '/jurnal', label: 'Jurnal', icon: BookOpen },
    { path: '/izin', label: 'Izin', icon: FileText },
    { path: '/kalender', label: 'Kalender', icon: Calendar },
    { path: '/history', label: 'Riwayat', icon: History },
  ];

  return (
    <nav className="bg-primary-600 text-white shadow-lg sticky top-0 z-50">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="flex items-center justify-between h-16">
          {/* Logo Kominfo */}
          <div className="flex items-center space-x-3">
            <LogoKominfoSmall className="w-10 h-10" />
            <div>
              <h1 className="font-bold text-lg leading-tight">Absensi Prakerin</h1>
              <p className="text-xs text-blue-200">Kominfo Batubara</p>
            </div>
          </div>

          {/* Desktop Navigation */}
          <div className="hidden md:flex items-center space-x-1">
            {navItems.map((item) => {
              const Icon = item.icon;
              const isActive = location.pathname === item.path;
              return (
                <NavLink
                  key={item.path}
                  to={item.path}
                  className={`flex items-center space-x-2 px-3 py-2 rounded-lg transition-colors ${
                    isActive 
                      ? 'bg-primary-700 text-white' 
                      : 'text-primary-100 hover:bg-primary-500 hover:text-white'
                  }`}
                >
                  <Icon className="w-4 h-4" />
                  <span className="text-sm font-medium">{item.label}</span>
                </NavLink>
              );
            })}
          </div>

          {/* User & Logout */}
          <div className="hidden md:flex items-center space-x-4">
            <div className="text-right">
              <p className="text-sm font-medium">{user?.nama}</p>
              <p className="text-xs text-primary-200">Peserta PKL</p>
            </div>
            <button
              onClick={onLogout}
              className="p-2 rounded-lg hover:bg-primary-500 transition-colors"
              title="Logout"
            >
              <LogOut className="w-5 h-5" />
            </button>
          </div>

          {/* Mobile menu button */}
          <button
            onClick={() => setIsOpen(!isOpen)}
            className="md:hidden p-2 rounded-lg hover:bg-primary-500 transition-colors"
          >
            {isOpen ? <X className="w-6 h-6" /> : <Menu className="w-6 h-6" />}
          </button>
        </div>
      </div>

      {/* Mobile Navigation */}
      {isOpen && (
        <div className="md:hidden border-t border-primary-500">
          <div className="px-2 py-3 space-y-1">
            {navItems.map((item) => {
              const Icon = item.icon;
              const isActive = location.pathname === item.path;
              return (
                <NavLink
                  key={item.path}
                  to={item.path}
                  onClick={() => setIsOpen(false)}
                  className={`flex items-center space-x-3 px-3 py-2 rounded-lg transition-colors ${
                    isActive 
                      ? 'bg-primary-700 text-white' 
                      : 'text-primary-100 hover:bg-primary-500 hover:text-white'
                  }`}
                >
                  <Icon className="w-5 h-5" />
                  <span className="font-medium">{item.label}</span>
                </NavLink>
              );
            })}
            <div className="border-t border-primary-500 pt-2 mt-2">
              <div className="px-3 py-2">
                <p className="font-medium">{user?.nama}</p>
                <p className="text-sm text-primary-200">Peserta PKL</p>
              </div>
              <button
                onClick={() => {
                  setIsOpen(false);
                  onLogout();
                }}
                className="flex items-center space-x-3 w-full px-3 py-2 rounded-lg hover:bg-primary-500 transition-colors"
              >
                <LogOut className="w-5 h-5" />
                <span className="font-medium">Logout</span>
              </button>
            </div>
          </div>
        </div>
      )}
    </nav>
  );
}

export default Navbar;
