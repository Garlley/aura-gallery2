
import React, { useState } from 'react';
import { signIn, signUp } from '../services/supabaseService';
import { User } from '../types';

interface AuthModalProps {
  isOpen: boolean;
  onClose: () => void;
  onLoginSuccess: (user: User) => void;
}

const AuthModal: React.FC<AuthModalProps> = ({ isOpen, onClose, onLoginSuccess }) => {
  const [isRegistering, setIsRegistering] = useState(false);
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  if (!isOpen) return null;

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    setError(null);
    try {
      if (isRegistering) {
        const { user, token } = await signUp(email, password);
        // Si hay token (auto-confirm enabled), entramos directo
        if (token) {
          onLoginSuccess(user);
          onClose();
          alert("¡Cuenta creada con éxito!");
        } else {
          alert("Registro completado. Por favor, verifica tu correo electrónico.");
          setIsRegistering(false);
        }
      } else {
        const { user } = await signIn(email, password);
        onLoginSuccess(user);
        onClose();
      }
    } catch (err: any) {
      setError(err.message || (isRegistering ? 'Error al crear la cuenta' : 'Credenciales inválidas'));
    } finally {
      setLoading(false);
    }
  };

  const toggleMode = () => {
    setIsRegistering(!isRegistering);
    setError(null);
  };

  return (
    <div className="fixed inset-0 z-[60] flex items-center justify-center p-4 bg-black/90 backdrop-blur-md animate-in fade-in duration-300">
      <div className="bg-zinc-900 border border-zinc-800 w-full max-w-md rounded-3xl shadow-2xl overflow-hidden relative">
        <div className="p-8">
          <div className="flex justify-between items-center mb-8">
            <div>
              <h2 className="text-2xl font-bold font-outfit text-white">
                {isRegistering ? 'Crear Cuenta' : 'Acceso Admin'}
              </h2>
              <p className="text-zinc-500 text-sm mt-1">
                {isRegistering ? 'Únete a la comunidad de AuraGallery' : 'Ingresa para gestionar la galería'}
              </p>
            </div>
            <button 
              onClick={onClose} 
              className="text-zinc-500 hover:text-white transition-colors p-2"
            >
              <svg xmlns="http://www.w3.org/2000/svg" className="h-6 w-6" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
              </svg>
            </button>
          </div>

          <form onSubmit={handleSubmit} className="space-y-6">
            {error && (
              <div className="bg-red-500/10 border border-red-500/20 text-red-500 p-4 rounded-xl text-sm animate-in shake duration-300">
                {error}
              </div>
            )}

            <div>
              <label className="block text-xs font-bold text-zinc-500 uppercase tracking-wider mb-2">Email</label>
              <input 
                required
                type="email" 
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                className="w-full bg-zinc-800 border border-zinc-700 rounded-xl px-4 py-3 text-white focus:outline-none focus:ring-2 focus:ring-indigo-500 transition-all"
                placeholder="tu@email.com"
              />
            </div>

            <div>
              <label className="block text-xs font-bold text-zinc-500 uppercase tracking-wider mb-2">Contraseña</label>
              <input 
                required
                type="password" 
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                className="w-full bg-zinc-800 border border-zinc-700 rounded-xl px-4 py-3 text-white focus:outline-none focus:ring-2 focus:ring-indigo-500 transition-all"
                placeholder="••••••••"
              />
            </div>

            <button 
              disabled={loading}
              type="submit"
              className={`w-full py-4 rounded-2xl font-bold transition-all flex items-center justify-center gap-3 ${
                loading 
                  ? 'bg-zinc-800 text-zinc-500 cursor-not-allowed' 
                  : 'bg-gradient-to-r from-indigo-600 to-purple-600 text-white hover:shadow-lg hover:shadow-indigo-500/40 active:scale-[0.98]'
              }`}
            >
              {loading 
                ? (isRegistering ? 'Creando cuenta...' : 'Verificando...') 
                : (isRegistering ? 'Registrarse' : 'Iniciar Sesión')
              }
            </button>
          </form>
          
          <div className="mt-8 text-center space-y-4">
            <button 
              onClick={toggleMode}
              className="text-indigo-400 hover:text-indigo-300 text-sm font-semibold transition-colors underline decoration-indigo-500/30 underline-offset-4"
            >
              {isRegistering ? '¿Ya tienes cuenta? Inicia sesión' : '¿No tienes cuenta? Regístrate'}
            </button>
            
            <p className="text-zinc-600 text-[10px] uppercase tracking-widest font-bold">
              Protocolo AuraGallery v1.0
            </p>
          </div>
        </div>
      </div>
    </div>
  );
};

export default AuthModal;
