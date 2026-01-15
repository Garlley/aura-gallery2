
import React, { useState, useEffect } from 'react';
import { Drawing, AuraAnalysis, Comment, User } from '../types';
import { analyzeAura } from '../services/geminiService';
import { fetchComments, insertComment, getCurrentSession } from '../services/supabaseService';

interface AuraModalProps {
  drawing: Drawing | null;
  onClose: () => void;
}

const AuraModal: React.FC<AuraModalProps> = ({ drawing, onClose }) => {
  const [analysis, setAnalysis] = useState<AuraAnalysis | null>(null);
  const [loadingAnalysis, setLoadingAnalysis] = useState(false);
  const [comments, setComments] = useState<Comment[]>([]);
  const [newComment, setNewComment] = useState('');
  const [postingComment, setPostingComment] = useState(false);
  const [currentUser, setCurrentUser] = useState<User | null>(null);

  useEffect(() => {
    const session = getCurrentSession();
    setCurrentUser(session.user);

    if (drawing && drawing.id) {
      setAnalysis(null);
      setLoadingAnalysis(true);
      
      // Cargar análisis de Gemini
      analyzeAura(drawing.url_imagen, drawing.titulo)
        .then(setAnalysis)
        .catch(err => console.error("Error analizando aura:", err))
        .finally(() => setLoadingAnalysis(false));

      // Cargar comentarios
      fetchComments(drawing.id)
        .then(setComments)
        .catch(err => console.error("Error cargando comentarios:", err));
    }
  }, [drawing]);

  const handlePostComment = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newComment.trim() || !drawing?.id || !currentUser) return;

    setPostingComment(true);
    try {
      const inserted = await insertComment({
        drawing_id: drawing.id,
        user_id: currentUser.id,
        user_email: currentUser.email,
        text: newComment.trim()
      });
      setComments([...comments, inserted]);
      setNewComment('');
    } catch (err) {
      alert("No se pudo publicar el comentario");
    } finally {
      setPostingComment(false);
    }
  };

  if (!drawing) return null;

  return (
    <div 
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/95 backdrop-blur-xl animate-in fade-in duration-300"
      onClick={(e) => e.target === e.currentTarget && onClose()}
    >
      <button 
        onClick={onClose}
        className="fixed top-4 right-4 md:top-6 md:right-6 z-[60] p-2 md:p-3 bg-white/10 hover:bg-white/20 text-white rounded-full transition-all border border-white/10 hover:rotate-90"
      >
        <svg xmlns="http://www.w3.org/2000/svg" className="h-5 w-5 md:h-6 md:w-6" fill="none" viewBox="0 0 24 24" stroke="currentColor">
          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
        </svg>
      </button>

      <div className="w-full h-full max-w-7xl mx-auto flex flex-col md:flex-row items-stretch overflow-y-auto md:overflow-hidden no-scrollbar">
        
        {/* Lado Izquierdo: Imagen Expandida */}
        <div className="w-full md:flex-1 bg-zinc-950/50 flex items-center justify-center p-4 md:p-12 relative overflow-hidden min-h-[50vh] md:min-h-0">
          <img 
            src={drawing.url_imagen} 
            className="absolute inset-0 w-full h-full object-cover blur-3xl opacity-20 scale-110" 
            alt="background blur" 
          />
          <img 
            src={drawing.url_imagen} 
            alt={drawing.titulo}
            className="relative z-10 max-w-full max-h-full object-contain rounded-lg shadow-2xl"
          />
        </div>

        {/* Lado Derecho: Info y Social */}
        <div className="w-full md:w-[450px] bg-zinc-900 border-l border-zinc-800 p-6 md:p-10 flex flex-col md:overflow-y-auto no-scrollbar">
          
          <div className="mb-8">
            <h2 className="text-3xl md:text-4xl font-bold font-outfit text-white mb-2 tracking-tight leading-tight">
              {drawing.titulo}
            </h2>
            <div className="flex items-center gap-3">
              <div className="w-8 h-8 rounded-full bg-gradient-to-br from-indigo-500 to-purple-600 flex items-center justify-center text-[10px] font-bold">
                {drawing.autor.substring(0,2).toUpperCase()}
              </div>
              <p className="text-zinc-400 font-medium">por <span className="text-white">@{drawing.autor}</span></p>
            </div>
          </div>

          <div className="mb-8">
            <h3 className="text-[10px] font-black uppercase tracking-[0.2em] text-zinc-500 mb-3">Descripción</h3>
            <p className="text-zinc-300 font-light leading-relaxed">
              {drawing.descripcion || "Obra sin descripción."}
            </p>
          </div>

          {/* Análisis Aura */}
          <div className="bg-zinc-800/40 p-5 rounded-2xl border border-zinc-800 mb-8">
            <div className="flex items-center justify-between mb-4">
               <span className="text-[10px] font-black uppercase tracking-[0.2em] text-indigo-400">Esencia IA</span>
               {loadingAnalysis && <div className="w-3 h-3 bg-indigo-500 rounded-full animate-ping"></div>}
            </div>
            {analysis ? (
              <p className="text-zinc-300 italic text-sm font-outfit leading-relaxed">"{analysis.poeticDescription}"</p>
            ) : (
              <div className="h-12 bg-zinc-900/50 animate-pulse rounded-xl"></div>
            )}
          </div>

          <div className="h-px bg-zinc-800 w-full mb-8"></div>

          {/* Comentarios */}
          <div className="flex-1 flex flex-col min-h-[300px]">
            <h3 className="text-[10px] font-black uppercase tracking-[0.2em] text-zinc-500 mb-6">Conversación ({comments.length})</h3>
            
            <div className="space-y-6 mb-8">
              {comments.length === 0 ? (
                <p className="text-zinc-600 text-xs italic">Aún no hay ecos de esta obra...</p>
              ) : (
                comments.map((comment) => (
                  <div key={comment.id} className="flex gap-3 items-start animate-in slide-in-from-bottom-2">
                    <img 
                      src={`https://api.dicebear.com/7.x/avataaars/svg?seed=${comment.user_email}`} 
                      className="w-8 h-8 rounded-full bg-zinc-800 border border-zinc-700" 
                      alt="avatar" 
                    />
                    <div>
                      <p className="text-zinc-500 text-[10px] font-bold mb-1">{comment.user_email}</p>
                      <p className="text-zinc-200 text-sm leading-snug">{comment.text}</p>
                    </div>
                  </div>
                ))
              )}
            </div>

            {/* Input de comentario */}
            {currentUser ? (
              <form onSubmit={handlePostComment} className="mt-auto pt-4 sticky bottom-0 bg-zinc-900 py-4">
                <div className="relative">
                  <input 
                    type="text" 
                    placeholder="Escribe un comentario..."
                    value={newComment}
                    onChange={(e) => setNewComment(e.target.value)}
                    className="w-full bg-zinc-800 border border-zinc-700 rounded-xl px-4 py-3 text-sm text-white focus:outline-none focus:ring-2 focus:ring-indigo-500 pr-12"
                  />
                  <button 
                    type="submit"
                    disabled={postingComment || !newComment.trim()}
                    className="absolute right-2 top-2 p-1.5 text-indigo-500 hover:text-indigo-400 disabled:opacity-30 transition-colors"
                  >
                    <svg xmlns="http://www.w3.org/2000/svg" className="h-6 w-6" viewBox="0 0 20 20" fill="currentColor">
                      <path d="M10.894 2.553a1 1 0 00-1.788 0l-7 14a1 1 0 001.169 1.409l5-1.429A1 1 0 009 15.571V11a1 1 0 112 0v4.571a1 1 0 00.725.962l5 1.428a1 1 0 001.17-1.408l-7-14z" />
                    </svg>
                  </button>
                </div>
              </form>
            ) : (
              <p className="text-center text-zinc-600 text-[10px] uppercase font-bold tracking-widest mt-auto">Inicia sesión para comentar</p>
            )}
          </div>
        </div>
      </div>
    </div>
  );
};

export default AuraModal;
