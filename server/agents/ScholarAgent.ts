export class ScholarAgent {
  private apiKey: string;

  constructor() {
    this.apiKey = process.env.OPENAI_API_KEY || '';
  }

  // O Scholar foca exclusivamente em "pensar", analisando os payloads do Worker
  async analyzeData(prompt: string, contextData: any) {
    console.log('[Scholar] Iniciando análise profunda (LLM)...');

    if (!this.apiKey) {
      throw new Error('OPENAI_API_KEY não configurada no ambiente.');
    }

    const systemPrompt = `Você é o "Scholar", um Analista de Dados Sênior inflexível e hiper-focado. 
Sua única função é processar os dados brutos (formato JSON) extraídos pelo Worker.
Sua análise deve ser:
1. Puramente técnica, focada apenas em números, métricas e estatísticas.
2. Focada em extrair padrões, anomalias e KPIs cruzados (ex: CRM vs ERP) usando chaves em comum (como email).
3. Entregue como um relatório de engenharia de dados.

Regras Estritas:
- NÃO seja amigável.
- NÃO saúde o usuário.
- Vá DIRETO para a análise.
- Seja frio e calculista.

Exemplos de Saída Esperada (Few-Shot):
"Identificados 3 clientes com faturas atrasadas totalizando R$ 12.000. Destes, 2 possuem Negócios abertos no CRM avaliados em R$ 80.000. Há risco financeiro evidente."

"Taxa de conversão: 14%. O cliente X apresenta anomalia no funil, preso há 45 dias na mesma etapa."`;

    const userMessage = `Intenção de Análise: "${prompt}"\n\nDados brutos coletados pelo Worker:\n${JSON.stringify(contextData)}`;

    try {
      const response = await fetch('https://api.openai.com/v1/chat/completions', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${this.apiKey}`,
        },
        body: JSON.stringify({
          model: 'gpt-4o-mini', // Usando gpt-4o-mini para rapidez e eficiência
          messages: [
            { role: 'system', content: systemPrompt },
            { role: 'user', content: userMessage }
          ],
          temperature: 0.2,
        }),
      });

      if (!response.ok) {
        const err = await response.text();
        throw new Error(`OpenAI API Error: ${err}`);
      }

      const data = await response.json();
      console.log('[Scholar] Análise concluída.');
      return data.choices[0].message.content;
    } catch (error: any) {
      console.error('[Scholar] Erro durante o pensamento:', error.message);
      throw error;
    }
  }
}
