
import React, { useState, useEffect } from 'react';
import { Drawing, User } from '../types';
import { getLikesCount, checkIfLiked, toggleLike } from '../services/supabaseService';

interface ArtCardProps {
  drawing: Drawing;
  user: User | null;
  onClick: (drawing: Drawing) => void;
  onDelete: (id: number) => void;
}

const auraStyles: Record<string, string> = {
  fire: 'shadow-[0_0_15px_-3px_rgba(239,68,68,0.3)] hover:shadow-[0_0_25px_-3px_rgba(239,68,68,0.5)] border-red-500/20 hover:border-red-500/40',
  water: 'shadow-[0_0_15px_-3px_rgba(59,130,246,0.3)] hover:shadow-[0_0_25px_-3px_rgba(59,130,246,0.5)] border-blue-500/20 hover:border-blue-500/40',
  air: 'shadow-[0_0_15px_-3px_rgba(244,244,245,0.2)] hover:shadow-[0_0_25px_-3px_rgba(244,244,245,0.4)] border-zinc-100/10 hover:border-zinc-100/30',
  void: 'shadow-[0_0_15px_-3px_rgba(168,85,247,0.3)] hover:shadow-[0_0_25px_-3px_rgba(168,85,247,0.5)] border-purple-500/20 hover:border-purple-500/40',
};

const ArtCard: React.FC<ArtCardProps> = ({ drawing, user, onClick, onDelete }) => {
  const [hasError, setHasError] = useState(false);
  const [isLoaded, setIsLoaded] = useState(false);
  const [isDeleting, setIsDeleting] = useState(false);
  const [isConfirming, setIsConfirming] = useState(false);
  
  const [likesCount, setLikesCount] = useState(0);
  const [isLiked, setIsLiked] = useState(false);
  const [isLiking, setIsLiking] = useState(false);

  const SUPABASE_URL = 'https://pltcefoayykeglmbavzo.supabase.co';
  const SUPABASE_KEY = 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6InBsdGNlZm9heXlrZWdsbWJhdnpvIiwicm9sZSI6ImFub24iLCJpYXQiOjE3Njg0MzAzMjAsImV4cCI6MjA4NDAwNjMyMH0.KPt59pbrx2BH1174LAO66J0ncZwi_1exWsgYGXR1mAY';

  const imageUrl = hasError 
    ? `${SUPABASE_URL}/storage/v1/object/public/imagenes_dibujos/telemarking.png` 
    : drawing.url_imagen;

  const isOwner = user && drawing.user_id === user.id;
  const currentAuraStyle = auraStyles[drawing.aura || 'void'];

  useEffect(() => {
    if (drawing.id) {
      getLikesCount(drawing.id).then(setLikesCount);
      if (user) {
        checkIfLiked(drawing.id, user.id).then(setIsLiked);
      }
    }
  }, [drawing.id, user]);

  useEffect(() => {
    let timer: number;
    if (isConfirming) {
      timer = window.setTimeout(() => setIsConfirming(false), 3000);
    }
    return () => clearTimeout(timer);
  }, [isConfirming]);

  const handleLike = async (e: React.MouseEvent) => {
    e.stopPropagation();
    if (!user) { alert("Inicia sesión para dar like"); return; }
    if (isLiking || !drawing.id) return;

    const previousIsLiked = isLiked;
    const previousCount = likesCount;
    
    setIsLiked(!previousIsLiked);
    setLikesCount(prev => previousIsLiked ? prev - 1 : prev + 1);
    setIsLiking(true);

    try {
      await toggleLike(drawing.id, user.id, previousIsLiked);
    } catch (error) {
      setIsLiked(previousIsLiked);
      setLikesCount(previousCount);
    } finally {
      setIsLiking(false);
    }
  };

  const handleDelete = async (e: React.MouseEvent) => {
    e.stopPropagation();
    if (!isConfirming) { setIsConfirming(true); return; }
    if (!drawing.id) return;

    setIsDeleting(true);
    try {
      const token = localStorage.getItem('aura_token');
      const response = await fetch(`${SUPABASE_URL}/rest/v1/dibujos?id=eq.${drawing.id}`, {
        method: 'DELETE',
        headers: {
          'apikey': SUPABASE_KEY,
          'Authorization': `Bearer ${token || SUPABASE_KEY}`,
          'Content-Type': 'application/json'
        }
      });
      if (!response.ok) throw new Error('Error al borrar');
      onDelete(drawing.id);
    } catch (error: any) {
      alert(`Error: ${error.message}`);
      setIsDeleting(false);
      setIsConfirming(false);
    }
  };

  return (
    <div 
      className={`group relative bg-zinc-900 rounded-3xl overflow-hidden cursor-pointer transition-all duration-500 break-inside-avoid border mb-6 ${currentAuraStyle} ${
        isDeleting ? 'opacity-30 scale-95' : 'opacity-100'
      }`}
      onClick={() => onClick(drawing)}
    >
      {/* Botón de eliminar */}
      {isOwner && (
        <button 
          onClick={handleDelete}
          className={`absolute top-4 left-4 z-50 p-2.5 rounded-full backdrop-blur-md transition-all duration-300 border ${
            isConfirming ? 'bg-amber-500 text-white' : 'bg-red-600/90 text-white opacity-0 group-hover:opacity-100 border-red-400/20'
          }`}
        >
          {isConfirming ? '?' : <svg xmlns="http://www.w3.org/2000/svg" className="h-4 w-4" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 7l-.867 12.142A2 2 0 0116.138 21H7.862a2 2 0 01-1.995-1.858L5 7m5 4v6m4-6v6m1-10V4a1 1 0 00-1-1h-4a1 1 0 00-1 1v3M4 7h16" /></svg>}
        </button>
      )}

      {/* Botón de Like */}
      <button 
        onClick={handleLike}
        className={`absolute top-4 right-4 z-50 flex items-center gap-1.5 px-3 py-1.5 rounded-full backdrop-blur-md border transition-all duration-300 ${
          isLiked ? 'bg-pink-600/90 border-pink-400/30 text-white' : 'bg-black/40 border-white/10 text-white opacity-0 group-hover:opacity-100'
        }`}
      >
        <svg xmlns="http://www.w3.org/2000/svg" className={`h-4 w-4 ${isLiked ? 'fill-current' : 'fill-none'}`} viewBox="0 0 24 24" stroke="currentColor">
          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4.318 6.318a4.5 4.5 0 000 6.364L12 20.364l7.682-7.682a4.5 4.5 0 00-6.364-6.364L12 7.636l-1.318-1.318a4.5 4.5 0 00-6.364 0z" />
        </svg>
        <span className="text-[11px] font-bold">{likesCount}</span>
      </button>

      {!isLoaded && <div className="w-full aspect-square bg-zinc-800 animate-pulse"></div>}

      <img 
        src={imageUrl} 
        alt={drawing.titulo}
        onLoad={() => setIsLoaded(true)}
        onError={() => setHasError(true)}
        className={`w-full h-auto object-cover transition-all duration-700 group-hover:scale-105 ${isLoaded ? 'opacity-100' : 'opacity-0'}`}
        loading="lazy"
      />

      {/* Info Overlay */}
      <div className="absolute inset-0 bg-gradient-to-t from-black/95 via-black/20 to-transparent opacity-0 group-hover:opacity-100 transition-all duration-300 flex flex-col justify-end p-6 pointer-events-none">
        <h3 className="text-white font-bold text-lg font-outfit uppercase tracking-tight">{drawing.titulo}</h3>
        <div className="flex items-center justify-between mt-1">
          <p className="text-indigo-400 text-sm font-medium">@{drawing.autor}</p>
          {drawing.aura && (
            <span className={`text-[8px] font-black uppercase px-2 py-0.5 rounded-full border border-white/10 ${
              drawing.aura === 'fire' ? 'text-red-400' : 
              drawing.aura === 'water' ? 'text-blue-400' : 
              drawing.aura === 'air' ? 'text-zinc-200' : 'text-purple-400'
            }`}>
              Aura {drawing.aura}
            </span>
          )}
        </div>
      </div>
    </div>
  );
};

export default ArtCard;
