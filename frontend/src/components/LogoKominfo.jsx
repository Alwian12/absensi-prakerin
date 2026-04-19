// Logo Diskominfo Batu Bara Component - Using PNG with SVG fallback
import React from 'react';

// Fallback SVG Logo
const FallbackLogo = ({ className }) => (
  <svg viewBox="0 0 200 200" className={className} fill="none">
    <circle cx="100" cy="100" r="95" fill="#1e1b4b" />
    <path d="M100 15c46.9 0 85 38.1 85 85s-38.1 85-85 85-85-38.1-85-85" fill="none" stroke="#4c1d95" strokeWidth="25" />
    <path d="M100 35c35.3 0 64 28.7 64 64s-28.7 64-64 64-64-28.7-64-64" fill="none" stroke="#0369a1" strokeWidth="30" />
    <path d="M100 60c22.1 0 40 17.9 40 40s-17.9 40-40 40-40-17.9-40-40" fill="none" stroke="#0ea5e9" strokeWidth="28" />
    <circle cx="100" cy="100" r="18" fill="#4c1d95" />
    <circle cx="100" cy="100" r="8" fill="#0ea5e9" />
  </svg>
);

// Small logo for navbar
export function LogoKominfoSmall({ className = "w-10 h-10" }) {
  return (
    <div className={`${className}`}>
      <div className="rounded-lg overflow-hidden shadow-lg bg-white">
        <img 
          src="/images/logo-kominfo.png" 
          alt="Kominfo Batubara"
          className="w-full h-full object-cover"
          onError={(e) => {
            e.target.style.display = 'none';
            e.target.nextSibling.style.display = 'block';
          }}
        />
        <div className="w-full h-full hidden">
          <FallbackLogo className="w-full h-full" />
        </div>
      </div>
    </div>
  );
}

// Medium logo with text
export function LogoKominfo({ className = "w-16 h-16", textClass = "text-base" }) {
  return (
    <div className={`flex items-center gap-3 ${className}`}>
      <div className="w-10 h-10 rounded-xl overflow-hidden shadow-lg bg-white">
        <img 
          src="/images/logo-kominfo.png" 
          alt="Kominfo Batubara"
          className="w-full h-full object-cover"
          onError={(e) => {
            e.target.style.display = 'none';
            e.target.nextSibling.style.display = 'block';
          }}
        />
        <div className="w-full h-full hidden">
          <FallbackLogo className="w-full h-full" />
        </div>
      </div>
      <div className={`${textClass} leading-tight`}>
        <p className="font-bold text-gray-900 tracking-tight">
          DISKOMINFO
        </p>
        <p className="text-blue-600 font-semibold text-sm tracking-wide">
          BATU BARA
        </p>
      </div>
    </div>
  );
}

// Large logo for login page
export function LogoKominfoLarge({ className = "" }) {
  return (
    <div className={`flex flex-col items-center ${className}`}>
      {/* Logo with glow effect */}
      <div className="relative">
        <div className="absolute inset-0 bg-gradient-to-r from-purple-600 to-blue-500 rounded-3xl blur-3xl opacity-30 transform scale-125"></div>
        <div className="relative rounded-3xl overflow-hidden shadow-2xl bg-white p-2">
          <img 
            src="/images/logo-kominfo.png" 
            alt="Diskominfo Batubara"
            className="w-28 h-28 object-contain"
            onError={(e) => {
              e.target.style.display = 'none';
              e.target.nextSibling.style.display = 'block';
            }}
          />
          <div className="w-28 h-28 hidden">
            <FallbackLogo className="w-full h-full" />
          </div>
        </div>
      </div>
      
      {/* Brand text */}
      <div className="mt-6 text-center">
        <h1 className="text-3xl font-bold text-gray-900 tracking-tight">
          DISKOMINFO
        </h1>
        <p className="text-xl text-blue-600 font-bold tracking-widest mt-1">
          BATU BARA
        </p>
        <div className="mt-3 w-24 h-1 bg-gradient-to-r from-purple-600 to-blue-500 rounded-full mx-auto"></div>
        <p className="mt-3 text-sm text-gray-500 font-medium">
          Dinas Komunikasi dan Informatika
        </p>
        <p className="text-xs text-gray-400">
          Kabupaten Batu Bara
        </p>
      </div>
    </div>
  );
}

export default LogoKominfo;
