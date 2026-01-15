
export interface Drawing {
  id?: number;
  titulo: string;
  descripcion: string;
  url_imagen: string;
  autor: string;
  user_id?: string;
  aura?: 'fire' | 'water' | 'air' | 'void';
}

export interface Comment {
  id?: number;
  drawing_id: number;
  user_id: string;
  user_email: string;
  text: string;
  created_at?: string;
}

export interface AuraAnalysis {
  mood: string;
  style: string;
  energy: string;
  poeticDescription: string;
}

export interface User {
  id: string;
  email: string;
}
