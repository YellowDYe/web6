import { createClient } from '@supabase/supabase-js';

const supabaseUrl = import.meta.env.VITE_SUPABASE_URL;
const supabaseAnonKey = import.meta.env.VITE_SUPABASE_ANON_KEY;

if (!supabaseUrl || !supabaseAnonKey) {
  throw new Error('Missing Supabase environment variables');
}

export const supabase = createClient(supabaseUrl, supabaseAnonKey);

// Types for our CMS tables
export interface Page {
  id: string;
  path: string;
  title: string;
  module_order: string[];
  created_at: string;
  updated_at: string;
}

export interface Module {
  id: string;
  page_id: string;
  type: string;
  content: Record<string, any>;
  created_at: string;
  updated_at: string;
}

export interface Media {
  id: string;
  url: string;
  alt_text: string;
  uploaded_by: string;
  created_at: string;
  updated_at: string;
}

export interface Setting {
  id: string;
  setting_name: string;
  value: Record<string, any>;
  created_at: string;
  updated_at: string;
}

// CMS API functions
export const cmsApi = {
  // Pages
  async getPages(): Promise<Page[]> {
    const { data, error } = await supabase
      .from('pages')
      .select('*')
      .order('created_at', { ascending: true });
    
    if (error) throw error;
    return data || [];
  },

  async getPageByPath(path: string): Promise<Page | null> {
    const { data, error } = await supabase
      .from('pages')
      .select('*')
      .eq('path', path)
      .maybeSingle();
    
    if (error) throw error;
    return data;
  },

  async createPage(page: Omit<Page, 'id' | 'created_at' | 'updated_at'>): Promise<Page> {
    const { data, error } = await supabase
      .from('pages')
      .insert(page)
      .select()
      .single();
    
    if (error) throw error;
    return data;
  },

  async updatePage(id: string, updates: Partial<Page>): Promise<Page> {
    const { data, error } = await supabase
      .from('pages')
      .update(updates)
      .eq('id', id)
      .select()
      .single();
    
    if (error) throw error;
    return data;
  },

  async deletePage(id: string): Promise<void> {
    const { error } = await supabase
      .from('pages')
      .delete()
      .eq('id', id);
    
    if (error) throw error;
  },

  // Modules
  async getModulesByPageId(pageId: string): Promise<Module[]> {
    const { data, error } = await supabase
      .from('modules')
      .select('*')
      .eq('page_id', pageId);
    
    if (error) throw error;
    return data || [];
  },

  async getModulesByIds(moduleIds: string[]): Promise<Module[]> {
    if (moduleIds.length === 0) return [];
    
    const { data, error } = await supabase
      .from('modules')
      .select('*')
      .in('id', moduleIds);
    
    if (error) throw error;
    return data || [];
  },

  async createModule(module: Omit<Module, 'id' | 'created_at' | 'updated_at'>): Promise<Module> {
    const { data, error } = await supabase
      .from('modules')
      .insert(module)
      .select()
      .single();
    
    if (error) throw error;
    return data;
  },

  async updateModule(id: string, updates: Partial<Module>): Promise<Module> {
    const { data, error } = await supabase
      .from('modules')
      .update(updates)
      .eq('id', id)
      .select()
      .single();
    
    if (error) throw error;
    return data;
  },

  async deleteModule(id: string): Promise<void> {
    const { error } = await supabase
      .from('modules')
      .delete()
      .eq('id', id);
    
    if (error) throw error;
  },

  // Media
  async getMedia(): Promise<Media[]> {
    const { data, error } = await supabase
      .from('media')
      .select('*')
      .order('created_at', { ascending: false });
    
    if (error) throw error;
    return data || [];
  },

  async uploadMedia(file: File, altText: string = ''): Promise<Media> {
    try {
      console.log('Starting upload for file:', file.name, 'Size:', file.size, 'Type:', file.type);
      
      // Get the current authenticated user
      const { data: { user } } = await supabase.auth.getUser();
      console.log('Current user:', user?.id || 'No authenticated user');
      
      // Use the media bucket
      const bucketName = 'media';
      console.log('Using storage bucket:', bucketName);

      // Upload file to Supabase Storage
      const fileExt = file.name.split('.').pop();
      const fileName = `${Date.now()}.${fileExt}`;
      const filePath = `${fileName}`;

      console.log('Uploading to path:', filePath);

      const { error: uploadError } = await supabase.storage
        .from(bucketName)
        .upload(filePath, file);

      if (uploadError) {
        console.error('Upload error:', uploadError);
        throw new Error(`Upload failed: ${uploadError.message}`);
      }

      console.log('File uploaded successfully, getting public URL...');

      // Get public URL
      const { data: { publicUrl } } = supabase.storage
        .from(bucketName)
        .getPublicUrl(filePath);

      console.log('Public URL generated:', publicUrl);

      // Save to media table
      console.log('Saving to media table...');
      const { data, error } = await supabase
        .from('media')
        .insert({
          url: publicUrl,
          alt_text: altText,
          uploaded_by: user?.id || null
        })
        .select()
        .single();

      if (error) {
        console.error('Database save error:', error);
        throw new Error(`Failed to save media record: ${error.message}`);
      }

      console.log('Media record saved successfully:', data);
      return data;
    } catch (error) {
      console.error('uploadMedia error:', error);
      throw error;
    }
  },

  async deleteMedia(id: string): Promise<void> {
    const { error } = await supabase
      .from('media')
      .delete()
      .eq('id', id);
    
    if (error) throw error;
  },

  // Settings
  async getSettings(): Promise<Setting[]> {
    const { data, error } = await supabase
      .from('settings')
      .select('*');
    
    if (error) throw error;
    return data || [];
  },

  async getSettingByName(settingName: string): Promise<Setting | null> {
    const { data, error } = await supabase
      .from('settings')
      .select('*')
      .eq('setting_name', settingName)
      .maybeSingle();
    
    if (error) throw error;
    return data;
  },

  async updateSetting(settingName: string, value: Record<string, any>): Promise<Setting> {
    const { data, error } = await supabase
      .from('settings')
      .upsert({
        setting_name: settingName,
        value
      })
      .select()
      .single();
    
    if (error) throw error;
    return data;
  }
};