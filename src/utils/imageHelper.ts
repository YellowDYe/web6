import { supabase } from '../config/supabase';

export const resolveImageUrl = (url: string | undefined | null): string => {
  if (!url) {
    return '';
  }

  if (url.startsWith('http://') || url.startsWith('https://')) {
    return url;
  }

  if (url.startsWith('blob:') || url.startsWith('data:')) {
    return url;
  }

  const supabaseUrl = import.meta.env.VITE_SUPABASE_URL;
  if (!supabaseUrl) {
    return url;
  }

  if (url.includes('supabase.co/storage')) {
    return url;
  }

  if (url.startsWith('/')) {
    return url;
  }

  return url;
};

export const getSupabaseStorageUrl = (bucket: string, path: string): string => {
  const { data } = supabase.storage.from(bucket).getPublicUrl(path);
  return data.publicUrl;
};

export const isSupabaseStorageUrl = (url: string): boolean => {
  return url.includes('supabase.co/storage');
};

export const getImageUrlWithCORS = (url: string): string => {
  const resolved = resolveImageUrl(url);

  if (isSupabaseStorageUrl(resolved)) {
    return resolved;
  }

  return resolved;
};
