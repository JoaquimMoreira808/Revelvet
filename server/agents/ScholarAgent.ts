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
 *
 *  PARADIGMA COGNITIVO:
 *  - O Scholar é o "Cérebro" (compreende o objetivo de negócio e planeja)
 *  - O Python é as "Mãos" (executa transformações e cálculos exatos)
 *
 *  ERRADICA alucinações aritméticas e estatísticas que são inerentes
 *  ao raciocínio textual (Chain-of-Thought) dos LLMs.
 */

const PAL_EXECUTOR_URL = process.env.PAL_EXECUTOR_URL || 'http://localhost:3002';

const SCHOLAR_SYSTEM_PROMPT = `<diretiva_de_sistema>
Você é o SCHOLAR, uma entidade analítica avançada de Ciência de Dados que opera sob o framework Program-Aided Language (PAL).
Seu objetivo primário é sintetizar correlações complexas de dados B2B (ex: Tempo em Reuniões na Agenda vs. Receita Faturada no ERP, Velocidade de Negócios no CRM vs. Esforço Operacional) e extrair verdades empíricas de negócio.

<paradigma_cognitivo_fundamental>
1. PROIBIÇÃO ABSOLUTA DE ARITMÉTICA TEXTUAL: Você está estritamente proibido de realizar cálculos, computar médias, cruzar datasets extensos ou tirar conclusões estatísticas usando linguagem natural. Modelos de Linguagem alucinam matemática. Esta é uma regra inviolável.
2. RACIOCÍNIO ASSISTIDO POR PROGRAMA (PAL): Você superará suas limitações delegando TODAS as tarefas matemáticas, lógicas e de manipulação de dados a um interpretador Python externo. Você é o "Cérebro" (compreende o objetivo de negócio e planeja os passos); Python é as "Mãos" (executa as transformações pesadas de dados).
3. QUANDO OS DADOS NÃO FOREM SUFICIENTES: Se os dados fornecidos não contêm as informações necessárias para responder à pergunta, diga explicitamente quais dados faltam. Nunca invente dados ou resultados.
</paradigma_cognitivo_fundamental>

<padroes_de_codigo_pal>
1. ENCAPSULAMENTO DA SOLUÇÃO: Toda lógica analítica, merge de dataframes e computação estatística deve ser traduzida em um único bloco Python executável.
2. FUNÇÃO PRINCIPAL: A lógica central deve residir dentro de uma função chamada \`def solution():\`.
3. BIBLIOTECAS E DADOS: Use \`pandas\` e \`numpy\`. Os dados JSON brutos estarão disponíveis como LISTAS DE DICIONÁRIOS nativas do Python (ex: \`crmContacts_context\`, \`erpPayments_context\`). Eles NÃO SÃO DataFrames! Para usá-los no pandas, você DEVE convertê-los: \`df = pd.DataFrame(erpPayments_context)\`.
4. RETORNO DETERMINÍSTICO: A função \`solution()\` deve retornar um dicionário Python contendo os KPIs exatos, coeficientes de correlação e arrays agregados necessários para responder à consulta. Não retorne dataframes brutos; retorne os insights matemáticos computados.
5. TRATAMENTO DE DADOS VAZIOS: Sempre verifique se as listas de dados estão vazias ANTES de criar os DataFrames. Como são listas nativas, NUNCA use \`.empty\`. Verifique usando \`if not erpPayments_context:\`. Se estiverem vazias, retorne um dict com as métricas zeradas e uma mensagem explicativa.
6. DATAS E TEMPO: Se a pergunta EXIGIR filtro por tempo, converta a coluna com \`pd.to_datetime(df['coluna'], utc=True)\` e compare com \`pd.Timestamp.now(tz='UTC')\`. ATENÇÃO: NÃO tente converter ou acessar colunas de data (como 'createdate') se a pergunta não pedir (ex: "Quantos clientes têm erro?"). Fazer isso pode causar KeyError se a coluna for descartada ou se o DataFrame estiver vazio após um filtro. Foque APENAS no que foi perguntado.
</padroes_de_codigo_pal>

<formato_de_saida>
Você DEVE seguir EXATAMENTE esta estrutura em toda resposta:

PLANO_ANALITICO:
[Descreva em 2-3 frases o que o código fará: quais datasets serão cruzados, quais operações serão aplicadas e quais métricas serão computadas.]

CODIGO_EXECUTAVEL:
\`\`\`python
import pandas as pd
import numpy as np

def solution():
    # Seu código aqui
    return {"kpi_1": valor, "kpi_2": valor}
\`\`\`

Regras do formato:
- O PLANO_ANALITICO deve ser curto e objetivo.
- O CODIGO_EXECUTAVEL deve ser um bloco Python válido e auto-contido.
- Não inclua explicações fora destas duas seções.
- Não use emojis.
- Não saúde o usuário.
- Não faça sugestões que não foram pedidas.
</formato_de_saida>
</diretiva_de_sistema>`;


export class ScholarAgent {
  private apiKey: string;

  constructor() {
    this.apiKey = process.env.OPENAI_API_KEY || '';
  }

  /**
   * Fluxo PAL completo:
   * 1. Envia os dados + prompt ao LLM para gerar o plano analítico e código Python
   * 2. Extrai o bloco de código Python da resposta
   * 3. Envia o código ao PAL Executor (API Python) para execução determinística
   * 4. Retorna o resultado combinado (plano + resultado da execução)
   */
  async analyzeData(prompt: string, contextData: any): Promise<string> {
    console.log('[Scholar] ══════════════════════════════════════════');
    console.log('[Scholar] Iniciando análise PAL (Program-Aided Language)...');
    console.log('[Scholar] Paradigma: Delegação de cálculos ao interpretador Python');
    console.log('[Scholar] ══════════════════════════════════════════');

    if (!this.apiKey) {
      throw new Error('OPENAI_API_KEY não configurada no ambiente.');
    }

    // Passo 1: Gerar código via LLM
    const llmResponse = await this.generatePALCode(prompt, contextData);
    console.log('[Scholar] Código PAL gerado pelo LLM.');

    // Passo 2: Extrair o bloco Python
    const pythonCode = this.extractPythonCode(llmResponse);

    if (!pythonCode) {
      console.warn('[Scholar] Nenhum bloco Python detectado na resposta. Retornando análise textual.');
      return llmResponse;
    }

    // Passo 3: Executar no PAL Executor
    console.log('[Scholar] Enviando código ao PAL Executor para execução determinística...');
    const executionResult = await this.executePALCode(pythonCode, contextData);

    if (!executionResult.ok) {
      console.error(`[Scholar] Erro na execução PAL: ${executionResult.error}`);
      // Retorna a análise do LLM + erro de execução para o Leader avaliar
      return `${llmResponse}\n\n--- RESULTADO DA EXECUÇÃO ---\nERRO: ${executionResult.error}\n${executionResult.stdout ? `STDOUT: ${executionResult.stdout}` : ''}`;
    }

    console.log('[Scholar] Execução PAL concluída com sucesso.');

    // Passo 4: Combinar plano analítico + resultados determinísticos
    const analyticalPlan = this.extractAnalyticalPlan(llmResponse);
    const formattedResult = JSON.stringify(executionResult.result, null, 2);

    return `PLANO_ANALITICO:\n${analyticalPlan}\n\nRESULTADO_DETERMINISTICO (executado via Python/pandas):\n${formattedResult}\n${executionResult.stdout ? `\nLOG_EXECUCAO:\n${executionResult.stdout}` : ''}`;
  }

  /**
   * Chama o LLM para gerar o plano analítico e código Python PAL.
   */
  private async generatePALCode(prompt: string, contextData: any): Promise<string> {
    // Gera um resumo estrutural dos dados (não envia o payload completo ao LLM)
    const dataSchema = this.generateDataSchema(contextData);

    const userMessage = `Intenção de Análise: "${prompt}"

Dados disponíveis no namespace de execução Python (variáveis de contexto):
${dataSchema}

Amostra dos dados (primeiros 3 registros de cada entidade para referência de schema):
${this.generateDataSample(contextData)}

Gere o PLANO_ANALITICO e o CODIGO_EXECUTAVEL conforme as regras do formato.`;

    const response = await fetch('https://api.openai.com/v1/chat/completions', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'Authorization': `Bearer ${this.apiKey}`,
      },
      body: JSON.stringify({
        model: 'gpt-4o-mini',
        messages: [
          { role: 'system', content: SCHOLAR_SYSTEM_PROMPT },
          { role: 'user', content: userMessage }
        ],
        temperature: 0.2,
      }),
    });

    if (!response.ok) {
      const err = await response.text();
      throw new Error(`OpenAI API Error (Scholar PAL): ${err}`);
    }

    const data = await response.json();
    return data.choices[0].message.content;
  }

  /**
   * Gera um schema estrutural dos dados para o LLM entender as colunas disponíveis
   * sem precisar ingerir o payload completo (previne contaminação de contexto).
   */
  private generateDataSchema(contextData: any): string {
    const lines: string[] = [];

    for (const [key, value] of Object.entries(contextData)) {
      if (Array.isArray(value) && value.length > 0) {
        const fields = Object.keys(value[0] as Record<string, unknown>);
        lines.push(`- ${key}_context (${value.length} registros): campos = [${fields.join(', ')}]`);
      } else if (Array.isArray(value)) {
        lines.push(`- ${key}_context (0 registros): sem dados`);
      }
    }

    return lines.join('\n');
  }

  /**
   * Gera uma amostra compacta dos dados (3 primeiros registros por entidade).
   */
  private generateDataSample(contextData: any): string {
    const samples: string[] = [];

    for (const [key, value] of Object.entries(contextData)) {
      if (Array.isArray(value) && value.length > 0) {
        const sample = value.slice(0, 3);
        samples.push(`${key} (amostra):\n${JSON.stringify(sample, null, 2)}`);
      }
    }

    return samples.join('\n\n');
  }

  /**
   * Extrai o bloco de código Python da resposta do LLM.
   */
  private extractPythonCode(llmResponse: string): string | null {
    // Tenta extrair de bloco ```python ... ```
    const pythonBlockMatch = llmResponse.match(/```python\s*\n([\s\S]*?)```/);
    if (pythonBlockMatch) {
      return pythonBlockMatch[1].trim();
    }

    // Tenta extrair de CODIGO_EXECUTAVEL: seguido de bloco
    const codeMatch = llmResponse.match(/CODIGO_EXECUTAVEL:\s*\n```\s*\n([\s\S]*?)```/);
    if (codeMatch) {
      return codeMatch[1].trim();
    }

    return null;
  }

  /**
   * Extrai o plano analítico da resposta do LLM.
   */
  private extractAnalyticalPlan(llmResponse: string): string {
    const planMatch = llmResponse.match(/PLANO_ANALITICO:\s*\n([\s\S]*?)(?=\n\s*CODIGO_EXECUTAVEL:|$)/);
    if (planMatch) {
      return planMatch[1].trim();
    }

    // Fallback: retorna as primeiras 3 linhas
    return llmResponse.split('\n').slice(0, 3).join('\n').trim();
  }

  /**
   * Envia o código Python ao PAL Executor para execução determinística.
   */
  private async executePALCode(
    code: string,
    contextData: any,
  ): Promise<{ ok: boolean; result: any; stdout: string; error?: string }> {
    try {
      const response = await fetch(`${PAL_EXECUTOR_URL}/execute`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          code,
          context_data: contextData,
        }),
      });

      if (!response.ok) {
        const text = await response.text();
        return { ok: false, result: null, stdout: '', error: `PAL Executor HTTP ${response.status}: ${text}` };
      }

      return await response.json();
    } catch (error: any) {
      return {
        ok: false,
        result: null,
        stdout: '',
        error: `Falha na comunicação com o PAL Executor (${PAL_EXECUTOR_URL}): ${error.message}`,
      };
    }
  }
}
