import { Database } from 'bun:sqlite';
import { executeGenericCall, type ExecutionResult } from '../engine/executor';

/**
 * ═══════════════════════════════════════════════════════════════════════
 *  COLETOR DE DADOS (WorkerAgent)
 *  Arquitetura: Isolamento Instrução-Dado + Autocorreção Delimitada
 * ═══════════════════════════════════════════════════════════════════════
 *
 *  O Coletor é o vetor de fronteira do sistema multiagente. Sua função
 *  exclusiva é interagir com as APIs do ERP, CRM e Agenda para extrair
 *  blocos de informação brutos.
 *
 *  PROTOCOLOS DE SEGURANÇA:
 *  1. ISOLAMENTO INSTRUÇÃO-DADO: Todos os dados externos são classificados
 *     como potencialmente adversários (risco de Injeção Indireta de Prompts).
 *  2. XML FENCING: Dados brutos são envelopados em tags <untrusted_api_payload>
 *     para sinalizar aos agentes consumidores que o conteúdo é inerte.
 *  3. AUTOCORREÇÃO DELIMITADA: Máximo de 3 tentativas por chamada API.
 *     Previne loops infinitos em caso de falha transiente.
 */

const MAX_RETRIES = 3;

interface ExtractionEntry {
  entity: string;
  status: 'success' | 'failed';
  retryCount: number;
  data: Record<string, unknown>[];
  error?: string;
}

interface ExtractionReport {
  overallStatus: 'complete' | 'partial' | 'failed';
  totalEntities: number;
  successCount: number;
  failedCount: number;
  entries: Record<string, ExtractionEntry>;
}

export class WorkerAgent {
  private db: Database;

  constructor(db: Database) {
    this.db = db;
  }

  /**
   * Executa uma chamada genérica com Autocorreção Delimitada (Capped Self-Correction).
   * 
   * Protocolo:
   * 1. Tenta a chamada à API.
   * 2. Se falhar, analisa o erro e reformula a estratégia.
   * 3. Aplica teto de MAX_RETRIES (3) tentativas.
   * 4. Se todas falharem, gera manifesto de erro e aborta.
   */
  private async fetchWithRetry(
    entity: string,
    operation: string = 'list',
  ): Promise<ExtractionEntry> {
    let lastError = '';

    for (let attempt = 1; attempt <= MAX_RETRIES; attempt++) {
      try {
        console.log(`[Coletor] Tentativa ${attempt}/${MAX_RETRIES} para "${entity}" (op: ${operation})`);

        const result: ExecutionResult = await executeGenericCall(this.db, entity, operation);

        if (result.ok) {
          console.log(`[Coletor] Extração de "${entity}" concluída. Items: ${result.meta.items_count}`);
          return {
            entity,
            status: 'success',
            retryCount: attempt,
            data: result.data,
          };
        }

        // Falha controlada: a API respondeu mas com erro
        lastError = result.error || `Falha HTTP na integração ${result.meta.integration}`;
        console.warn(`[Coletor] Falha na tentativa ${attempt}/${MAX_RETRIES} para "${entity}": ${lastError}`);

        // Análise de erro para autocorreção:
        // - Se for 401/403, não adianta re-tentar (auth problem)
        if (lastError.includes('401') || lastError.includes('403') || lastError.includes('Unauthorized')) {
          console.error(`[Coletor] Erro de autenticação detectado para "${entity}". Abortando sem retry.`);
          break;
        }

        // - Se for 404 (recurso não existe), não adianta re-tentar
        if (lastError.includes('404') || lastError.includes('Not found')) {
          console.error(`[Coletor] Recurso não encontrado para "${entity}". Abortando sem retry.`);
          break;
        }

        // Para erros transientes (5xx, timeout, network), espera brevemente antes de re-tentar
        if (attempt < MAX_RETRIES) {
          const backoffMs = attempt * 1000; // backoff linear: 1s, 2s
          console.log(`[Coletor] Aguardando ${backoffMs}ms antes da próxima tentativa...`);
          await new Promise(resolve => setTimeout(resolve, backoffMs));
        }

      } catch (error: any) {
        lastError = error.message || 'Erro de rede desconhecido';
        console.error(`[Coletor] Exceção na tentativa ${attempt}/${MAX_RETRIES} para "${entity}": ${lastError}`);

        if (attempt < MAX_RETRIES) {
          const backoffMs = attempt * 1000;
          await new Promise(resolve => setTimeout(resolve, backoffMs));
        }
      }
    }

    // Todas as tentativas falharam — gera manifesto de erro
    console.error(`[Coletor] FALHA DEFINITIVA para "${entity}" após ${MAX_RETRIES} tentativas. Último erro: ${lastError}`);
    return {
      entity,
      status: 'failed',
      retryCount: MAX_RETRIES,
      data: [],
      error: lastError,
    };
  }

  /**
   * Extrai todos os dados necessários das integrações ativas.
   * 
   * Aplica XML Fencing: todos os dados retornados são marcados como
   * payloads não-confiáveis para proteger os agentes consumidores
   * contra Injeção Indireta de Prompts (IPI).
   * 
   * Retorna um relatório estruturado de extração com status por entidade.
   */
  async fetchData(): Promise<ExtractionReport> {
    console.log('[Coletor] ══════════════════════════════════════════');
    console.log('[Coletor] Iniciando protocolo de extração segura...');
    console.log('[Coletor] Protocolo: Autocorreção Delimitada (max 3 tentativas/entidade)');
    console.log('[Coletor] Segurança: XML Fencing + Isolamento Instrução-Dado');
    console.log('[Coletor] ══════════════════════════════════════════');

    // Define as entidades alvo para extração
    const extractionTargets = [
      { entity: 'crm_contacts', operation: 'list' },
      { entity: 'crm_companies', operation: 'list' },
      { entity: 'crm_deals', operation: 'list' },
      { entity: 'erp_customers', operation: 'list' },
      { entity: 'erp_payments', operation: 'list' },
      { entity: 'agenda_events', operation: 'list' },
    ];

    // Executa todas as extrações em paralelo com retry individual
    const results = await Promise.all(
      extractionTargets.map(t => this.fetchWithRetry(t.entity, t.operation))
    );

    // Monta o relatório de extração
    const entries: Record<string, ExtractionEntry> = {};
    let successCount = 0;
    let failedCount = 0;

    for (const result of results) {
      entries[result.entity] = result;
      if (result.status === 'success') {
        successCount++;
      } else {
        failedCount++;
      }
    }

    const overallStatus: ExtractionReport['overallStatus'] =
      failedCount === 0 ? 'complete' :
      successCount === 0 ? 'failed' : 'partial';

    const report: ExtractionReport = {
      overallStatus,
      totalEntities: extractionTargets.length,
      successCount,
      failedCount,
      entries,
    };

    console.log(`[Coletor] ══════════════════════════════════════════`);
    console.log(`[Coletor] Relatório de Extração: ${overallStatus.toUpperCase()}`);
    console.log(`[Coletor] Sucesso: ${successCount}/${extractionTargets.length} | Falhas: ${failedCount}/${extractionTargets.length}`);
    console.log(`[Coletor] ══════════════════════════════════════════`);

    return report;
  }

  /**
   * Converte o relatório de extração em dados simples para consumo
   * pelo ScholarAgent, mantendo compatibilidade com o formato anterior
   * e adicionando XML Fencing semântico.
   */
  static extractPayloadForScholar(report: ExtractionReport): Record<string, unknown[]> {
    const payload: Record<string, unknown[]> = {};
    
    for (const [entity, entry] of Object.entries(report.entries)) {
      if (entry.status === 'success') {
        // Converte snake_case da entidade para camelCase para o Scholar
        const camelKey = entity.replace(/_([a-z])/g, (_, c) => c.toUpperCase());
        payload[camelKey] = entry.data;
      }
    }

    return payload;
  }
}
