import { Database } from 'bun:sqlite';
import { LeaderAgent } from './LeaderAgent';

const TELEGRAM_API = 'https://api.telegram.org/bot';

async function sendMessage(token: string, chatId: number, text: string) {
  await fetch(`${TELEGRAM_API}${token}/sendMessage`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      chat_id: chatId,
      text,
      parse_mode: 'HTML',
    }),
  });
}

async function sendTyping(token: string, chatId: number) {
  await fetch(`${TELEGRAM_API}${token}/sendChatAction`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ chat_id: chatId, action: 'typing' }),
  });
}

// Singleton do LeaderAgent por chat_id para manter histórico de conversa
const leaders = new Map<number, LeaderAgent>();

export async function handleTelegramWebhook(req: Request, db: Database): Promise<Response> {
  const token = process.env.TELEGRAM_BOT_TOKEN;
  if (!token) return new Response('TELEGRAM_BOT_TOKEN não configurado', { status: 500 });

  let body: any;
  try {
    body = await req.json();
  } catch {
    return new Response('Bad Request', { status: 400 });
  }

  const message = body?.message;
  if (!message?.text || !message?.chat?.id) {
    return new Response('OK'); // ignora updates sem texto (stickers, etc)
  }

  const chatId: number = message.chat.id;
  const text: string = message.text.trim();
  const firstName: string = message.from?.first_name ?? 'você';

  // Comando /start — passa pelo LeaderAgent como saudação
  const userPrompt = text === '/start' ? `Olá, meu nome é ${firstName}.` : text;

  // Inicia typing enquanto processa
  await sendTyping(token, chatId);

  // Garante instância do LeaderAgent por chat (mantém histórico)
  if (!leaders.has(chatId)) {
    leaders.set(chatId, new LeaderAgent(db));
  }
  const leader = leaders.get(chatId)!;

  // Intervalo de typing para manter o indicador ativo durante análises longas
  const typingInterval = setInterval(() => sendTyping(token, chatId), 4000);

  try {
    await leader.processRequest(userPrompt, async (status, msg) => {
      if (status === 'done' && msg) {
        clearInterval(typingInterval);
        // Telegram tem limite de 4096 chars por mensagem
        const chunks = splitMessage(msg, 4000);
        for (const chunk of chunks) {
          await sendMessage(token, chatId, chunk);
        }
      } else if (status === 'error' && msg) {
        clearInterval(typingInterval);
        await sendMessage(token, chatId, `Ocorreu um erro ao processar sua solicitação.`);
        console.error(`[Telegram] Erro para chat ${chatId}: ${msg}`);
      }
    });
  } catch (err: any) {
    clearInterval(typingInterval);
    await sendMessage(token, chatId, `Não foi possível processar sua mensagem no momento.`);
    console.error(`[Telegram] Exceção para chat ${chatId}:`, err.message);
  }

  return new Response('OK');
}

function splitMessage(text: string, maxLen: number): string[] {
  if (text.length <= maxLen) return [text];
  const chunks: string[] = [];
  let i = 0;
  while (i < text.length) {
    chunks.push(text.slice(i, i + maxLen));
    i += maxLen;
  }
  return chunks;
}
