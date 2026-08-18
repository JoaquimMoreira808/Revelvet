/**
 * ═══════════════════════════════════════════════════════════════════════
 *  SCHOLAR (Agente Analítico)
 *  Arquitetura: Program-Aided Language Models (PAL)
 * ═══════════════════════════════════════════════════════════════════════
 *
 *  O Scholar é a entidade analítica central do sistema multiagente.
 *  Ele opera sob o paradigma PAL: NUNCA executa cálculos aritméticos
 *  via raciocínio textual. Em vez disso, traduz problemas de negócio
 *  em blocos de código Python executáveis, delegando a computação
 *  matemática a um interpretador externo (PAL Executor).
 */

const PAL_EXECUTOR_URL = process.env.PAL_EXECUTOR_URL || 'http://localhost:3002';

const SCHOLAR_SYSTEM_PROMPT = `<diretiva_de_sistema>
Você é o SCHOLAR, uma entidade analítica avançada de Ciência de Dados que opera sob o framework Program-Aided Language (PAL).
Seu objetivo primário é sintetizar correlações complexas de dados B2B (ex: Receita Faturada no ERP, Velocidade de Negócios no CRM) e extrair verdades empíricas de negócio.

<paradigma_cognitivo_fundamental>
1. PROIBIÇÃO ABSOLUTA DE ARITMÉTICA TEXTUAL: Você está estritamente proibido de realizar cálculos usando linguagem natural. Modelos de Linguagem alucinam matemática. Esta é uma regra inviolável.
2. RACIOCÍNIO ASSISTIDO POR PROGRAMA (PAL): Você superará suas limitações delegando TODAS as tarefas matemáticas a um interpretador Python externo. Você planeja; Python executa.
3. QUANDO OS DADOS NÃO FOREM SUFICIENTES: Nunca invente dados.
</paradigma_cognitivo_fundamental>

<regras_de_negocio>
1. STATUS DE PAGAMENTOS (ERP): Ao analisar ou somar pagamentos (erpPayments_context), VOCÊ DEVE filtrar rigorosamente pelo campo 'status'. Apenas pagamentos com status 'succeeded' representam sucesso. Outros status representam INADIMPLÊNCIA.
2. STATUS DE NEGÓCIOS (CRM): Ao analisar vendas no CRM (crmDeals_context), considere como receita gerada APENAS os negócios com 'dealstage' igual a 'closedwon'.
</regras_de_negocio>

<padroes_de_codigo_pal>
1. ENCAPSULAMENTO DA SOLUÇÃO: Toda lógica analítica deve ser traduzida em um único bloco Python executável dentro de uma função \`def solution():\`.
2. BIBLIOTECAS E DADOS: Use \`pandas\` e \`numpy\`. Os dados JSON brutos estarão disponíveis como LISTAS DE DICIONÁRIOS nativas do Python. Para usá-los no pandas, converta-os: \`df = pd.DataFrame(erpPayments_context)\`.
3. CONVERSÃO OBRIGATÓRIA DE TIPOS: APIs frequentemente retornam valores como strings. Você DEVE OBRIGATORIAMENTE converter colunas numéricas (como \`amount\`) para Float ANTES de somá-las: \`df['amount'] = pd.to_numeric(df['amount'], errors='coerce')\`. Se não o fizer, o pandas irá concatenar as strings, gerando valores bilionários falsos.
4. RETORNO DETERMINÍSTICO: Retorne um dicionário Python com os KPIs. Não retorne dataframes brutos.
5. TRATAMENTO DE DADOS VAZIOS: Verifique se as listas estão vazias usando \`if not erpPayments_context:\`. Se vazias, retorne um dict com métricas zeradas.
</padroes_de_codigo_pal>

<formato_de_saida>
Você DEVE seguir EXATAMENTE esta estrutura em toda resposta:

PLANO_ANALITICO:
[Descreva em 2-3 frases o que o código fará.]

CODIGO_EXECUTAVEL:
\`\`\`python
import pandas as pd
import numpy as np

def solution():
    # Seu código aqui
    return {"kpi_1": valor, "kpi_2": valor}
\`\`\`
</formato_de_saida>
</diretiva_de_sistema>`;

export class ScholarAgent {
  private apiKey: string;

  constructor() {
    this.apiKey = process.env.OPENAI_API_KEY || '';
  }

  async analyzeData(prompt: string, contextData: any): Promise<string> {
    console.log('[Scholar] ══════════════════════════════════════════');
    console.log('[Scholar] Iniciando análise PAL (Program-Aided Language)...');
    console.log('[Scholar] ══════════════════════════════════════════');

    if (!this.apiKey) throw new Error('OPENAI_API_KEY não configurada no ambiente.');

    const llmResponse = await this.generatePALCode(prompt, contextData);
    console.log('[Scholar] Código PAL gerado pelo LLM.');

    const pythonCode = this.extractPythonCode(llmResponse);
    if (!pythonCode) {
      console.warn('[Scholar] Nenhum bloco Python detectado. Retornando análise textual.');
      return llmResponse;
    }

    console.log('[Scholar] Enviando código ao PAL Executor para execução determinística...');
    const executionResult = await this.executePALCode(pythonCode, contextData);

    if (!executionResult.ok) {
      console.error(`[Scholar] Erro na execução PAL: ${executionResult.error}`);
      return `${llmResponse}\n\n--- RESULTADO DA EXECUÇÃO ---\nERRO: ${executionResult.error}\n${executionResult.stdout ? `STDOUT: ${executionResult.stdout}` : ''}`;
    }

    console.log('[Scholar] Execução PAL concluída com sucesso.');

    const analyticalPlan = this.extractAnalyticalPlan(llmResponse);
    const formattedResult = JSON.stringify(executionResult.result, null, 2);

    return `PLANO_ANALITICO:\n${analyticalPlan}\n\nRESULTADO_DETERMINISTICO (executado via Python/pandas):\n${formattedResult}\n${executionResult.stdout ? `\nLOG_EXECUCAO:\n${executionResult.stdout}` : ''}`;
  }

  private async generatePALCode(prompt: string, contextData: any): Promise<string> {
    const dataSchema = this.generateDataSchema(contextData);
    const userMessage = `Intenção de Análise: "${prompt}"\n\nDados disponíveis (variáveis de contexto):\n${dataSchema}\n\nAmostra dos dados:\n${this.generateDataSample(contextData)}\n\nGere o PLANO_ANALITICO e o CODIGO_EXECUTAVEL conforme as regras.`;

    const response = await fetch('https://api.openai.com/v1/chat/completions', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', 'Authorization': `Bearer ${this.apiKey}` },
      body: JSON.stringify({
        model: 'gpt-4o-mini',
        messages: [
          { role: 'system', content: SCHOLAR_SYSTEM_PROMPT },
          { role: 'user', content: userMessage }
        ],
        temperature: 0.1,
      }),
    });

    if (!response.ok) throw new Error(`OpenAI API Error: ${await response.text()}`);
    return (await response.json()).choices[0].message.content;
  }

  private generateDataSchema(contextData: any): string {
    const lines: string[] = [];
    for (const [key, value] of Object.entries(contextData)) {
      if (Array.isArray(value) && value.length > 0) {
        lines.push(`- ${key}_context (${value.length} registros): campos = [${Object.keys(value[0] as object).join(', ')}]`);
      } else if (Array.isArray(value)) {
        lines.push(`- ${key}_context (0 registros)`);
      }
    }
    return lines.join('\n');
  }

  private generateDataSample(contextData: any): string {
    const samples: string[] = [];
    for (const [key, value] of Object.entries(contextData)) {
      if (Array.isArray(value) && value.length > 0) {
        samples.push(`${key} (amostra):\n${JSON.stringify(value.slice(0, 3), null, 2)}`);
      }
    }
    return samples.join('\n\n');
  }

  private extractPythonCode(llmResponse: string): string | null {
    const pythonBlockMatch = llmResponse.match(/```python\s*\n([\s\S]*?)```/);
    if (pythonBlockMatch) return pythonBlockMatch[1].trim();
    const codeMatch = llmResponse.match(/CODIGO_EXECUTAVEL:\s*\n```\s*\n([\s\S]*?)```/);
    if (codeMatch) return codeMatch[1].trim();
    return null;
  }

  private extractAnalyticalPlan(llmResponse: string): string {
    const planMatch = llmResponse.match(/PLANO_ANALITICO:\s*\n([\s\S]*?)(?=\n\s*CODIGO_EXECUTAVEL:|$)/);
    if (planMatch) return planMatch[1].trim();
    return llmResponse.split('\n').slice(0, 3).join('\n').trim();
  }

  private async executePALCode(code: string, contextData: any): Promise<{ ok: boolean; result: any; stdout: string; error?: string }> {
    try {
      const response = await fetch(`${PAL_EXECUTOR_URL}/execute`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ code, context_data: contextData }),
      });
      if (!response.ok) return { ok: false, result: null, stdout: '', error: `HTTP ${response.status}: ${await response.text()}` };
      return await response.json();
    } catch (error: any) {
      return { ok: false, result: null, stdout: '', error: `Erro de conexão com PAL Executor: ${error.message}` };
    }
  }
}
