import { NavLink, useLocation } from 'react-router-dom';
import { Home, MapPin, BookOpen, FileText, History, Calendar } from 'lucide-react';

function BottomNav() {
  const location = useLocation();
  
  const navItems = [
    { path: '/dashboard', label: 'Home', icon: Home },
    { path: '/absen', label: 'Absen', icon: MapPin },
    { path: '/jurnal', label: 'Jurnal', icon: BookOpen },
    { path: '/kalender', label: 'Kalender', icon: Calendar },
    { path: '/izin', label: 'Izin', icon: FileText },
    { path: '/history', label: 'Riwayat', icon: History },
  ];

  return (
    <nav className="md:hidden fixed bottom-4 left-4 right-4 z-50">
      <div className="bg-white/90 backdrop-blur-xl border border-gray-200/50 shadow-2xl rounded-2xl overflow-hidden">
        <div className="flex justify-around items-center h-16 px-2">
          {navItems.map((item) => {
            const Icon = item.icon;
            const isActive = location.pathname === item.path;
            return (
              <NavLink
                key={item.path}
                to={item.path}
                className={`relative flex flex-col items-center justify-center flex-1 h-full rounded-xl transition-all duration-300 ${
                  isActive
                    ? 'text-blue-600'
                    : 'text-gray-400 hover:text-gray-600'
                }`}
              >
                {/* Active indicator */}
                {isActive && (
                  <div className="absolute -top-1 w-12 h-1 bg-blue-500 rounded-full" />
                )}
                <div className={`p-2 rounded-xl transition-all duration-300 ${
                  isActive 
                    ? 'bg-blue-50 scale-110' 
                    : 'hover:bg-gray-50'
                }`}>
                  <Icon className="w-5 h-5" />
                </div>
                <span className={`text-[10px] font-medium mt-0.5 transition-all ${
                  isActive ? 'opacity-100' : 'opacity-70'
                }`}>
                  {item.label}
                </span>
              </NavLink>
            );
          })}
        </div>
      </div>
    </nav>
  );
}

export default BottomNav;
