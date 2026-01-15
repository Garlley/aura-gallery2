
import { Drawing, User, Comment } from '../types';

const SUPABASE_URL = 'https://pltcefoayykeglmbavzo.supabase.co';
const TABLE_NAME = 'dibujos';
const LIKES_TABLE = 'likes';
const COMMENTS_TABLE = 'comentarios';
const SUPABASE_KEY = 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6InBsdGNlZm9heXlrZWdsbWJhdnpvIiwicm9sZSI6ImFub24iLCJpYXQiOjE3Njg0MzAzMjAsImV4cCI6MjA4NDAwNjMyMH0.KPt59pbrx2BH1174LAO66J0ncZwi_1exWsgYGXR1mAY'; 

const getHeaders = (isStorage = false, token?: string) => {
  const headers: Record<string, string> = {
    'apikey': SUPABASE_KEY,
    'Authorization': `Bearer ${token || SUPABASE_KEY}`
  };
  if (!isStorage) {
    headers['Content-Type'] = 'application/json';
  }
  return headers;
};

/**
 * Autenticación
 */
export const signIn = async (email: string, password: string): Promise<{ user: User; token: string }> => {
  const response = await fetch(`${SUPABASE_URL}/auth/v1/token?grant_type=password`, {
    method: 'POST',
    headers: getHeaders(),
    body: JSON.stringify({ email, password })
  });

  if (!response.ok) {
    const error = await response.json();
    throw new Error(error.error_description || error.message || 'Error al iniciar sesión');
  }

  const data = await response.json();
  const user: User = { id: data.user.id, email: data.user.email };
  localStorage.setItem('aura_token', data.access_token);
  localStorage.setItem('aura_user', JSON.stringify(user));
  return { user, token: data.access_token };
};

export const signUp = async (email: string, password: string): Promise<{ user: User; token: string }> => {
  const response = await fetch(`${SUPABASE_URL}/auth/v1/signup`, {
    method: 'POST',
    headers: getHeaders(),
    body: JSON.stringify({ email, password })
  });

  if (!response.ok) {
    const error = await response.json();
    throw new Error(error.message || 'Error al registrarse');
  }

  const data = await response.json();
  const user: User = { id: data.user?.id || data.id, email: data.user?.email || data.email };

  if (data.access_token) {
    localStorage.setItem('aura_token', data.access_token);
    localStorage.setItem('aura_user', JSON.stringify(user));
  }
  return { user, token: data.access_token || '' };
};

export const signOut = () => {
  localStorage.removeItem('aura_token');
  localStorage.removeItem('aura_user');
};

export const getCurrentSession = (): { user: User | null; token: string | null } => {
  const token = localStorage.getItem('aura_token');
  const userJson = localStorage.getItem('aura_user');
  return { token, user: userJson ? JSON.parse(userJson) : null };
};

/**
 * Gestión de Dibujos
 */
export const fetchDrawings = async (): Promise<Drawing[]> => {
  const response = await fetch(`${SUPABASE_URL}/rest/v1/${TABLE_NAME}?select=*&order=created_at.desc`, {
    method: 'GET',
    headers: getHeaders(),
  });
  if (!response.ok) return [];
  return await response.json();
};

export const uploadImage = async (file: File): Promise<string> => {
  const token = localStorage.getItem('aura_token') || undefined;
  const fileName = `${Date.now()}_${Math.random().toString(36).substring(2)}`;
  const response = await fetch(`${SUPABASE_URL}/storage/v1/object/imagenes_dibujos/${fileName}`, {
    method: 'POST',
    headers: { ...getHeaders(true, token), 'Content-Type': file.type },
    body: file
  });
  if (!response.ok) throw new Error('Error subiendo imagen');
  return `${SUPABASE_URL}/storage/v1/object/public/imagenes_dibujos/${fileName}`;
};

export const insertDrawing = async (drawing: Omit<Drawing, 'id'>): Promise<Drawing> => {
  const token = localStorage.getItem('aura_token') || undefined;
  const response = await fetch(`${SUPABASE_URL}/rest/v1/${TABLE_NAME}`, {
    method: 'POST',
    headers: { ...getHeaders(false, token), 'Prefer': 'return=representation' },
    body: JSON.stringify(drawing)
  });
  const data = await response.json();
  return data[0];
};

/**
 * Gestión de Likes
 */
export const getLikesCount = async (drawingId: number): Promise<number> => {
  const response = await fetch(`${SUPABASE_URL}/rest/v1/${LIKES_TABLE}?drawing_id=eq.${drawingId}`, {
    method: 'GET',
    headers: { ...getHeaders(), 'Prefer': 'count=exact' },
  });
  const contentRange = response.headers.get('content-range');
  if (contentRange) {
    const parts = contentRange.split('/');
    return parseInt(parts[1] || '0', 10);
  }
  return 0;
};

export const checkIfLiked = async (drawingId: number, userId: string): Promise<boolean> => {
  const response = await fetch(`${SUPABASE_URL}/rest/v1/${LIKES_TABLE}?drawing_id=eq.${drawingId}&user_id=eq.${userId}&select=id`, {
    method: 'GET',
    headers: getHeaders(),
  });
  if (!response.ok) return false;
  const data = await response.json();
  return data.length > 0;
};

export const toggleLike = async (drawingId: number, userId: string, isCurrentlyLiked: boolean): Promise<void> => {
  const token = localStorage.getItem('aura_token') || undefined;
  if (isCurrentlyLiked) {
    await fetch(`${SUPABASE_URL}/rest/v1/${LIKES_TABLE}?drawing_id=eq.${drawingId}&user_id=eq.${userId}`, {
      method: 'DELETE',
      headers: getHeaders(false, token),
    });
  } else {
    await fetch(`${SUPABASE_URL}/rest/v1/${LIKES_TABLE}`, {
      method: 'POST',
      headers: getHeaders(false, token),
      body: JSON.stringify({ drawing_id: drawingId, user_id: userId })
    });
  }
};

/**
 * Gestión de Comentarios
 */
export const fetchComments = async (drawingId: number): Promise<Comment[]> => {
  const response = await fetch(`${SUPABASE_URL}/rest/v1/${COMMENTS_TABLE}?drawing_id=eq.${drawingId}&order=created_at.asc`, {
    method: 'GET',
    headers: getHeaders(),
  });
  if (!response.ok) return [];
  return await response.json();
};

export const insertComment = async (comment: Omit<Comment, 'id' | 'created_at'>): Promise<Comment> => {
  const token = localStorage.getItem('aura_token') || undefined;
  const response = await fetch(`${SUPABASE_URL}/rest/v1/${COMMENTS_TABLE}`, {
    method: 'POST',
    headers: { ...getHeaders(false, token), 'Prefer': 'return=representation' },
    body: JSON.stringify(comment)
  });
  if (!response.ok) throw new Error('Error al publicar comentario');
  const data = await response.json();
  return data[0];
};
