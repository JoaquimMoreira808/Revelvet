import { Database } from 'bun:sqlite';
import { WorkerAgent } from './WorkerAgent';
import { ScholarAgent } from './ScholarAgent';

export type AgentStatus = 'idle' | 'leader_thinking' | 'worker_fetching' | 'scholar_analyzing' | 'leader_formatting' | 'done' | 'error';

interface ExecutionPlan {
  type: 'direct' | 'analyze';
  response?: string;
  intent?: string;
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

  // O Leader entende o pedido, orquestra o Worker e o Scholar,
  // e devolve a resposta. Por enquanto, ignoramos a persistência.
  async processRequest(prompt: string, onStatusChange: (status: AgentStatus, message?: string) => void) {
    try {
      console.log('[Leader] Recebeu o prompt:', prompt);
      
      // Passo 1: O Leader avalia a intenção (Router)
      onStatusChange('leader_thinking', 'Analisando a intenção do usuário...');
      const plan = await this.determineExecutionPlan(prompt);

      // Cenário A: Não precisa de dados (Ex: "Olá", "Tudo bem?")
      if (plan.type === 'direct') {
        console.log('[Leader] Roteamento: Resposta Direta.');
        onStatusChange('done', plan.response || 'Como posso ajudar?');
        return;
      }

      // Cenário B: Precisa de dados, aciona a esteira
      console.log('[Leader] Roteamento: Análise Profunda solicitada.');
      
      // Passo 2: O Worker extrai dados
      onStatusChange('worker_fetching', 'Buscando dados em CRM e ERP via integrações unificadas...');
      const rawData = await this.worker.fetchData();
      
      // Passo 3: O Scholar analisa
      onStatusChange('scholar_analyzing', 'Analisando métricas e gerando insights profundos...');
      const analysisResult = await this.scholar.analyzeData(plan.intent || prompt, rawData);

      // Passo 4: O Leader formata a resposta final (Chamada LLM)
      onStatusChange('leader_formatting', 'Formatando resposta executiva e humanizada...');
      const finalMessage = await this.formatResponse(prompt, analysisResult);

      console.log('[Leader] Fluxo concluído.');
      onStatusChange('done', finalMessage);

    } catch (error: any) {
      console.error('[Leader] Erro na orquestração:', error.message);
      onStatusChange('error', error.message);
    }
  }

  // Cérebro de Roteamento Dinâmico
  private async determineExecutionPlan(userPrompt: string): Promise<ExecutionPlan> {
    const apiKey = process.env.OPENAI_API_KEY;
    if (!apiKey) throw new Error('OPENAI_API_KEY não configurada.');

    const systemPrompt = `Você é o "Leader", o roteador principal do Cérebro Faceless.
Sua função é classificar a intenção do usuário e decidir a rota de execução. Retorne EXCLUSIVAMENTE um JSON válido.

Se a mensagem for uma saudação, conversa casual, ou não exigir dados de CRM/ERP, retorne:
{"type": "direct", "response": "Sua resposta humana e SUPER DIRETA"}

Se a mensagem exigir análise de negócios, clientes, métricas, pagamentos ou cruzamento de dados, retorne:
{"type": "analyze", "intent": "A pergunta otimizada para o analista de dados"}

Exemplos (Few-Shot):
User: "Olá, tudo bem?"
Assistant: {"type": "direct", "response": "Olá! Tudo ótimo. Como posso ajudar com suas integrações hoje?"}

User: "Quais negócios estão fechados e como estão os pagamentos?"
Assistant: {"type": "analyze", "intent": "Identifique negócios ganhos no CRM e cruze com o status de pagamentos desses clientes no ERP."}`;

    const response = await fetch('https://api.openai.com/v1/chat/completions', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'Authorization': `Bearer ${apiKey}`,
      },
      body: JSON.stringify({
        model: 'gpt-4o-mini',
        messages: [
          { role: 'system', content: systemPrompt },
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

  // O Leader usa sua própria inteligência para conversar com o cliente organicamente
  private async formatResponse(originalPrompt: string, scholarAnalysis: string): Promise<string> {
    const apiKey = process.env.OPENAI_API_KEY;
    if (!apiKey) throw new Error('OPENAI_API_KEY não configurada no ambiente.');

    const systemPrompt = `Você é o "Leader", a interface central orgânica e simpática do Cérebro Faceless.
Sua missão é ler o relatório denso do agente "Scholar" e entregá-lo de forma humana, porém SUPER DIRETA E CONCISA.
Regras:
1. Vá direto ao ponto. Sem enrolação.
2. Seja humano e amigável, mas corte palavras inúteis.
3. Não use jargões robóticos.
4. Responda em no máximo 1 ou 2 parágrafos curtos.

Exemplos (Few-Shot):
Scholar: "A análise indica 20% de churn e 3 deals estagnados com valor total de R$50k."
Leader: "Notamos que 3 negociações (somando R$ 50 mil) estão paradas e o churn bateu 20%. Quer que eu detalhe os clientes afetados? 📊"

Scholar: "Cliente Mariana Araújo possui 1 Deal de R$150.000 em apresentação e nenhum pagamento pendente."
Leader: "A Mariana Araújo tem um negócio promissor de R$ 150 mil na fase de apresentação e o financeiro dela está impecável (sem pendências). Excelente momento para fechamento! 🚀"`;

    const userMessage = `Pergunta do Usuário: "${originalPrompt}"\n\nRelatório Frio do Scholar:\n${scholarAnalysis}\n\nEscreva a resposta final DIRETA e CONCISA.`;

    const response = await fetch('https://api.openai.com/v1/chat/completions', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'Authorization': `Bearer ${apiKey}`,
      },
      body: JSON.stringify({
        model: 'gpt-4o-mini',
        messages: [
          { role: 'system', content: systemPrompt },
          { role: 'user', content: userMessage }
        ],
        temperature: 0.7, // Leader is more creative and human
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
