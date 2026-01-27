
import React, { useState, useEffect } from 'react';
import { createClient, Session } from '@supabase/supabase-js';
import Auth from './Auth';

// --- CONFIGURACIÓN SUPABASE ---
const SUPABASE_URL = 'https://pltcefoayykeglmbavzo.supabase.co';
const SUPABASE_KEY = 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6InBsdGNlZm9heXlrZWdsbWJhdnpvIiwicm9sZSI6ImFub24iLCJpYXQiOjE3Njg0MzAzMjAsImV4cCI6MjA4NDAwNjMyMH0.KPt59pbrx2BH1174LAO66J0ncZwi_1exWsgYGXR1mAY';
const supabase = createClient(SUPABASE_URL, SUPABASE_KEY);

const getHeaders = () => ({
  'apikey': SUPABASE_KEY,
  'Authorization': `Bearer ${SUPABASE_KEY}`,
  'Content-Type': 'application/json'
});

const AURA_TYPES = [
  { label: 'Dorada', hex: '#FFD700', border: 'border-yellow-400', shadow: 'shadow-yellow-400/50' },
  { label: 'Azul', hex: '#00D1FF', border: 'border-blue-400', shadow: 'shadow-blue-400/50' },
  { label: 'Carmesí', hex: '#FF0040', border: 'border-red-500', shadow: 'shadow-red-500/50' },
  { label: 'Esmeralda', hex: '#00FF85', border: 'border-emerald-400', shadow: 'shadow-emerald-400/50' },
  { label: 'Violeta', hex: '#BF00FF', border: 'border-purple-400', shadow: 'shadow-purple-400/50' },
  { label: 'Obsidiana', hex: '#2C2C2C', border: 'border-zinc-500', shadow: 'shadow-zinc-500/30' },
];

const api = {
  fetchDrawings: async () => {
    try {
      const res = await fetch(`${SUPABASE_URL}/rest/v1/dibujos?select=*&order=created_at.desc`, { headers: getHeaders() });
      return res.ok ? await res.json() : [];
    } catch { return []; }
  },
  fetchAllLikes: async () => {
    try {
      const res = await fetch(`${SUPABASE_URL}/rest/v1/likes?select=*`, { headers: getHeaders() });
      return res.ok ? await res.json() : [];
    } catch { return []; }
  },
  fetchComments: async (id: any) => {
    try {
      const res = await fetch(`${SUPABASE_URL}/rest/v1/comentarios?dibujo_id=eq.${id.toString()}&select=contenido,created_at&order=created_at.asc`, { headers: getHeaders() });
      return res.ok ? await res.json() : [];
    } catch { return []; }
  },
  fetchProfile: async (userId: string) => {
    try {
      if (!userId) return null;
      const res = await fetch(`${SUPABASE_URL}/rest/v1/perfiles?id=eq.${userId}&select=*`, { headers: getHeaders() });
      const data = await res.json();
      return data?.[0] || null;
    } catch { return null; }
  },
  postComment: async (payload: any) => {
    return await fetch(`${SUPABASE_URL}/rest/v1/comentarios`, {
      method: 'POST',
      headers: getHeaders(),
      body: JSON.stringify({
        ...payload,
        dibujo_id: payload.dibujo_id.toString()
      })
    });
  },
  postLike: async (dibujo_id: any, user_id: string) => {
    return fetch(`${SUPABASE_URL}/rest/v1/likes`, {
      method: 'POST',
      headers: getHeaders(),
      body: JSON.stringify({ 
        dibujo_id: dibujo_id.toString(),
        user_id 
      })
    });
  },
  deleteDrawing: async (id: any) => {
    return fetch(`${SUPABASE_URL}/rest/v1/dibujos?id=eq.${id}`, {
      method: 'DELETE',
      headers: getHeaders()
    });
  },
  uploadFile: async (file: File, bucket: string) => {
    const fileExt = file.name.split('.').pop();
    const fileName = `${Date.now()}_${Math.random().toString(36).substring(2)}.${fileExt}`;
    const { data, error } = await supabase.storage.from(bucket).upload(fileName, file);
    if (error) throw error;
    const { data: { publicUrl } } = supabase.storage.from(bucket).getPublicUrl(fileName);
    return publicUrl;
  }
};

const UserAvatar = ({ url, username, size = "w-10 h-10" }: { url?: string, username?: string, size?: string }) => {
  return (
    <div className={`${size} flex-shrink-0 rounded-full overflow-hidden border-2 border-white/10 shadow-sm bg-zinc-800 flex items-center justify-center font-bold text-white uppercase`}>
      {url ? <img src={url} className="w-full h-full object-cover" alt="Avatar" /> : (username ?? 'A')[0]}
    </div>
  );
};

const App = () => {
  const [session, setSession] = useState<Session | null>(null);
  const [drawings, setDrawings] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [selected, setSelected] = useState<any>(null);
  const [selectedAuthor, setSelectedAuthor] = useState<any>(null);
  const [filter, setFilter] = useState("Todos");
  
  const [isAuthOpen, setIsAuthOpen] = useState(false);
  const [isUploadOpen, setIsUploadOpen] = useState(false);
  const [isProfileOpen, setIsProfileOpen] = useState(false);

  const [myProfile, setMyProfile] = useState<any>(null);
  const [comments, setComments] = useState<any[]>([]);
  const [commentText, setCommentText] = useState("");
  const [upLoading, setUpLoading] = useState(false);
  const [previewUrl, setPreviewUrl] = useState<string | null>(null);
  
  const [profData, setProfData] = useState({ username: '', bio: '', whatsapp: '' });
  const [drawData, setDrawData] = useState({ titulo: '', desc: '', aura: 'Dorada' });
  const [files, setFiles] = useState<{avatar: File|null, draw: File|null}>({avatar:null, draw:null});

  const loadData = async (currentSession?: Session | null) => {
    setLoading(true);
    try {
      const activeUserId = currentSession?.user?.id || session?.user?.id;
      const [d, l] = await Promise.all([api.fetchDrawings(), api.fetchAllLikes()]);
      
      const counts: Record<string, number> = {};
      const userLikes: Record<string, boolean> = {};

      if (Array.isArray(l)) {
        l.forEach((item: any) => {
          const did = item.dibujo_id.toString();
          counts[did] = (counts[did] || 0) + 1;
          if (activeUserId && item.user_id === activeUserId) {
            userLikes[did] = true;
          }
        });
      }
      
      const mergedDrawings = Array.isArray(d) ? d.map(item => ({
        ...item,
        likes_count: counts[item.id.toString()] || 0,
        user_has_liked: userLikes[item.id.toString()] || false
      })) : [];

      setDrawings(mergedDrawings);
    } catch (err) { 
      console.error("Error cargando galería:", err);
      setDrawings([]); 
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    supabase.auth.getSession().then(({ data }) => {
      setSession(data.session);
      loadData(data.session);
    });

    const { data: { subscription } } = supabase.auth.onAuthStateChange((_e, s) => {
      setSession(s);
      if (!s) {
        setMyProfile(null);
        setIsAuthOpen(true);
        loadData(null);
      } else {
        loadData(s);
      }
    });

    return () => subscription.unsubscribe();
  }, []);

  useEffect(() => {
    if (session?.user?.id) {
      loadMyProfile(session.user.id);
    }
  }, [session]);

  const loadMyProfile = (id: string) => {
    fetch(`${SUPABASE_URL}/rest/v1/perfiles?id=eq.${id}&select=*`, { headers: getHeaders() })
      .then(r => r.json()).then(d => {
        if (d?.[0]) {
          setMyProfile(d[0]);
          setProfData({ 
            username: d[0].username ?? '', 
            bio: d[0].bio ?? '', 
            whatsapp: d[0].whatsapp ?? '' 
          });
        }
      }).catch(console.error);
  };

  const handleLogout = async () => {
    await supabase.auth.signOut();
    setSession(null);
    setMyProfile(null);
    setSelected(null);
    setDrawings([]);
    setIsAuthOpen(true);
  };

  const handleLike = async (e: React.MouseEvent, drawingId: any) => {
    e.stopPropagation();
    if (!session?.user?.id) {
      setIsAuthOpen(true);
      return;
    }
    
    const drawing = drawings.find(d => d.id === drawingId);
    if (drawing?.user_has_liked) return;

    try {
      const res = await api.postLike(drawingId, session.user.id);
      if (res.status === 201 || res.ok) {
        setDrawings(prev => prev.map(d => 
          d.id === drawingId ? { 
            ...d, 
            likes_count: (d.likes_count || 0) + 1,
            user_has_liked: true 
          } : d
        ));
      }
    } catch (err) {
      console.error("Error en Aura Like:", err);
    }
  };

  const handleDelete = async (e: React.MouseEvent, drawingId: any) => {
    e.stopPropagation();
    try {
      const res = await api.deleteDrawing(drawingId);
      if (res.ok) {
        loadData();
        if (selected?.id === drawingId) setSelected(null);
      }
    } catch (err) {
      console.error("Error al borrar:", err);
    }
  };

  const handleSendComment = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!commentText.trim() || !session?.user?.id || !selected?.id) return;
    
    const texto = commentText.trim();
    setCommentText("");

    try {
      const res = await api.postComment({ 
        dibujo_id: selected.id, 
        user_id: session.user.id, 
        contenido: texto 
      });

      if (res.ok) {
        const d = await api.fetchComments(selected.id);
        setComments(Array.isArray(d) ? d : []);
      }
    } catch (err) {
      console.error("Error eco:", err);
    }
  };

  const closeUploadModal = () => {
    if (previewUrl) URL.revokeObjectURL(previewUrl);
    setPreviewUrl(null);
    setIsUploadOpen(false);
    setFiles(prev => ({ ...prev, draw: null }));
    setDrawData({ titulo: '', desc: '', aura: 'Dorada' });
  };

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      if (previewUrl) URL.revokeObjectURL(previewUrl);
      setFiles(prev => ({ ...prev, draw: file }));
      setPreviewUrl(URL.createObjectURL(file));
    }
  };

  const handleUpload = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!session?.user?.id || !files.draw) return;
    setUpLoading(true);
    try {
      const url = await api.uploadFile(files.draw, 'imagenes_dibujos');
      const payload = {
        titulo: drawData.titulo,
        descripcion: drawData.desc,
        aura_type: drawData.aura,
        url_imagen: url,
        user_id: session.user.id,
        autor: myProfile?.username || "Anónimo"
      };

      const res = await fetch(`${SUPABASE_URL}/rest/v1/dibujos`, {
        method: 'POST',
        headers: getHeaders(),
        body: JSON.stringify(payload)
      });

      if (res.ok) {
        loadData();
        closeUploadModal();
      }
    } catch (err) { 
      console.error("Error subida:", err); 
    } finally { 
      setUpLoading(false); 
    }
  };

  useEffect(() => {
    if (selected?.id) {
      const loadModalResources = async () => {
        setComments([]);
        setSelectedAuthor(null);
        const [commentsData, authorData] = await Promise.all([
          api.fetchComments(selected.id),
          selected?.user_id ? api.fetchProfile(selected.user_id) : Promise.resolve(null)
        ]);
        setComments(Array.isArray(commentsData) ? commentsData : []);
        setSelectedAuthor(authorData);
      };
      loadModalResources();
    }
  }, [selected?.id]);

  const list = drawings ? (filter === "Todos" ? drawings : drawings.filter(d => (d?.aura_type ?? 'Dorada') === filter)) : [];

  return (
    <div className="min-h-screen bg-[#09090b] text-white selection:bg-indigo-500/30">
      <nav className="sticky top-0 z-50 bg-black/80 backdrop-blur-xl border-b border-zinc-800 px-6 py-4 flex justify-between items-center shadow-2xl">
        <div className="flex items-center gap-3 cursor-pointer group" onClick={() => window.scrollTo({top:0, behavior:'smooth'})}>
          <div className="w-9 h-9 bg-indigo-600 rounded-xl flex items-center justify-center font-bold shadow-lg shadow-indigo-600/20 group-hover:rotate-6 transition-transform text-white">A</div>
          <span className="font-black uppercase tracking-tighter text-xl text-zinc-100">AuraGallery</span>
        </div>
        <div className="flex items-center gap-4">
          {session ? (
            <>
              <button onClick={() => setIsUploadOpen(true)} className="hidden sm:block text-[10px] font-black uppercase tracking-widest bg-indigo-600 hover:bg-indigo-500 px-6 py-2.5 rounded-full transition-all active:scale-95 shadow-lg shadow-indigo-600/20 text-white">Manifestar</button>
              <div onClick={() => setIsProfileOpen(true)} className="cursor-pointer hover:scale-110 transition-transform">
                <UserAvatar url={myProfile?.avatar_url} username={myProfile?.username} size="w-10 h-10" />
              </div>
              <button onClick={handleLogout} className="text-[10px] font-black uppercase tracking-widest text-zinc-500 hover:text-red-500 transition-colors border border-zinc-800 px-4 py-2 rounded-xl">Salir</button>
            </>
          ) : (
            <button onClick={() => setIsAuthOpen(true)} className="text-[10px] font-black uppercase tracking-widest border border-zinc-700 hover:bg-zinc-800 px-8 py-2.5 rounded-full transition-all active:scale-95 text-white">Entrar</button>
          )}
        </div>
      </nav>

      <div className="flex justify-center gap-2 p-8 overflow-x-auto no-scrollbar scroll-smooth">
        {["Todos", ...AURA_TYPES.map(a => a.label)].map(l => (
          <button key={l} onClick={() => setFilter(l)} className={`px-6 py-2.5 rounded-full text-[10px] font-black uppercase border-2 transition-all active:scale-95 ${filter === l ? 'bg-white text-black border-white shadow-xl shadow-white/5' : 'border-zinc-800 text-zinc-500 hover:border-zinc-700'}`}>{l}</button>
        ))}
      </div>

      <main className="max-w-7xl mx-auto px-6 pb-20">
        {!loading && list.length === 0 && (
          <div className="py-20 opacity-20 text-center font-black uppercase tracking-[0.3em] text-[10px]">
             No hay obras manifestadas en este plano.
          </div>
        )}
        
        <div className="grid grid-cols-[repeat(auto-fill,minmax(250px,1fr))] gap-6">
          {list.map((d, i) => {
            const aura = AURA_TYPES.find(a => a.label === (d?.aura_type ?? 'Dorada')) || AURA_TYPES[0];
            const isOwner = session?.user?.id === d?.user_id;
            const hasLiked = d?.user_has_liked;

            return (
              <div 
                key={d?.id || i} 
                onClick={() => setSelected(d)} 
                className={`group relative flex flex-col rounded-xl overflow-hidden border-2 ${aura.border} cursor-pointer transition-all hover:-translate-y-2 duration-300 shadow-xl bg-zinc-900 h-full`}
              >
                <div className="h-[250px] w-full overflow-hidden bg-black">
                  <img 
                    src={d?.url_imagen} 
                    className="w-full h-full object-cover transition-transform duration-700 group-hover:scale-105" 
                    loading="lazy" 
                  />
                </div>

                <div className="p-4 flex flex-col flex-1">
                  <div className="flex justify-between items-start mb-2">
                    <div>
                      <h3 className="font-black uppercase text-sm truncate text-white leading-tight tracking-tight">{d?.titulo || 'Obra'}</h3>
                      <p className="text-[11px] font-black text-indigo-400 uppercase tracking-widest mt-1">@{d?.autor || 'Anónimo'}</p>
                    </div>
                    <div className="flex items-center gap-1">
                       <button onClick={(e) => handleLike(e, d?.id)} className={`p-1.5 rounded-lg transition-colors ${hasLiked ? 'text-pink-500' : 'text-zinc-500 hover:text-white'}`}>
                          {hasLiked ? '❤️' : '🤍'}
                       </button>
                       <span className="text-[10px] font-bold text-zinc-400">{d?.likes_count || 0}</span>
                    </div>
                  </div>
                  
                  <div className="mt-auto pt-3 border-t border-zinc-800/50 flex justify-between items-center">
                    <span className="text-[8px] font-black uppercase tracking-widest text-zinc-500" style={{color: aura.hex}}>Aura {d?.aura_type}</span>
                    {isOwner && (
                      <button onClick={(e) => handleDelete(e, d?.id)} className="text-zinc-600 hover:text-red-500 transition-colors">
                        <svg xmlns="http://www.w3.org/2000/svg" className="h-3 w-3" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2.5} d="M19 7l-.867 12.142A2 2 0 0116.138 21H7.862a2 2 0 01-1.995-1.858L5 7m5 4v6m4-6v6m1-10V4a1 1 0 00-1-1h-4a1 1 0 00-1 1v3M4 7h16" /></svg>
                      </button>
                    )}
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      </main>

      {selected && (
        <div className="fixed inset-0 z-[100] bg-black/95 backdrop-blur-3xl flex items-center justify-center p-4 overflow-y-auto" onClick={() => setSelected(null)}>
          <div className="bg-zinc-900 w-full max-w-5xl rounded-[3rem] overflow-hidden flex flex-col lg:flex-row border border-zinc-800 shadow-2xl animate-in zoom-in-95 duration-300" onClick={e => e.stopPropagation()}>
            <div className="flex-1 bg-black flex items-center justify-center p-6 min-h-[400px]">
              <img src={selected?.url_imagen} className="max-h-[80vh] rounded-2xl object-contain shadow-2xl" />
            </div>

            <div className="w-full lg:w-[400px] p-10 flex flex-col bg-zinc-900 overflow-y-auto no-scrollbar max-h-[90vh] border-l border-zinc-800/50">
              <div className="flex items-center gap-4 mb-8">
                <UserAvatar url={selectedAuthor?.avatar_url} username={selectedAuthor?.username || selected?.autor} size="w-14 h-14" />
                <div>
                  <h3 className="text-xl font-black uppercase text-white tracking-tighter leading-none">@{selectedAuthor?.username || selected?.autor || 'Anónimo'}</h3>
                  <p className="text-[10px] uppercase font-bold text-zinc-600 tracking-widest mt-1">Aura {selected?.aura_type || 'Dorada'}</p>
                </div>
              </div>
              
              <div className="bg-black/40 p-6 rounded-[2rem] mb-6 border border-zinc-800 shadow-inner">
                <p className="text-zinc-400 text-xs italic leading-relaxed mb-6">
                  "{selectedAuthor?.bio || 'Este artista prefiere que su aura hable por sí misma.'}"
                </p>
                
                {selectedAuthor?.whatsapp && (
                  <a 
                    href={`https://wa.me/${selectedAuthor.whatsapp.replace(/\D/g,'')}`} 
                    target="_blank" 
                    rel="noreferrer"
                    className="flex items-center justify-center gap-2 w-full bg-emerald-600 hover:bg-emerald-500 text-white py-4 rounded-2xl text-[10px] font-black uppercase tracking-[0.15em] transition-all active:scale-95 shadow-lg shadow-emerald-600/10 text-center"
                  >
                    Comisionar a @{selectedAuthor?.username || selected?.autor || 'Artista'}
                  </a>
                )}
              </div>

              <h2 className="text-2xl font-black uppercase mb-2 text-white tracking-tighter leading-none">{selected?.titulo || 'Sin Título'}</h2>
              <p className="text-zinc-500 text-sm leading-relaxed mb-10">{selected?.descripcion || 'Esta obra trasciende las palabras.'}</p>
              
              <div className="flex-1 flex flex-col min-h-0">
                <h4 className="text-[10px] font-black uppercase text-zinc-600 mb-6 tracking-[0.3em] flex justify-between">
                  Ecos <span>({comments?.length || 0})</span>
                </h4>
                
                <div className="space-y-4 mb-8 overflow-y-auto pr-2 no-scrollbar">
                  {comments?.map((c, i) => (
                    <div key={i} className="animate-in slide-in-from-left-2 duration-300">
                      <div className="text-zinc-400 bg-black/40 p-4 rounded-2xl text-[11px] leading-relaxed border border-zinc-800/50">
                        {c?.contenido}
                      </div>
                    </div>
                  ))}
                  {(!comments || comments.length === 0) && (
                    <p className="text-center text-[9px] opacity-20 uppercase font-black py-8 tracking-widest leading-relaxed">
                      Sin ecos en este plano.
                    </p>
                  )}
                </div>
                
                <div className="mt-auto pt-6 border-t border-zinc-800/50">
                  {session?.user?.id ? (
                    <form onSubmit={handleSendComment} className="flex gap-2">
                      <input 
                        value={commentText} 
                        onChange={e => setCommentText(e.target.value)} 
                        className="flex-1 bg-black border border-zinc-800 rounded-2xl px-5 py-4 text-xs text-white focus:border-indigo-600 outline-none transition-all shadow-inner" 
                        placeholder="Deja tu eco..." 
                      />
                      <button type="submit" disabled={!commentText.trim()} className="bg-indigo-600 px-6 py-4 rounded-2xl font-black text-[10px] uppercase active:scale-90 transition-all text-white shadow-lg shadow-indigo-600/20">OK</button>
                    </form>
                  ) : (
                    <p className="text-center text-[9px] opacity-30 uppercase font-black py-4">Entra para comentar</p>
                  )}
                </div>
              </div>
              
              <div className="mt-8 flex flex-col gap-4">
                {session?.user?.id === selected?.user_id && (
                  <button 
                    onClick={(e) => handleDelete(e, selected.id)}
                    className="w-full bg-red-600/10 hover:bg-red-600 text-red-500 hover:text-white py-4 rounded-2xl text-[9px] font-black uppercase tracking-widest transition-all border border-red-500/20"
                  >
                    Borrar Manifestación
                  </button>
                )}
                <button onClick={() => setSelected(null)} className="text-[9px] uppercase font-black text-zinc-600 hover:text-white transition-colors tracking-widest text-center">Cerrar Visión</button>
              </div>
            </div>
          </div>
        </div>
      )}

      {isAuthOpen && <Auth onClose={() => setIsAuthOpen(false)} />}

      {isProfileOpen && (
        <div className="fixed inset-0 z-[100] bg-black/95 backdrop-blur-2xl flex items-center justify-center p-4">
          <div className="bg-zinc-900 p-10 rounded-[3rem] w-full max-w-md border border-zinc-800 space-y-6 animate-in zoom-in-95 duration-200 shadow-2xl">
            <h2 className="text-3xl font-black uppercase text-white tracking-tighter">Tu Perfil</h2>
            <div className="space-y-4">
              <input value={profData.whatsapp} onChange={e => setProfData({...profData, whatsapp: e.target.value})} className="w-full bg-black border border-zinc-800 p-5 rounded-2xl text-sm text-white focus:border-indigo-600 outline-none shadow-inner" placeholder="WhatsApp (ej: 549...)" />
              <textarea value={profData.bio} onChange={e => setProfData({...profData, bio: e.target.value})} className="w-full bg-black border border-zinc-800 p-5 rounded-2xl text-sm text-white h-32 focus:border-indigo-600 outline-none resize-none shadow-inner" placeholder="Tu bio mística..." />
            </div>
            <div className="flex gap-4">
              <button onClick={() => setIsProfileOpen(false)} className="flex-1 text-[10px] font-black uppercase text-zinc-500 hover:text-white transition-colors">Cerrar</button>
              <button 
                onClick={async () => {
                  setUpLoading(true);
                  const { error } = await supabase.from('perfiles').upsert({ id: session?.user?.id, ...profData });
                  if (!error) loadMyProfile(session?.user?.id || '');
                  setIsProfileOpen(false);
                  setUpLoading(false);
                }} 
                className="flex-1 bg-indigo-600 py-4 rounded-2xl font-black text-[10px] uppercase text-white shadow-lg shadow-indigo-600/20 active:scale-95 transition-all"
              >
                {upLoading ? '...' : 'Sincronizar'}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Modal de Manifestación Mejorado */}
      {isUploadOpen && (
        <div className="fixed inset-0 z-[100] bg-black/95 backdrop-blur-2xl flex items-center justify-center p-4">
          <form onSubmit={handleUpload} className="bg-zinc-900 p-10 rounded-[3rem] w-full max-w-lg border border-zinc-800 space-y-6 animate-in zoom-in-95 duration-200 shadow-2xl">
            <h2 className="text-3xl font-black uppercase text-white tracking-tighter text-center">Manifestar Arte</h2>
            <div className="space-y-5">
              <label className="relative block bg-zinc-950 border-4 border-dashed border-zinc-800 rounded-[2.5rem] text-center cursor-pointer hover:border-indigo-600 transition-all shadow-inner group overflow-hidden h-64 flex items-center justify-center">
                <input type="file" required className="hidden" accept="image/*" onChange={handleFileChange} />
                {previewUrl ? (
                  <img src={previewUrl} className="absolute inset-0 w-full h-full object-contain p-4 animate-in fade-in duration-500" />
                ) : (
                  <div className="flex flex-col items-center gap-3">
                    <svg className="w-8 h-8 text-zinc-700 group-hover:text-indigo-400 transition-colors" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 16l4.586-4.586a2 2 0 012.828 0L16 16m-2-2l1.586-1.586a2 2 0 012.828 0L20 14m-6-6h.01M6 20h12a2 2 0 002-2V6a2 2 0 00-2-2H6a2 2 0 00-2 2v12a2 2 0 002 2z" />
                    </svg>
                    <span className="text-[10px] font-black uppercase tracking-[0.2em] text-zinc-600 group-hover:text-indigo-400">Seleccionar Visión</span>
                  </div>
                )}
              </label>
              
              <input value={drawData.titulo} onChange={e => setDrawData({...drawData, titulo: e.target.value})} required className="w-full bg-black border border-zinc-800 p-5 rounded-2xl text-sm text-white focus:border-indigo-600 outline-none font-bold shadow-inner" placeholder="Título de la Obra" />
              <select value={drawData.aura} onChange={e => setDrawData({...drawData, aura: e.target.value})} className="w-full bg-black border border-zinc-800 p-5 rounded-2xl text-sm text-white focus:border-indigo-600 outline-none cursor-pointer">
                {AURA_TYPES.map(a => <option key={a.label} className="bg-zinc-900">{a.label}</option>)}
              </select>
              <textarea value={drawData.desc} onChange={e => setDrawData({...drawData, desc: e.target.value})} className="w-full bg-black border border-zinc-800 p-5 rounded-2xl text-sm text-white h-24 focus:border-indigo-600 outline-none resize-none shadow-inner" placeholder="Descripción de la visión..." />
            </div>
            <div className="flex gap-4">
              <button type="button" onClick={closeUploadModal} className="flex-1 text-[10px] font-black uppercase text-zinc-500 hover:text-white transition-colors">Cerrar</button>
              <button type="submit" disabled={upLoading} className="flex-1 bg-indigo-600 py-4 rounded-2xl font-black text-[10px] uppercase text-white shadow-lg shadow-indigo-600/20 active:scale-95 transition-all">
                {upLoading ? 'Manifestando...' : 'Publicar'}
              </button>
            </div>
          </form>
        </div>
      )}
      
      <footer className="max-w-7xl mx-auto px-6 py-20 text-center opacity-10 text-[9px] font-black uppercase tracking-[2em]">
        AuraGallery // Digital Art Connectivity
      </footer>
    </div>
  );
};

export default App;
