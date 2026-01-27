
import React, { useState } from 'react';
import { createClient } from '@supabase/supabase-js';

const SUPABASE_URL = 'https://pltcefoayykeglmbavzo.supabase.co';
const SUPABASE_KEY = 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6InBsdGNlZm9heXlrZWdsbWJhdnpvIiwicm9sZSI6ImFub24iLCJpYXQiOjE3Njg0MzAzMjAsImV4cCI6MjA4NDAwNjMyMH0.KPt59pbrx2BH1174LAO66J0ncZwi_1exWsgYGXR1mAY';
const supabase = createClient(SUPABASE_URL, SUPABASE_KEY);

interface AuthProps {
  onClose: () => void;
}

const Auth: React.FC<AuthProps> = ({ onClose }) => {
  const [isLogin, setIsLogin] = useState(true);
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [username, setUsername] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    setError(null);

    try {
      if (isLogin) {
        const { error } = await supabase.auth.signInWithPassword({ email, password });
        if (error) throw error;
        onClose();
      } else {
        // 1. Registro en Supabase Auth
        if (!username.trim()) throw new Error("El nombre de usuario es obligatorio");
        
        const { data: authData, error: authError } = await supabase.auth.signUp({ 
          email, 
          password,
          options: {
            data: {
              username: username.toLowerCase().trim()
            }
          }
        });
        
        if (authError) throw authError;

        if (authData.user) {
          // 2. Crear perfil inmediato en la tabla 'perfiles'
          const { error: profileError } = await supabase
            .from('perfiles')
            .insert([{ 
              id: authData.user.id, 
              username: username.toLowerCase().trim() 
            }]);

          if (profileError) {
            console.error("Error al crear perfil:", profileError);
            if (profileError.code === '23505') {
               throw new Error('Este nombre de usuario ya está en uso. Elige otro aura.');
            }
            throw profileError;
          }
        }
        
        alert('Identidad creada con éxito. Ya puedes entrar a la red.');
        setIsLogin(true);
      }
    } catch (err: any) {
      setError(err.message || 'Ocurrió un error inesperado en la red.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="fixed inset-0 z-[100] bg-black/80 backdrop-blur-xl flex items-center justify-center p-4">
      <div className="bg-zinc-900 w-full max-w-md rounded-[3rem] border border-zinc-800 p-10 shadow-2xl animate-in zoom-in-95 duration-200">
        <div className="flex justify-between items-center mb-8">
          <div className="flex flex-col">
            <h2 className="text-3xl font-black font-outfit text-white tracking-tight leading-none">
              {isLogin ? 'Entrar' : 'Unirse'}
            </h2>
            <p className="text-zinc-500 text-[10px] uppercase font-bold tracking-[0.2em] mt-2">AuraGallery Network</p>
          </div>
          <button onClick={onClose} className="p-3 text-zinc-500 hover:text-white transition-colors bg-zinc-800/50 rounded-2xl hover:bg-zinc-800 active:scale-90">
            <svg xmlns="http://www.w3.org/2000/svg" className="h-5 w-5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2.5} d="M6 18L18 6M6 6l12 12" />
            </svg>
          </button>
        </div>

        {error && (
          <div className="bg-red-500/10 border border-red-500/20 text-red-400 p-4 rounded-2xl text-xs mb-8 flex items-center gap-3 animate-in shake duration-300">
            <svg xmlns="http://www.w3.org/2000/svg" className="h-5 w-5 flex-shrink-0" fill="none" viewBox="0 0 24 24" stroke="currentColor">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 8v4m0 4h.01M21 12a9 9 0 11-18 0 9 9 0 0118 0z" />
            </svg>
            <span className="font-medium">{error}</span>
          </div>
        )}

        <form onSubmit={handleSubmit} className="space-y-5">
          {!isLogin && (
            <div className="animate-in slide-in-from-top-2 duration-300">
              <label className="text-[10px] uppercase font-black text-zinc-500 tracking-widest block mb-2 ml-1">Nombre de Usuario (@)</label>
              <input 
                type="text" 
                required
                value={username}
                onChange={(e) => setUsername(e.target.value.toLowerCase().replace(/\s/g, ''))}
                className="w-full bg-zinc-950 border-zinc-800 rounded-2xl px-5 py-4 text-sm focus:ring-2 focus:ring-indigo-500 border outline-none text-white transition-all shadow-inner" 
                placeholder="ej: art_creativo"
              />
              <p className="text-[9px] text-zinc-600 mt-2 ml-1">Este será tu identificador público único.</p>
            </div>
          )}

          <div>
            <label className="text-[10px] uppercase font-black text-zinc-500 tracking-widest block mb-2 ml-1">Correo Electrónico</label>
            <input 
              type="email" 
              required
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              className="w-full bg-zinc-950 border-zinc-800 rounded-2xl px-5 py-4 text-sm focus:ring-2 focus:ring-indigo-500 border outline-none text-white transition-all shadow-inner" 
              placeholder="tu@aura.com"
            />
          </div>
          
          <div>
            <label className="text-[10px] uppercase font-black text-zinc-500 tracking-widest block mb-2 ml-1">Contraseña</label>
            <input 
              type="password" 
              required
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              className="w-full bg-zinc-950 border-zinc-800 rounded-2xl px-5 py-4 text-sm focus:ring-2 focus:ring-indigo-500 border outline-none text-white transition-all shadow-inner" 
              placeholder="••••••••"
            />
          </div>

          <button 
            type="submit"
            disabled={loading}
            className="w-full py-4 bg-indigo-600 hover:bg-indigo-500 text-white rounded-2xl text-[10px] font-black uppercase tracking-widest transition-all shadow-xl shadow-indigo-600/20 disabled:opacity-50 flex items-center justify-center gap-2 mt-4 active:scale-95"
          >
            {loading ? (
              <div className="w-5 h-5 border-2 border-white/20 border-t-white rounded-full animate-spin"></div>
            ) : (
              isLogin ? 'Entrar a la Red' : 'Manifestar Cuenta'
            )}
          </button>
        </form>

        <div className="mt-10 text-center border-t border-zinc-800 pt-8">
          <button 
            onClick={() => {
              setIsLogin(!isLogin);
              setError(null);
            }}
            className="text-zinc-500 text-[10px] font-black uppercase tracking-widest hover:text-indigo-400 transition-colors"
          >
            {isLogin ? '¿Aún no tienes aura? Únete aquí' : '¿Ya eres parte de la red? Entra aquí'}
          </button>
        </div>
      </div>
    </div>
  );
};

export default Auth;
