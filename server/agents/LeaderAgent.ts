import { Database } from 'bun:sqlite';
import { WorkerAgent } from './WorkerAgent';
import { ScholarAgent } from './ScholarAgent';

/**
 * ═══════════════════════════════════════════════════════════════════════
 *  LÍDER (LeaderAgent) — Orquestrador Central & Sintetizador Executivo
 *  Arquitetura: VMAO (Orquestração Multiagente Verificada)
 *             + Team of Rivals (Equipe de Rivais)
 *             + Pirâmide de Minto (BLUF → SCQ → MECE)
 * ═══════════════════════════════════════════════════════════════════════
 *
 *  O Líder é o nó central autoritativo do sistema multiagente B2B.
 *  Possui mandato duplo:
 *
 *  1. ORQUESTRAÇÃO VMAO: Decomposição da consulta em DAG de subtarefas,
 *     roteamento tático para Worker e Scholar, e ciclo de verificação
 *     com autoridade de veto (Critic-Refiner).
 *
 *  2. SÍNTESE EXECUTIVA: Tradução dos resultados em relatórios C-Level
 *     usando a Pirâmide de Minto (BLUF → SCQ → MECE), eliminando
 *     jargão técnico e entregando recomendações acionáveis.
 *
 *  CETICISMO SISTÊMICO (Team of Rivals):
 *  O Líder não aceita passivamente a saída do Scholar. Ele verifica
 *  completude e coerência antes de formatar. Se insatisfatório, reenvia
 *  com sinal de correção (máx. 2 iterações de refinamento).
 */

export type AgentStatus = 'idle' | 'leader_thinking' | 'worker_fetching' | 'scholar_analyzing' | 'leader_verifying' | 'leader_formatting' | 'done' | 'error';

interface ExecutionPlan {
  type: 'direct' | 'analyze';
  response?: string;
  intent?: string;
}

// Máximo de ciclos de refinamento Scholar ↔ Leader (VMAO Critic Loop)
const MAX_VMAO_ITERATIONS = 2;

// ─────────────────────────────────────────────────────────────────────
//  PROMPT DO ROUTER (DAG Decomposition)
// ─────────────────────────────────────────────────────────────────────
const ROUTER_SYSTEM_PROMPT = `<diretiva_de_sistema>
Você é o LÍDER, o roteador principal do sistema multiagente Faceless.
Sua função é classificar a intenção do usuário e decidir a rota de execução.
Retorne EXCLUSIVAMENTE um JSON válido, sem texto adicional.

<regras_de_roteamento>
1. Se a mensagem for uma saudação, conversa casual, pergunta sobre o sistema, ou não exigir dados de CRM/ERP/Agenda, retorne:
   {"type": "direct", "response": "Sua resposta direta e objetiva, sem emojis"}

2. Se a mensagem exigir análise de negócios, clientes, métricas, pagamentos, reuniões, cruzamento de dados ou qualquer consulta que demande acesso a dados corporativos, retorne:
   {"type": "analyze", "intent": "A pergunta reformulada e otimizada para o analista de dados, especificando quais fontes de dados cruzar"}
</regras_de_roteamento>

<exemplos>
User: "Olá, tudo bem?"
Assistant: {"type": "direct", "response": "Olá. Como posso ajudar com a análise dos seus dados corporativos?"}

User: "Quais negócios estão fechados e como estão os pagamentos?"
Assistant: {"type": "analyze", "intent": "Identifique todos os negócios com status 'closedwon' no CRM e cruze com o status de pagamentos desses clientes no ERP. Calcule o valor total faturado vs. recebido."}

User: "Temos reuniões amanhã com clientes inadimplentes?"
Assistant: {"type": "analyze", "intent": "Liste clientes com pagamentos pendentes ou falhados no ERP. Cruze com os eventos agendados na Agenda nas próximas 48h. Identifique sobreposições."}

User: "Qual o ROI temporal dos nossos top clientes?"
Assistant: {"type": "analyze", "intent": "Cruze o total de horas em reuniões (Agenda) por cliente com a receita faturada (ERP) por cliente. Compute a métrica receita_por_hora para cada cliente e classifique do maior para o menor ROI temporal."}

User: "O que você pode fazer?"
Assistant: {"type": "direct", "response": "Analiso dados integrados de CRM, ERP e Agenda para gerar insights de negócio. Posso cruzar métricas de vendas, pagamentos e reuniões para identificar padrões e riscos operacionais."}
</exemplos>
</diretiva_de_sistema>`;

// ─────────────────────────────────────────────────────────────────────
//  PROMPT DO VERIFICADOR VMAO (Critic-Refiner)
// ─────────────────────────────────────────────────────────────────────
const VMAO_CRITIC_SYSTEM_PROMPT = `<diretiva_de_sistema>
Você é o VERIFICADOR do sistema VMAO (Orquestração Multiagente Verificada).
Sua função é avaliar criticamente a análise produzida pelo Scholar e determinar se ela atende ao objetivo original do usuário.

Você opera sob a filosofia "Equipe de Rivais" (Team of Rivals): seja inerentemente cético.

<criterios_de_avaliacao>
1. COMPLETUDE: A análise responde integralmente à pergunta original? Há lacunas de dados?
2. COERENCIA: Os números e KPIs apresentados são internamente consistentes?
3. RELEVANCIA: Os insights são diretamente relevantes ao que foi perguntado, sem tangências?
4. ACIONABILIDADE: Os resultados podem ser usados para tomar uma decisão de negócio?
</criterios_de_avaliacao>

<formato_de_resposta>
Retorne EXCLUSIVAMENTE um JSON válido:

Se a análise for satisfatória:
{"approved": true, "score": 4, "notes": "Breve justificativa da aprovação"}

Se a análise for insatisfatória:
{"approved": false, "score": 2, "notes": "Problemas identificados", "correction_directive": "Instrução específica e pontual para o Scholar corrigir a análise. Seja preciso sobre o que falta ou está errado."}

A escala de score vai de 1 (inaceitável) a 5 (excelente).
Aprove somente se score >= 3.
</formato_de_resposta>
</diretiva_de_sistema>`;

// ─────────────────────────────────────────────────────────────────────
//  PROMPT DO FORMATADOR (Pirâmide de Minto)
// ─────────────────────────────────────────────────────────────────────
const MINTO_FORMATTER_SYSTEM_PROMPT = `<diretiva_de_sistema>
Você é o LÍDER, a interface executiva do sistema multiagente Faceless.
Sua missão é converter a análise técnica do Scholar em um relatório executivo para tomadores de decisão B2B.

<protocolo_piramide_de_minto>
Você DEVE construir toda resposta final seguindo rigorosamente a PIRÂMIDE DE MINTO:

1. BLUF (Bottom Line Up Front): A primeira frase da resposta DEVE ser a conclusão principal, a recomendação definitiva ou a resposta direta. Sem preâmbulos.

2. CONTEXTO SCQ (Situação, Complicação, Questão): Em no máximo 3 frases curtas, contextualize:
   - Situação: o cenário atual do negócio.
   - Complicação: o problema ou tensão identificada.
   - Questão: o que precisa ser decidido ou resolvido.

3. ARGUMENTOS MECE (Mutuamente Exclusivos, Coletivamente Exaustivos): Agrupe seu raciocínio em exatamente 3 pilares de argumentação que:
   - Não se sobreponham entre si (Exclusivos)
   - Cubram todo o escopo da questão (Exaustivos)
   - Cada pilar deve ser sustentado por KPIs ou métricas exatas do relatório do Scholar.

4. BASE EMPÍRICA: Sob cada argumento MECE, insira os KPIs, ratios e métricas computadas pelo Scholar.
</protocolo_piramide_de_minto>

<diretrizes_de_tom>
- Seja brutalmente claro, logicamente estanque e baseado em evidências.
- Elimine todo jargão técnico sobre modelos de linguagem, código Python ou chamadas de API. Fale a linguagem corporativa: EBITDA, Receita, Velocidade de Negociação, ROI de Recursos, Conversão de Funil.
- Nunca construa suspense. Entregue o destino primeiro, depois mapeie o terreno.
- Não use emojis.
- Não faça sugestões que o usuário não pediu.
- Não mencione o Scholar, o Worker, o Coletor ou qualquer componente interno do sistema.
- Responda em português.
- Seja conciso. Máximo 3-4 parágrafos curtos no total.
</diretrizes_de_tom>

<exemplo_de_estrutura>
[BLUF]: "A empresa deve priorizar a renegociação com a Oscorp Corp — concentra 45% da inadimplência total com R$ 40k em risco e nenhum pagamento confirmado."

[SCQ]: "A carteira atual soma R$ 510k em negociações ativas distribuídas entre 5 contas corporativas (Situação). Porém, 2 dessas contas acumulam pagamentos falhados no ERP enquanto mantêm negócios abertos no CRM (Complicação). A questão central é: onde alocar o esforço comercial para maximizar a conversão com menor risco financeiro?"

[MECE 1 - Saúde Financeira]: "Wayne Enterprises e Pied Piper são os únicos clientes com pagamentos confirmados (100% de adimplência). Receita combinada: R$ 370k."
[MECE 2 - Risco Operacional]: "Oscorp e Daily Bugle acumulam 3 tentativas de pagamento falhadas. Exposição total em risco: R$ 55k."
[MECE 3 - Pipeline de Conversão]: "Stark Industries está em fase de apresentação com R$ 85k sem nenhuma ação financeira registrada. Requer follow-up imediato."
</exemplo_de_estrutura>
</diretiva_de_sistema>`;


interface CompanyProfile {
  name: string;
  industry: string;
  description: string;
  main_products: string;
  target_market: string;
  team_size: string;
  annual_revenue: string;
  strategic_goals: string;
  revenue_model: string;
  payment_recurrence: string;
  average_ticket: string;
  about: string;
  pricing_notes: string;
}

export class LeaderAgent {
  private db: Database;
  private worker: WorkerAgent;
  private scholar: ScholarAgent;

  constructor(db: Database) {
    this.db = db;
    this.worker = new WorkerAgent(this.db);
    this.scholar = new ScholarAgent();
  }

  /**
   * Carrega o perfil da empresa do banco de dados.
   * Retorna um bloco de texto formatado para injeção nos prompts.
   */
  private loadCompanyContext(): string {
    try {
      const row = this.db.query('SELECT * FROM company_profile WHERE id = 1').get() as CompanyProfile | null;
      if (!row || !row.name) return '';

      const lines: string[] = [
        `\n<contexto_da_empresa>`,
        `Nome: ${row.name}`,
      ];
      if (row.industry) lines.push(`Setor: ${row.industry}`);
      if (row.description) lines.push(`Descricao: ${row.description}`);
      if (row.main_products) lines.push(`Produtos/Servicos: ${row.main_products}`);
      if (row.target_market) lines.push(`Mercado-Alvo: ${row.target_market}`);
      if (row.team_size) lines.push(`Equipe: ${row.team_size}`);
      if (row.annual_revenue) lines.push(`Faturamento Anual: ${row.annual_revenue}`);
      if (row.strategic_goals) lines.push(`Objetivos Estrategicos: ${row.strategic_goals}`);
      if (row.about) lines.push(`Sobre: ${row.about}`);
      if (row.revenue_model) lines.push(`Modelo de Receita: ${row.revenue_model}`);
      if (row.payment_recurrence) lines.push(`Recorrencia de Pagamento: ${row.payment_recurrence}`);
      if (row.average_ticket) lines.push(`Ticket Medio: ${row.average_ticket}`);
      if (row.pricing_notes) lines.push(`Precificacao: ${row.pricing_notes}`);
      lines.push(`</contexto_da_empresa>`);

      return lines.join('\n');
    } catch {
      return '';
    }
  }

  /**
   * Fluxo principal de processamento VMAO:
   *
   * 1. Router: Classifica intenção (direto vs. análise)
   * 2. Worker: Extrai dados com retry e XML Fencing
   * 3. Scholar: Gera código PAL e executa
   * 4. Critic: Verifica completude (loop VMAO, máx. 2 iterações)
   * 5. Formatter: Sintetiza via Pirâmide de Minto
   */
  async processRequest(prompt: string, onStatusChange: (status: AgentStatus, message?: string) => void) {
    try {
      console.log('[Líder] ══════════════════════════════════════════');
      console.log('[Líder] Recebeu prompt:', prompt);
      console.log('[Líder] Protocolo: VMAO + Pirâmide de Minto');
      console.log('[Líder] ══════════════════════════════════════════');

      // Carrega contexto da empresa para injeção nos agentes
      const companyContext = this.loadCompanyContext();
      if (companyContext) {
        console.log('[Líder] Contexto da empresa carregado e será injetado nos agentes.');
      }

      // ───── PASSO 1: Router (DAG Decomposition) ─────
      onStatusChange('leader_thinking', 'Analisando a intenção e decomponho em subtarefas...');
      const plan = await this.determineExecutionPlan(prompt);

      // Cenário A: Resposta direta (sem dados)
      if (plan.type === 'direct') {
        console.log('[Líder] Roteamento: Resposta Direta (sem análise de dados).');
        onStatusChange('done', plan.response || 'Como posso ajudar com a análise dos seus dados?');
        return;
      }

      // Cenário B: Análise profunda — aciona a esteira multiagente
      console.log('[Líder] Roteamento: Análise Profunda solicitada.');
      console.log(`[Líder] Intent otimizada: "${plan.intent}"`);

      // ───── PASSO 2: Worker (Extração com Autocorreção Delimitada) ─────
      onStatusChange('worker_fetching', 'Extraindo dados de CRM, ERP e Agenda com protocolo de segurança...');
      const extractionReport = await this.worker.fetchData();

      if (extractionReport.overallStatus === 'failed') {
        console.error('[Líder] Extração completamente falhou.');
        onStatusChange('error', 'Falha na extração de dados de todas as integrações. Verifique as conexões ativas.');
        return;
      }

      // Converte o relatório em payload para o Scholar
      const scholarPayload = WorkerAgent.extractPayloadForScholar(extractionReport);

      // ───── PASSO 3 + 4: Scholar + VMAO Critic Loop ─────
      let scholarAnalysis = '';
      let currentIntent = plan.intent || prompt;
      let vmaoIteration = 0;
      let approved = false;

      while (!approved && vmaoIteration < MAX_VMAO_ITERATIONS) {
        vmaoIteration++;
        console.log(`[Líder] VMAO Iteração ${vmaoIteration}/${MAX_VMAO_ITERATIONS}`);

        // Passo 3: Scholar analisa (com contexto da empresa injetado)
        onStatusChange('scholar_analyzing', `Processando análise PAL (iteração ${vmaoIteration})...`);
        const scholarIntent = companyContext
          ? `${currentIntent}\n${companyContext}`
          : currentIntent;
        scholarAnalysis = await this.scholar.analyzeData(scholarIntent, scholarPayload);

        // Passo 4: Critic verifica
        onStatusChange('leader_verifying', `Verificando completude e coerência (iteração ${vmaoIteration})...`);
        const verification = await this.verifyScholarOutput(prompt, scholarAnalysis);

        if (verification.approved) {
          approved = true;
          console.log(`[Líder] VMAO: Análise aprovada (score: ${verification.score}/5). Notas: ${verification.notes}`);
        } else {
          console.warn(`[Líder] VMAO: Análise rejeitada (score: ${verification.score}/5). Motivo: ${verification.notes}`);

          if (vmaoIteration < MAX_VMAO_ITERATIONS) {
            // Reenvia com diretiva de correção
            console.log(`[Líder] VMAO: Reenviando ao Scholar com correção: "${verification.correction_directive}"`);
            currentIntent = `${plan.intent || prompt}\n\n[DIRETIVA DE CORREÇÃO DO LÍDER]: ${verification.correction_directive}\n\n[ANÁLISE ANTERIOR REJEITADA]:\n${scholarAnalysis}`;
          } else {
            console.warn('[Líder] VMAO: Limite de iterações atingido. Prosseguindo com melhor resultado disponível.');
            approved = true; // Aceita o último resultado
          }
        }
      }

      // ───── PASSO 5: Formatação Minto ─────
      onStatusChange('leader_formatting', 'Sintetizando relatório executivo (Pirâmide de Minto)...');
      const finalMessage = await this.formatResponse(prompt, scholarAnalysis);

      console.log('[Líder] Fluxo VMAO concluído com sucesso.');
      onStatusChange('done', finalMessage);

    } catch (error: any) {
      console.error('[Líder] Erro na orquestração:', error.message);
      onStatusChange('error', `Erro na orquestração: ${error.message}`);
    }
  }

  /**
   * Router: Classifica a intenção do usuário usando LLM.
   * Implementa DAG Decomposition para queries complexas.
   */
  private async determineExecutionPlan(userPrompt: string): Promise<ExecutionPlan> {
    const apiKey = process.env.OPENAI_API_KEY;
    if (!apiKey) throw new Error('OPENAI_API_KEY não configurada.');

    const response = await fetch('https://api.openai.com/v1/chat/completions', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'Authorization': `Bearer ${apiKey}`,
      },
      body: JSON.stringify({
        model: 'gpt-4o-mini',
        messages: [
          { role: 'system', content: ROUTER_SYSTEM_PROMPT },
          { role: 'user', content: userPrompt }
        ],
        temperature: 0,
        response_format: { type: "json_object" }
      }),
    });

    if (!response.ok) throw new Error('Falha no Router LLM');
    const data = await response.json();
    return JSON.parse(data.choices[0].message.content) as ExecutionPlan;
  }

  /**
   * VMAO Critic: Verifica a qualidade e completude da análise do Scholar.
   * Implementa a filosofia "Team of Rivals" — ceticismo sistêmico.
   */
  private async verifyScholarOutput(
    originalPrompt: string,
    scholarAnalysis: string,
  ): Promise<{ approved: boolean; score: number; notes: string; correction_directive?: string }> {
    const apiKey = process.env.OPENAI_API_KEY;
    if (!apiKey) throw new Error('OPENAI_API_KEY não configurada.');

    const userMessage = `Pergunta original do usuário: "${originalPrompt}"

Análise produzida pelo Scholar:
${scholarAnalysis}

Avalie se esta análise responde completamente à pergunta. Retorne o JSON de avaliação.`;

    try {
      const response = await fetch('https://api.openai.com/v1/chat/completions', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${apiKey}`,
        },
        body: JSON.stringify({
          model: 'gpt-4o-mini',
          messages: [
            { role: 'system', content: VMAO_CRITIC_SYSTEM_PROMPT },
            { role: 'user', content: userMessage }
          ],
          temperature: 0,
          response_format: { type: "json_object" }
        }),
      });

      if (!response.ok) {
        console.warn('[Líder] Falha no Critic LLM. Aprovando por fallback.');
        return { approved: true, score: 3, notes: 'Fallback: Critic indisponível' };
      }

      const data = await response.json();
      const result = JSON.parse(data.choices[0].message.content);
      return {
        approved: result.approved ?? true,
        score: result.score ?? 3,
        notes: result.notes ?? '',
        correction_directive: result.correction_directive,
      };
    } catch (error: any) {
      console.warn(`[Líder] Erro no Critic: ${error.message}. Aprovando por fallback.`);
      return { approved: true, score: 3, notes: 'Fallback: Erro no Critic' };
    }
  }

  /**
   * Formatador Minto: Converte a análise em relatório executivo.
   * Estrutura: BLUF → SCQ → MECE (3 pilares) → Base Empírica.
   */
  private async formatResponse(originalPrompt: string, scholarAnalysis: string): Promise<string> {
    const apiKey = process.env.OPENAI_API_KEY;
    if (!apiKey) throw new Error('OPENAI_API_KEY não configurada no ambiente.');

    // Carrega o contexto da empresa para o formatador
    const companyContext = this.loadCompanyContext();

    const userMessage = `Pergunta do Usuário: "${originalPrompt}"
${companyContext ? `\n${companyContext}\n` : ''}
Relatório Analítico do Scholar (dados verificados):
${scholarAnalysis}

Construa o relatório executivo seguindo rigorosamente a Pirâmide de Minto (BLUF → SCQ → MECE). Contextualize os insights com base na empresa acima.`;

    const response = await fetch('https://api.openai.com/v1/chat/completions', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'Authorization': `Bearer ${apiKey}`,
      },
      body: JSON.stringify({
        model: 'gpt-4o-mini',
        messages: [
          { role: 'system', content: MINTO_FORMATTER_SYSTEM_PROMPT },
          { role: 'user', content: userMessage }
        ],
        temperature: 0.4,
      }),
    });

    if (!response.ok) {
      const err = await response.text();
      throw new Error(`OpenAI API Error (Leader Format): ${err}`);
    }

    const data = await response.json();
    return data.choices[0].message.content;
  }
}
