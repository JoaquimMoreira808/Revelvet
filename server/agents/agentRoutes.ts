import { Database } from 'bun:sqlite';
import { LeaderAgent, AgentStatus } from './LeaderAgent';

// Helper to send SSE messages
function sendSSE(controller: ReadableStreamDefaultController, event: string, data: any) {
  const payload = `event: ${event}\ndata: ${JSON.stringify(data)}\n\n`;
  controller.enqueue(new TextEncoder().encode(payload));
}

let globalLeader: LeaderAgent | null = null;

export function handleAgentChat(req: Request, db: Database) {
  const url = new URL(req.url);
  const prompt = url.searchParams.get('prompt') || '';

  if (!prompt) {
    return new Response(JSON.stringify({ error: 'Prompt is required' }), { status: 400 });
  }

  // Ensure singleton instance
  if (!globalLeader) {
    globalLeader = new LeaderAgent(db);
  }

  const stream = new ReadableStream({
    async start(controller) {
      // We use SSE to stream the status updates directly to the UI
      await globalLeader!.processRequest(prompt, (status: AgentStatus, message?: string) => {
        if (status === 'done') {
          sendSSE(controller, 'status', { status: 'done' });
          sendSSE(controller, 'result', { text: message });
          controller.close();
        } else if (status === 'error') {
          sendSSE(controller, 'error', { message });
          controller.close();
        } else {
          // Send status update (e.g. active agent and description)
          sendSSE(controller, 'status', { status, message });
        }
      });
    }
  });

  return new Response(stream, {
    headers: {
      'Content-Type': 'text/event-stream',
      'Cache-Control': 'no-cache',
      'Connection': 'keep-alive',
    },
  });
}
