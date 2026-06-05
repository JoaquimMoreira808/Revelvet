import { Database } from 'bun:sqlite';
import { executeGenericCall } from '../engine/executor';

export class WorkerAgent {
  private db: Database;

  constructor(db: Database) {
    this.db = db;
  }

  // O Worker recebe a tarefa "pesada" do Leader e consome os endpoints unificados
  async fetchData() {
    console.log('[Worker] Iniciando extração de dados brutos...');
    
    // Para este MVP, o Worker vai puxar Contatos, Empresas e Negócios do CRM, e Clientes/Pagamentos do ERP
    // para fornecer dados financeiros cruzados ao Scholar usando o email como chave.
    // Usando as entidades corretas mapeadas no schema (generic_calls)
    try {
      const crmContacts = await executeGenericCall(this.db, 'crm_contacts');
      const crmCompanies = await executeGenericCall(this.db, 'crm_companies');
      const crmDeals = await executeGenericCall(this.db, 'crm_deals');
      const erpCustomers = await executeGenericCall(this.db, 'erp_customers');
      const erpPayments = await executeGenericCall(this.db, 'erp_payments');

      console.log('[Worker] Extração concluída com sucesso.');

      return {
        crmContacts: crmContacts.data || [],
        crmCompanies: crmCompanies.data || [],
        crmDeals: crmDeals.data || [],
        erpCustomers: erpCustomers.data || [],
        erpPayments: erpPayments.data || [],
      };
    } catch (error: any) {
      console.error('[Worker] Falha na extração:', error.message);
      throw error;
    }
  }
}
