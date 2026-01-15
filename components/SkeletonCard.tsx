
import React from 'react';

const SkeletonCard: React.FC = () => {
  // Generamos una altura aleatoria para simular el estilo Pinterest (Masonry)
  const randomHeight = [
    'h-64', 'h-80', 'h-72', 'h-96', 'h-[400px]'
  ][Math.floor(Math.random() * 5)];

  return (
    <div className="bg-zinc-900 rounded-3xl overflow-hidden border border-zinc-800/50 mb-6 break-inside-avoid">
      {/* Área de imagen */}
      <div className={`w-full ${randomHeight} animate-shimmer opacity-50`}></div>
      
      {/* Contenido inferior */}
      <div className="p-5 space-y-3">
        {/* Título */}
        <div className="h-5 w-3/4 animate-shimmer rounded-lg opacity-30"></div>
        
        {/* Autor e icono */}
        <div className="flex items-center justify-between pt-2">
          <div className="flex items-center gap-2">
            <div className="w-6 h-6 rounded-full animate-shimmer opacity-20"></div>
            <div className="h-3 w-20 animate-shimmer rounded-lg opacity-20"></div>
          </div>
          <div className="h-6 w-12 rounded-full animate-shimmer opacity-20"></div>
        </div>
      </div>
    </div>
  );
};

export default SkeletonCard;