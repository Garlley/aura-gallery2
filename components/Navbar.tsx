
import React from 'react';
import { User } from '../types';

interface NavbarProps {
  user: User | null;
  onUploadClick: () => void;
  onLoginClick: () => void;
  onLogout: () => void;
}

const Navbar: React.FC<NavbarProps> = ({ user, onUploadClick, onLoginClick, onLogout }) => {
  return (
    <nav className="sticky top-0 z-40 w-full bg-zinc-950/80 backdrop-blur-md border-b border-zinc-800 px-6 py-4">
      <div className="max-w-7xl mx-auto flex items-center justify-between">
        <div className="flex items-center gap-2">
          <div className="w-8 h-8 bg-gradient-to-tr from-indigo-500 via-purple-500 to-pink-500 rounded-lg flex items-center justify-center shadow-lg shadow-indigo-500/20">
            <span className="text-white font-bold text-lg">A</span>
          </div>
          <h1 className="text-xl font-bold font-outfit tracking-tight text-white hidden sm:block">AuraGallery</h1>
        </div>

        <div className="flex-1 max-w-md mx-8 relative hidden md:block">
          <input 
            type="text" 
            placeholder="Buscar arte o energías..."
            className="w-full bg-zinc-900 border border-zinc-800 rounded-full px-5 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500/50 transition-all text-zinc-300"
          />
        </div>

        <div className="flex items-center gap-4">
          {user ? (
            <>
              <button 
                onClick={onUploadClick}
                className="flex items-center gap-2 px-5 py-2 bg-indigo-600 hover:bg-indigo-500 text-white rounded-full text-sm font-bold transition-all shadow-lg shadow-indigo-500/20"
              >
                <svg xmlns="http://www.w3.org/2000/svg" className="h-4 w-4" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 4v16m8-8H4" />
                </svg>
                Subir Obra
              </button>
              <button 
                onClick={onLogout}
                className="text-zinc-500 hover:text-white transition-colors text-xs font-bold uppercase tracking-wider"
              >
                Salir
              </button>
            </>
          ) : (
            <button 
              onClick={onLoginClick}
              className="px-5 py-2 border border-zinc-700 hover:border-zinc-500 text-zinc-300 hover:text-white rounded-full text-xs font-bold transition-all"
            >
              Acceso Admin
            </button>
          )}
          
          <button className="text-zinc-400 hover:text-white transition-colors ml-2">
            <svg xmlns="http://www.w3.org/2000/svg" className="h-6 w-6" fill="none" viewBox="0 0 24 24" stroke="currentColor">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 17h5l-1.405-1.405A2.032 2.032 0 0118 14.158V11a6.002 6.002 0 00-4-5.659V5a2 2 0 10-4 0v.341C7.67 6.165 6 8.388 6 11v3.159c0 .538-.214 1.055-.595 1.436L4 17h5m6 0v1a3 3 0 11-6 0v-1m6 0H9" />
            </svg>
          </button>
          
          <div className="w-9 h-9 rounded-full bg-zinc-800 border border-zinc-700 flex items-center justify-center overflow-hidden">
            <img src={`https://api.dicebear.com/7.x/avataaars/svg?seed=${user?.email || 'guest'}`} alt="User Profile" />
          </div>
        </div>
      </div>
    </nav>
  );
};

export default Navbar;
