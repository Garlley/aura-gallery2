
import React, { useState, useEffect } from 'react';
import { Drawing, User } from './types';
import { fetchDrawings, getCurrentSession, signOut } from './services/supabaseService';
import Navbar from './components/Navbar';
import AuraModal from './components/AuraModal';
import UploadModal from './components/UploadModal';
import AuthModal from './components/AuthModal';
import ArtCard from './components/ArtCard';
import SkeletonCard from './components/SkeletonCard';

const App: React.FC = () => {
  const [drawings, setDrawings] = useState<Drawing[]>([]);
  const [selectedDrawing, setSelectedDrawing] = useState<Drawing | null>(null);
  const [isUploadOpen, setIsUploadOpen] = useState(false);
  const [isAuthOpen, setIsAuthOpen] = useState(false);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [user, setUser] = useState<User | null>(null);

  const loadData = async () => {
    setLoading(true);
    setError(null);
    try {
      const data = await fetchDrawings();
      setDrawings(data);
    } catch (err: any) {
      console.error("Error al cargar datos:", err);
      setError("No se pudieron cargar las obras. Por favor, intenta de nuevo.");
    } finally {
      setLoading(false);
    }
  };

  const handleRefreshGallery = async () => {
    await loadData();
    if (selectedDrawing) setSelectedDrawing(null);
  };

  useEffect(() => {
    const session = getCurrentSession();
    if (session.user) {
      setUser(session.user);
    }
    loadData();
  }, []);

  const handleLogout = () => {
    signOut();
    setUser(null);
    setIsUploadOpen(false);
  };

  return (
    <div className="min-h-screen flex flex-col bg-[#09090b]">
      <Navbar 
        user={user}
        onUploadClick={() => setIsUploadOpen(true)} 
        onLoginClick={() => setIsAuthOpen(true)}
        onLogout={handleLogout}
      />

      <main className="flex-1 w-full max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-6 md:py-10">
        {/* Filtros decorativos - Ocultar en móvil pequeño para limpiar UI */}
        <div className="flex gap-2 md:gap-3 mb-8 overflow-x-auto pb-4 no-scrollbar">
          {['Todos', 'Tendencias', 'Aura Fire', 'Aura Water', 'Aura Air', 'Concept Art'].map((tag, i) => (
            <button 
              key={tag}
              className={`px-4 md:px-6 py-2 rounded-full text-xs md:text-sm font-semibold transition-all whitespace-nowrap ${
                i === 0 
                  ? 'bg-indigo-600 text-white shadow-lg shadow-indigo-500/20' 
                  : 'bg-zinc-900 text-zinc-400 hover:text-white border border-zinc-800'
              }`}
            >
              {tag}
            </button>
          ))}
        </div>

        {error && (
          <div className="bg-red-500/10 border border-red-500/20 text-red-500 p-6 rounded-3xl mb-8 text-center text-sm">
            {error}
            <button onClick={loadData} className="ml-4 underline">Reintentar</button>
          </div>
        )}

        {loading ? (
          <div className="columns-1 sm:columns-2 md:columns-3 lg:columns-4 gap-4 md:gap-6">
            {[1, 2, 3, 4].map((n) => <SkeletonCard key={n} />)}
          </div>
        ) : drawings.length === 0 ? (
          <div className="flex flex-col items-center justify-center py-20 text-center">
            <h2 className="text-xl font-bold text-zinc-400 font-outfit">Galería Desierta</h2>
            <p className="text-zinc-600 mt-1">Sintoniza la primera obra en el repositorio.</p>
          </div>
        ) : (
          <div className="columns-1 sm:columns-2 md:columns-3 lg:columns-4 gap-4 md:gap-6 animate-in fade-in duration-1000">
            {drawings.map((drawing) => (
              <ArtCard 
                key={drawing.id}
                drawing={drawing}
                user={user}
                onClick={setSelectedDrawing}
                onDelete={handleRefreshGallery}
              />
            ))}
          </div>
        )}
      </main>

      <AuraModal 
        drawing={selectedDrawing} 
        onClose={() => setSelectedDrawing(null)} 
      />
      
      <UploadModal 
        isOpen={isUploadOpen} 
        user={user}
        onClose={() => setIsUploadOpen(false)} 
        onSuccess={handleRefreshGallery}
      />

      <AuthModal 
        isOpen={isAuthOpen} 
        onClose={() => setIsAuthOpen(false)} 
        onLoginSuccess={setUser}
      />
    </div>
  );
};

export default App;
