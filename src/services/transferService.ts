import { supabase } from '../config/supabase';
import { bankAccountService } from './bankAccountService';
import { bankAccountMovementService } from './bankAccountMovementService';
import { getCurrentMexicoTimestamp } from '../utils/timezone';

export interface TransferData {
  source_account_id: string;
  destination_account_id: string;
  amount: number;
  transfer_date?: string;
  description?: string;
}

export interface TransferResult {
  success: boolean;
  transfer_id?: string;
  message: string;
}

export class TransferService {
  private async generateNextTransferId(): Promise<string> {
    const { data, error } = await supabase
      .from('bank_account_transfers')
      .select('transfer_id')
      .order('transfer_id', { ascending: false })
      .limit(1)
      .maybeSingle();

    if (error && error.code !== 'PGRST116') {
      throw new Error(`Error generating transfer ID: ${error.message}`);
    }

    if (!data || !data.transfer_id) {
      return 'TR1';
    }

    const lastId = parseInt(data.transfer_id.substring(2));
    return `TR${lastId + 1}`;
  }

  async createTransfer(transferData: TransferData): Promise<TransferResult> {
    if (transferData.source_account_id === transferData.destination_account_id) {
      throw new Error('No se puede transferir dinero a la misma cuenta');
    }

    if (transferData.amount <= 0) {
      throw new Error('El monto de la transferencia debe ser mayor que cero');
    }

    const sourceAccount = await bankAccountService.getAccountByAccountId(transferData.source_account_id);
    if (!sourceAccount) {
      throw new Error('Cuenta de origen no encontrada');
    }

    const destinationAccount = await bankAccountService.getAccountByAccountId(transferData.destination_account_id);
    if (!destinationAccount) {
      throw new Error('Cuenta de destino no encontrada');
    }

    const sourceBalance = await bankAccountMovementService.getCalculatedBalance(transferData.source_account_id);
    if (sourceBalance < transferData.amount) {
      throw new Error(`Saldo insuficiente en la cuenta ${sourceAccount.account_name}. Saldo actual: $${sourceBalance.toFixed(2)}`);
    }

    try {
      const transferId = await this.generateNextTransferId();
      const transferDate = transferData.transfer_date || getCurrentMexicoTimestamp().split('T')[0];
      const description = transferData.description || `De ${sourceAccount.account_name} a ${destinationAccount.account_name}`;

      const { data: transfer, error } = await supabase
        .from('bank_account_transfers')
        .insert({
          transfer_id: transferId,
          source_account_id: transferData.source_account_id,
          destination_account_id: transferData.destination_account_id,
          amount: transferData.amount,
          transfer_date: transferDate,
          description: description
        })
        .select()
        .single();

      if (error) {
        throw new Error(`Error creating transfer: ${error.message}`);
      }

      return {
        success: true,
        transfer_id: transfer.transfer_id,
        message: `Transferencia exitosa: $${transferData.amount.toFixed(2)} de ${sourceAccount.account_name} a ${destinationAccount.account_name}`
      };
    } catch (error: any) {
      console.error('Error creating transfer:', error);
      throw new Error(`Error al crear la transferencia: ${error.message}`);
    }
  }

  async getTransfersByAccount(accountId: string): Promise<any[]> {
    try {
      const { data: outgoingTransfers, error: outgoingError } = await supabase
        .from('bank_account_transfers')
        .select(`
          *,
          destination_account:bank_accounts!destination_account_id(account_name)
        `)
        .eq('source_account_id', accountId)
        .order('transfer_date', { ascending: false });

      if (outgoingError) {
        console.error('Error fetching outgoing transfers:', outgoingError);
      }

      const { data: incomingTransfers, error: incomingError } = await supabase
        .from('bank_account_transfers')
        .select(`
          *,
          source_account:bank_accounts!source_account_id(account_name)
        `)
        .eq('destination_account_id', accountId)
        .order('transfer_date', { ascending: false });

      if (incomingError) {
        console.error('Error fetching incoming transfers:', incomingError);
      }

      const transfers = [
        ...(outgoingTransfers || []).map(transfer => ({
          type: 'outgoing',
          date: transfer.transfer_date,
          amount: transfer.amount,
          description: transfer.description || `A ${(transfer.destination_account as any)?.account_name || 'Cuenta Desconocida'}`,
          id: transfer.transfer_id
        })),
        ...(incomingTransfers || []).map(transfer => ({
          type: 'incoming',
          date: transfer.transfer_date,
          amount: transfer.amount,
          description: transfer.description || `De ${(transfer.source_account as any)?.account_name || 'Cuenta Desconocida'}`,
          id: transfer.transfer_id
        }))
      ];

      transfers.sort((a, b) => new Date(b.date).getTime() - new Date(a.date).getTime());

      return transfers;
    } catch (error: any) {
      console.error('Error getting transfers:', error);
      return [];
    }
  }

  async deleteTransfer(transferId: string): Promise<void> {
    try {
      const { error } = await supabase
        .from('bank_account_transfers')
        .delete()
        .eq('transfer_id', transferId);

      if (error) {
        throw new Error(`Error deleting transfer: ${error.message}`);
      }
    } catch (error: any) {
      console.error('Error deleting transfer:', error);
      throw new Error(`Error al eliminar la transferencia: ${error.message}`);
    }
  }
}

export const transferService = new TransferService();
