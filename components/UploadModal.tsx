
import React, { useState, useRef } from 'react';
import { uploadImage, insertDrawing } from '../services/supabaseService';
import { User, Drawing } from '../types';

interface UploadModalProps {
  isOpen: boolean;
  user: User | null;
  onClose: () => void;
  onSuccess: () => void;
}

const AURA_OPTIONS: { id: Drawing['aura']; label: string; color: string; ring: string }[] = [
  { id: 'fire', label: 'Fuego', color: 'bg-red-500', ring: 'ring-red-500/50' },
  { id: 'water', label: 'Agua', color: 'bg-blue-500', ring: 'ring-blue-500/50' },
  { id: 'air', label: 'Aire', color: 'bg-zinc-100', ring: 'ring-zinc-100/50' },
  { id: 'void', label: 'Vacío', color: 'bg-purple-600', ring: 'ring-purple-600/50' },
];

const UploadModal: React.FC<UploadModalProps> = ({ isOpen, user, onClose, onSuccess }) => {
  const [loading, setLoading] = useState(false);
  const [preview, setPreview] = useState<string | null>(null);
  const [file, setFile] = useState<File | null>(null);
  const [selectedAura, setSelectedAura] = useState<Drawing['aura']>('void');
  const [formData, setFormData] = useState({
    titulo: '',
    autor: '',
    descripcion: ''
  });
  const fileInputRef = useRef<HTMLInputElement>(null);

  if (!isOpen) return null;

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const selectedFile = e.target.files?.[0];
    if (selectedFile) {
      if (selectedFile.size > 5 * 1024 * 1024) {
        alert("La imagen es demasiado grande. Máximo 5MB.");
        return;
      }
      setFile(selectedFile);
      const reader = new FileReader();
      reader.onloadend = () => setPreview(reader.result as string);
      reader.readAsDataURL(selectedFile);
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!file) return alert('Por favor selecciona una imagen');
    if (!formData.titulo.trim() || !formData.autor.trim()) return alert('El título y el autor son obligatorios');
    if (!user) return alert('Debes estar autenticado para subir una obra');

    setLoading(true);
    try {
      const imageUrl = await uploadImage(file);
      
      await insertDrawing({
        titulo: formData.titulo.trim(),
        autor: formData.autor.trim(),
        descripcion: formData.descripcion.trim() || 'Sin descripción',
        url_imagen: imageUrl,
        user_id: user.id,
        aura: selectedAura
      });
      
      onSuccess();
      onClose();
      
      // Reset
      setFile(null);
      setPreview(null);
      setSelectedAura('void');
      setFormData({ titulo: '', autor: '', descripcion: '' });
      alert("¡Obra publicada con éxito!");
    } catch (error: any) {
      console.error("Error:", error);
      alert(`Error crítico: ${error.message}`);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/95 backdrop-blur-md animate-in fade-in duration-300">
      <div className="bg-zinc-900 border border-zinc-800 w-full max-w-lg rounded-3xl shadow-2xl overflow-hidden relative">
        <div className="p-8">
          <div className="flex justify-between items-center mb-6">
            <h2 className="text-2xl font-bold font-outfit text-white">Publicar Nueva Obra</h2>
            <button onClick={onClose} disabled={loading} className="text-zinc-500 hover:text-white transition-colors">
              <svg xmlns="http://www.w3.org/2000/svg" className="h-6 w-6" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
              </svg>
            </button>
          </div>

          <form onSubmit={handleSubmit} className="space-y-6">
            {/* Dropzone */}
            <div 
              onClick={() => !loading && fileInputRef.current?.click()}
              className={`relative h-48 border-2 border-dashed rounded-2xl flex flex-col items-center justify-center transition-all overflow-hidden ${
                preview ? 'border-indigo-500' : 'border-zinc-700 hover:border-indigo-500 bg-zinc-800/30'
              } cursor-pointer`}
            >
              {preview ? (
                <img src={preview} className="absolute inset-0 w-full h-full object-cover" alt="Preview" />
              ) : (
                <div className="text-center">
                  <p className="text-zinc-400 font-medium">Click para subir imagen</p>
                </div>
              )}
              <input type="file" ref={fileInputRef} onChange={handleFileChange} className="hidden" accept="image/*" />
            </div>

            {/* Aura Selector */}
            <div>
              <label className="block text-xs font-bold text-zinc-500 uppercase tracking-widest mb-3">Sintonizar Aura Elemental</label>
              <div className="grid grid-cols-4 gap-3">
                {AURA_OPTIONS.map((aura) => (
                  <button
                    key={aura.id}
                    type="button"
                    onClick={() => setSelectedAura(aura.id)}
                    className={`flex flex-col items-center gap-2 p-3 rounded-2xl border transition-all ${
                      selectedAura === aura.id 
                        ? `bg-zinc-800 border-zinc-600 ring-2 ${aura.ring}` 
                        : 'bg-zinc-900/50 border-zinc-800 hover:border-zinc-700'
                    }`}
                  >
                    <div className={`w-4 h-4 rounded-full ${aura.color} shadow-sm`}></div>
                    <span className={`text-[10px] font-bold uppercase tracking-tighter ${selectedAura === aura.id ? 'text-white' : 'text-zinc-500'}`}>
                      {aura.label}
                    </span>
                  </button>
                ))}
              </div>
            </div>

            <div className="space-y-4">
              <input 
                required
                type="text" 
                placeholder="Título del Dibujo"
                value={formData.titulo}
                onChange={(e) => setFormData({...formData, titulo: e.target.value})}
                className="w-full bg-zinc-800 border border-zinc-700 rounded-xl px-4 py-3 text-white focus:outline-none focus:ring-2 focus:ring-indigo-500"
              />
              <input 
                required
                type="text" 
                placeholder="Autor"
                value={formData.autor}
                onChange={(e) => setFormData({...formData, autor: e.target.value})}
                className="w-full bg-zinc-800 border border-zinc-700 rounded-xl px-4 py-3 text-white focus:outline-none focus:ring-2 focus:ring-indigo-500"
              />
            </div>

            <button 
              disabled={loading}
              type="submit"
              className="w-full py-4 bg-gradient-to-r from-indigo-600 to-purple-600 text-white rounded-2xl font-bold hover:shadow-lg hover:shadow-indigo-500/20 transition-all"
            >
              {loading ? 'Sincronizando...' : 'Publicar Obra'}
            </button>
          </form>
        </div>
      </div>
    </div>
  );
};

export default UploadModal;
