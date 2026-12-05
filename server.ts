/**
 * Kamo's portfolio: one page about me, my projects, and a small chat.
 *
 * Settings (all optional):
 *   HF_TOKEN     Hugging Face token: the chat answers with a small open model. Without it, built-in answers.
 *   HF_MODEL     which model (default meta-llama/Llama-3.2-3B-Instruct)
 *   GITHUB_USER  whose public repos to list (default kamogelomosiah-code)
 */
import express from 'express';
import path from 'path';
import fs from 'fs';
import * as dotenv from 'dotenv';
import { simpleAnswer, type Profile } from './src/answers';

dotenv.config();

const PORT = Number(process.env.PORT) || 3000;
const HF_TOKEN = (process.env.HF_TOKEN || '').trim();
const HF_MODEL = (process.env.HF_MODEL || 'meta-llama/Llama-3.2-3B-Instruct').trim();
const HF_FALLBACK = 'Qwen/Qwen2.5-7B-Instruct';
const HF_BASE = (process.env.HF_BASE_URL || 'https://router.huggingface.co/v1').replace(/\/+$/, '');
const GITHUB_USER = (process.env.GITHUB_USER || 'kamogelomosiah-code').trim();
const GITHUB_API = (process.env.GITHUB_API_BASE || 'https://api.github.com').replace(/\/+$/, '');

const profile: Profile = JSON.parse(fs.readFileSync(path.join(process.cwd(), 'me.json'), 'utf-8'));

const app = express();
app.disable('x-powered-by');
app.set('trust proxy', 1);
app.use(express.json({ limit: '32kb' }));
app.use((_req, res, next) => {
  res.setHeader('X-Content-Type-Options', 'nosniff');
  res.setHeader('Referrer-Policy', 'strict-origin-when-cross-origin');
  next();
});

app.get('/api/health', (_req, res) => res.json({ ok: true, ai: Boolean(HF_TOKEN) }));

// --- Public GitHub repos (cached for 30 minutes) ---
let repoCache: { at: number; items: any[] } | null = null;
app.get('/api/github', async (_req, res) => {
  if (repoCache && Date.now() - repoCache.at < 30 * 60_000) return res.json(repoCache.items);
  try {
    const r = await fetch(`${GITHUB_API}/users/${GITHUB_USER}/repos?per_page=100&sort=pushed`, {
      headers: { Accept: 'application/vnd.github+json', 'User-Agent': 'kamo-portfolio' },
      signal: AbortSignal.timeout(8000),
    });
    if (!r.ok) throw new Error(`GitHub ${r.status}`);
    const items = ((await r.json()) as any[])
      .filter((x) => !x.fork && !x.archived)
      .map((x) => ({ name: x.name, description: x.description || '', url: x.html_url, homepage: x.homepage || '', language: x.language || '', stars: x.stargazers_count || 0, updatedAt: x.pushed_at }));
    repoCache = { at: Date.now(), items };
    res.json(items);
  } catch {
    res.json(repoCache?.items || []);
  }
});

// --- Chat: a small Hugging Face model, or simple built-in answers ---
const hits = new Map<string, { n: number; reset: number }>();
function tooMany(ip: string) {
  const now = Date.now();
  const h = hits.get(ip);
  if (!h || h.reset < now) { hits.set(ip, { n: 1, reset: now + 60_000 }); return false; }
  return ++h.n > 15; // 15 messages a minute per visitor
}

const SYSTEM = [
  `You are a friendly assistant on ${profile.name}'s portfolio website. Answer visitors' questions about ${profile.nickname}.`,
  'Keep every answer short and simple: one to three sentences, plain words. Only use the facts below. If you do not know, say so and suggest emailing.',
  '',
  `Name: ${profile.name} (${profile.nickname}). Role: ${profile.profession}. Location: ${profile.location}.`,
  `About: ${profile.overview}`,
  `Availability: ${profile.availability}`,
  `Email: ${profile.email}.`,
  `Projects: ${profile.projects.map((p) => `${p.name}${p.stack ? ` (${p.stack})` : ''}${p.url ? `, live at ${p.url}` : ''}: ${p.description}`).join(' | ')}`,
  `Experience: ${profile.experience.map((e) => `${e.title} at ${e.company} (${e.year})`).join(' | ')}`,
  `Education: ${profile.education.map((e) => `${e.degree}, ${e.institution} (${e.years})`).join(' | ')}`,
  `Skills: ${profile.skills.join('; ')}`,
].join('\n');

async function askModel(model: string, messages: Array<{ role: string; content: string }>): Promise<string> {
  const r = await fetch(`${HF_BASE}/chat/completions`, {
    method: 'POST',
    headers: { Authorization: `Bearer ${HF_TOKEN}`, 'Content-Type': 'application/json' },
    body: JSON.stringify({ model, messages, max_tokens: 220, temperature: 0.4 }),
    signal: AbortSignal.timeout(25_000),
  });
  if (!r.ok) throw new Error(`${model}: ${r.status}`);
  const text = String(((await r.json()) as any)?.choices?.[0]?.message?.content || '').trim();
  if (!text) throw new Error(`${model}: empty`);
  return text;
}

app.post('/api/chat', async (req, res) => {
  const message = typeof req.body?.message === 'string' ? req.body.message.trim().slice(0, 1000) : '';
  if (!message) return res.status(400).json({ error: 'Type a message first.' });
  if (tooMany(req.ip || '')) return res.status(429).json({ error: 'Too many messages. Please wait a minute.' });

  if (HF_TOKEN) {
    const history = (Array.isArray(req.body?.history) ? req.body.history : [])
      .filter((m: any) => (m?.role === 'user' || m?.role === 'assistant') && typeof m.content === 'string')
      .slice(-4)
      .map((m: any) => ({ role: m.role, content: m.content.slice(0, 600) }));
    const messages = [{ role: 'system', content: SYSTEM }, ...history, { role: 'user', content: message }];
    for (const model of [HF_MODEL, HF_FALLBACK]) {
      try {
        return res.json({ reply: await askModel(model, messages), ai: true });
      } catch (e: any) {
        console.warn('[chat]', e.message);
      }
    }
  }
  res.json({ reply: simpleAnswer(message, profile), ai: false });
});

app.use('/api', (_req, res) => res.status(404).json({ error: 'Not found' }));

async function start() {
  if (process.env.NODE_ENV !== 'production') {
    const { createServer } = await import('vite');
    const vite = await createServer({ server: { middlewareMode: true }, appType: 'spa' });
    app.use(vite.middlewares);
  } else {
    const dist = path.join(process.cwd(), 'dist');
    const types: Record<string, string> = { '.js': 'text/javascript', '.css': 'text/css', '.html': 'text/html; charset=utf-8', '.svg': 'image/svg+xml', '.json': 'application/json', '.webmanifest': 'application/manifest+json' };
    // Send the pre-compressed copy (brotli, else gzip) made at build time.
    const sendFile = (req: express.Request, res: express.Response, rel: string, cache: string) => {
      const file = path.join(dist, rel);
      if (!file.startsWith(dist) || !fs.existsSync(file) || fs.statSync(file).isDirectory()) return false;
      const type = types[path.extname(file)];
      const accept = String(req.headers['accept-encoding'] || '');
      res.setHeader('Cache-Control', cache);
      res.setHeader('Vary', 'Accept-Encoding');
      if (type) {
        for (const [enc, ext] of [['br', '.br'], ['gzip', '.gz']]) {
          if (accept.includes(enc) && fs.existsSync(file + ext)) {
            res.setHeader('Content-Type', type);
            res.setHeader('Content-Encoding', enc);
            res.sendFile(file + ext);
            return true;
          }
        }
      }
      res.sendFile(file);
      return true;
    };
    app.get('*', (req, res) => {
      const rel = decodeURIComponent(req.path);
      if (rel !== '/' && sendFile(req, res, rel, rel.startsWith('/assets/') ? 'public, max-age=31536000, immutable' : 'public, max-age=3600')) return;
      sendFile(req, res, '/index.html', 'no-cache');
    });
  }
  app.listen(PORT, '0.0.0.0', () => console.log(`Portfolio running on http://localhost:${PORT} (AI chat: ${HF_TOKEN ? 'Hugging Face' : 'built-in answers'})`));
}
start();
