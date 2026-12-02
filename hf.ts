/**
 * Hugging Face Inference: small open chat models called directly with your HF_TOKEN.
 * Uses the free Inference Providers router (OpenAI-style chat completions). Models are tried
 * in order; the first that answers wins. Without HF_TOKEN this is switched off and the site
 * falls back to MasterAPI, then to built-in answers.
 */
const TOKEN = (process.env.HF_TOKEN || '').trim();
const MODELS = (process.env.HF_MODELS || 'meta-llama/Llama-3.2-3B-Instruct,Qwen/Qwen2.5-7B-Instruct,mistralai/Mistral-7B-Instruct-v0.3')
  .split(',').map((m) => m.trim()).filter(Boolean);

export const hfEnabled = Boolean(TOKEN);

export interface ChatTurn { role: 'system' | 'user' | 'assistant'; content: string }

export async function hfChat(messages: ChatTurn[], opts: { maxTokens?: number; temperature?: number; timeoutMs?: number } = {}): Promise<{ reply: string; model: string }> {
  if (!TOKEN) throw new Error('HF_TOKEN not set');
  let lastError = '';
  for (const model of MODELS) {
    try {
      const res = await fetch(`${(process.env.HF_BASE_URL || 'https://router.huggingface.co/v1').replace(/\/+$/, '')}/chat/completions`, {
        method: 'POST',
        headers: { Authorization: `Bearer ${TOKEN}`, 'Content-Type': 'application/json' },
        body: JSON.stringify({ model, messages, max_tokens: opts.maxTokens ?? 500, temperature: opts.temperature ?? 0.4 }),
        signal: AbortSignal.timeout(opts.timeoutMs ?? 25_000),
      });
      if (!res.ok) { lastError = `${model}: HTTP ${res.status}`; continue; }
      const data: any = await res.json();
      const reply = String(data?.choices?.[0]?.message?.content || '').trim();
      if (reply) return { reply, model };
      lastError = `${model}: empty reply`;
    } catch (e: any) {
      lastError = `${model}: ${e?.message || e}`;
    }
  }
  throw new Error(lastError || 'no model answered');
}
