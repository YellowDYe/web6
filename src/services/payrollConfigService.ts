import { supabase } from '../config/supabase';
import { PayrollConfig } from '../types/payroll';

class PayrollConfigService {
  private configCache: PayrollConfig | null = null;
  private cacheTimestamp = 0;
  private readonly CACHE_DURATION = 5 * 60 * 1000;

  async getConfig(): Promise<PayrollConfig | null> {
    const now = Date.now();
    if (this.configCache && (now - this.cacheTimestamp) < this.CACHE_DURATION) {
      return this.configCache;
    }

    const { data, error } = await supabase
      .from('payroll_config')
      .select('*')
      .eq('is_active', true)
      .maybeSingle();

    if (error) throw new Error(`Error al cargar configuración de nómina: ${error.message}`);

    this.configCache = data;
    this.cacheTimestamp = now;
    return data;
  }

  async saveConfig(config: Partial<PayrollConfig>): Promise<PayrollConfig> {
    const existing = await this.getConfig();

    if (existing) {
      const { data, error } = await supabase
        .from('payroll_config')
        .update({ ...config, updated_at: new Date().toISOString() })
        .eq('id', existing.id)
        .select()
        .single();

      if (error) throw new Error(`Error al actualizar configuración: ${error.message}`);
      this.configCache = data;
      this.cacheTimestamp = Date.now();
      return data;
    }

    const { data, error } = await supabase
      .from('payroll_config')
      .insert([{ ...config, is_active: true }])
      .select()
      .single();

    if (error) throw new Error(`Error al crear configuración: ${error.message}`);
    this.configCache = data;
    this.cacheTimestamp = Date.now();
    return data;
  }

  async isConfigured(): Promise<boolean> {
    const config = await this.getConfig();
    return !!config && !!config.registro_patronal && !!config.rfc_patron;
  }

  clearCache(): void {
    this.configCache = null;
    this.cacheTimestamp = 0;
  }
}

export const payrollConfigService = new PayrollConfigService();
