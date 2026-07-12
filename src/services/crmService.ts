import { supabase } from '../config/supabase';
import { manychatService } from './manychatService';

export interface CrmCohort {
  id: string;
  name: string;
  description: string | null;
  filter_rules: CohortFilterRules;
  created_at: string;
  updated_at: string;
}

export interface CohortFilterRules {
  include_weeks: string[];
  exclude_weeks: string[];
}

export interface CohortCustomer {
  customer_id: string;
  customer_name: string;
  customer_lastname: string;
  customer_email: string;
  customer_phone: string;
  country_code: string;
}

export interface CrmCampaign {
  id: string;
  name: string;
  description: string | null;
  channel: 'manychat' | 'mailchimp' | 'mailgun';
  channel_config: ManychatChannelConfig;
  cohort_id: string | null;
  inline_filter_rules: CohortFilterRules | null;
  status: string;
  created_at: string;
  updated_at: string;
}

export interface ManychatChannelConfig {
  flow_ns: string;
}

export interface CrmExecution {
  id: string;
  campaign_id: string;
  started_at: string;
  completed_at: string | null;
  total_recipients: number;
  successful: number;
  failed: number;
  not_found: number;
  status: string;
  created_at: string;
}

export interface CrmRecipient {
  id: string;
  execution_id: string;
  customer_id: string;
  customer_name: string | null;
  customer_phone: string | null;
  manychat_subscriber_id: string | null;
  status: string;
  error_message: string | null;
  sent_at: string | null;
}

class CrmService {
  // --- Cohorts ---

  async getCohorts(): Promise<CrmCohort[]> {
    const { data, error } = await supabase
      .from('crm_cohorts')
      .select('*')
      .order('created_at', { ascending: false });

    if (error) throw new Error(error.message);
    return data || [];
  }

  async createCohort(name: string, description: string, filterRules: CohortFilterRules): Promise<CrmCohort> {
    const { data, error } = await supabase
      .from('crm_cohorts')
      .insert({ name, description: description || null, filter_rules: filterRules })
      .select()
      .single();

    if (error) throw new Error(error.message);
    return data;
  }

  async deleteCohort(id: string): Promise<void> {
    const { error } = await supabase
      .from('crm_cohorts')
      .delete()
      .eq('id', id);

    if (error) throw new Error(error.message);
  }

  async resolveCohort(filterRules: CohortFilterRules): Promise<CohortCustomer[]> {
    const { data, error } = await supabase.rpc('resolve_crm_cohort', {
      filter_rules: filterRules,
    });

    if (error) throw new Error(error.message);
    return data || [];
  }

  async countCohort(filterRules: CohortFilterRules): Promise<number> {
    const { data, error } = await supabase.rpc('count_crm_cohort', {
      filter_rules: filterRules,
    });

    if (error) throw new Error(error.message);
    return data || 0;
  }

  // --- Campaigns ---

  async getCampaigns(): Promise<CrmCampaign[]> {
    const { data, error } = await supabase
      .from('crm_campaigns')
      .select('*')
      .order('created_at', { ascending: false });

    if (error) throw new Error(error.message);
    return data || [];
  }

  async createCampaign(campaign: {
    name: string;
    description?: string;
    channel: string;
    channel_config: ManychatChannelConfig;
    cohort_id?: string;
    inline_filter_rules?: CohortFilterRules;
  }): Promise<CrmCampaign> {
    const { data, error } = await supabase
      .from('crm_campaigns')
      .insert({
        name: campaign.name,
        description: campaign.description || null,
        channel: campaign.channel,
        channel_config: campaign.channel_config,
        cohort_id: campaign.cohort_id || null,
        inline_filter_rules: campaign.inline_filter_rules || null,
        status: 'draft',
      })
      .select()
      .single();

    if (error) throw new Error(error.message);
    return data;
  }

  async updateCampaign(id: string, updates: {
    name?: string;
    description?: string;
    channel_config?: ManychatChannelConfig;
    inline_filter_rules?: CohortFilterRules;
  }): Promise<CrmCampaign> {
    const { data, error } = await supabase
      .from('crm_campaigns')
      .update({
        ...updates,
        updated_at: new Date().toISOString(),
      })
      .eq('id', id)
      .select()
      .single();

    if (error) throw new Error(error.message);
    return data;
  }

  async deleteCampaign(id: string): Promise<void> {
    const { error } = await supabase
      .from('crm_campaigns')
      .delete()
      .eq('id', id);

    if (error) throw new Error(error.message);
  }

  // --- Executions ---

  async getExecutions(campaignId: string): Promise<CrmExecution[]> {
    const { data, error } = await supabase
      .from('crm_campaign_executions')
      .select('*')
      .eq('campaign_id', campaignId)
      .order('started_at', { ascending: false });

    if (error) throw new Error(error.message);
    return data || [];
  }

  async getExecutionRecipients(executionId: string): Promise<CrmRecipient[]> {
    const { data, error } = await supabase
      .from('crm_campaign_recipients')
      .select('*')
      .eq('execution_id', executionId)
      .order('sent_at', { ascending: false });

    if (error) throw new Error(error.message);
    return data || [];
  }

  // --- Campaign Execution ---

  async executeCampaign(
    campaign: CrmCampaign,
    filterRules: CohortFilterRules,
    onProgress?: (progress: { current: number; total: number; lastResult: string }) => void
  ): Promise<CrmExecution> {
    const customers = await this.resolveCohort(filterRules);

    const { data: execution, error: execError } = await supabase
      .from('crm_campaign_executions')
      .insert({
        campaign_id: campaign.id,
        total_recipients: customers.length,
        status: 'running',
      })
      .select()
      .single();

    if (execError) throw new Error(execError.message);

    let successful = 0;
    let failed = 0;
    let notFound = 0;

    for (let i = 0; i < customers.length; i++) {
      const customer = customers[i];
      const fullName = `${customer.customer_name} ${customer.customer_lastname}`.trim();
      const rawPhone = (customer.customer_phone || '').replace(/\D/g, '');
      const countryCode = (customer.country_code || '+52').replace('+', '');
      const formattedPhone = rawPhone ? (countryCode === '52' ? `521${rawPhone}` : `${countryCode}${rawPhone}`) : '';

      let recipientStatus = 'pending';
      let errorMessage: string | null = null;
      let subscriberId: string | null = null;

      try {
        // Find subscriber by custom field "Waphone"
        let subscriber = await manychatService.findSubscriberByCustomField(13626542, formattedPhone);

        // Fallback: search by system phone field
        if (!subscriber && formattedPhone) {
          subscriber = await manychatService.findSubscriberByPhone(formattedPhone);
        }

        if (!subscriber) {
          recipientStatus = 'not_found';
          notFound++;
        } else {
          subscriberId = String(subscriber.id);
          await manychatService.sendFlow(subscriber.id, campaign.channel_config.flow_ns);
          recipientStatus = 'success';
          successful++;
        }
      } catch (err: any) {
        recipientStatus = 'failed';
        errorMessage = err.message || 'Error desconocido';
        failed++;
      }

      await supabase.from('crm_campaign_recipients').insert({
        execution_id: execution.id,
        customer_id: customer.customer_id,
        customer_name: fullName,
        customer_phone: formattedPhone,
        manychat_subscriber_id: subscriberId,
        status: recipientStatus,
        error_message: errorMessage,
        sent_at: new Date().toISOString(),
      });

      onProgress?.({ current: i + 1, total: customers.length, lastResult: recipientStatus });

      // Rate limit: ~3 requests per second (find + sendFlow)
      await new Promise(resolve => setTimeout(resolve, 350));
    }

    const { data: updatedExecution } = await supabase
      .from('crm_campaign_executions')
      .update({
        successful,
        failed,
        not_found: notFound,
        status: 'completed',
        completed_at: new Date().toISOString(),
      })
      .eq('id', execution.id)
      .select()
      .single();

    await supabase
      .from('crm_campaigns')
      .update({ status: 'completed', updated_at: new Date().toISOString() })
      .eq('id', campaign.id);

    return updatedExecution || execution;
  }
}

export const crmService = new CrmService();
