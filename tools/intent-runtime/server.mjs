import http from 'node:http';
import { readFile } from 'node:fs/promises';
import { pathToFileURL } from 'node:url';
import { demoPlan, execute, sample, source, validatePlan } from './kernel.mjs';
import {
  composeDeckWorkspace,
  dashboardPrompt,
  editPrompt,
  examplePrompt,
} from './deck-workspace.mjs';
import { cardImage } from './card-image.mjs';
import {
  planHandWorkspace,
  planHandWorkspaceWithCodex,
  validPlanRequest,
} from './hand-workspace-planner.mjs';
import { codexChatGptConnected, interpretWorkspace, startCodexLogin } from './workspace-model.mjs';

export async function planWithAI(intent, fetcher = fetch) {
  if (!process.env.AI_GATEWAY_API_KEY || !process.env.INTENT_MODEL)
    throw Error('AI non configurata: imposta AI_GATEWAY_API_KEY e INTENT_MODEL sul server.');
  const response = await fetcher('https://ai-gateway.vercel.sh/v1/chat/completions', {
    method: 'POST',
    signal: AbortSignal.timeout(30000),
    headers: {
      Authorization: `Bearer ${process.env.AI_GATEWAY_API_KEY}`,
      'Content-Type': 'application/json',
    },
    body: JSON.stringify({
      model: process.env.INTENT_MODEL,
      messages: [
        {
          role: 'system',
          content:
            'Return only JSON {"tools":["combo" and/or "optimize"],"views":["timeline","metrics","changes","audit"]}. Supported domain: combo = fixed Scrap Chimera/Beast/Dragon scenario; optimize = Geargia starter probability heuristic HAT. Select only relevant tools; timeline requires combo; metrics and changes require optimize; always include timeline for combo, metrics for optimize, audit. Unsupported intent: return {}. Never supply code, card effects or numbers.',
        },
        { role: 'user', content: intent },
      ],
      response_format: { type: 'json_object' },
      max_tokens: 500,
    }),
  });
  if (!response.ok) throw Error(`Gateway AI: HTTP ${response.status}. Nessun fallback simulato.`);
  const body = await response.json();
  return validatePlan(JSON.parse(body.choices?.[0]?.message?.content ?? '{}'));
}
export function createServer({
  checkLogin = codexChatGptConnected,
  beginLogin = startCodexLogin,
} = {}) {
  let loginProcess;
  let loginFailed = false;
  return http.createServer(async (req, res) => {
    const send = (status, body) => {
      res.writeHead(status, {
        'Content-Type': 'application/json',
        'Cache-Control': 'no-store',
        'X-Content-Type-Options': 'nosniff',
      });
      res.end(JSON.stringify(body));
    };
    try {
      if (!/^(?:127\.0\.0\.1|localhost)(?::\d+)?$/.test(req.headers.host ?? ''))
        return send(403, { error: 'Host non consentito.' });
      if (req.url.startsWith('/intent-api/')) req.url = req.url.replace('/intent-api/', '/');
      if (req.url === '/api/hand-workspace-auth') {
        const origin = 'http://' + req.headers.host;
        if (
          req.headers['x-intent-lab'] !== '1' ||
          (req.headers.origin && req.headers.origin !== origin) ||
          (req.method === 'POST' && req.headers.origin !== origin)
        )
          return send(403, { error: 'Origine non consentita.' });
        const provider = process.env.INTENT_PLANNER_PROVIDER ?? 'codex';
        if (req.method === 'GET') {
          const connected = provider === 'codex' && (await checkLogin().catch(() => false));
          const available =
            provider === 'codex' ||
            (provider === 'gateway' &&
              !!(process.env.AI_GATEWAY_API_KEY && process.env.INTENT_MODEL));
          return send(200, {
            provider,
            available,
            connected,
            pending: !!loginProcess,
            failed: loginFailed,
          });
        }
        if (req.method !== 'POST') return send(405, { error: 'Metodo non consentito.' });
        if (provider !== 'codex')
          return send(409, { error: 'Accesso ChatGPT disponibile con il provider Codex.' });
        if (await checkLogin().catch(() => false)) return send(200, { connected: true });
        if (!loginProcess) {
          loginFailed = false;
          const child = beginLogin();
          loginProcess = child;
          const finish = (failed) => {
            if (loginProcess !== child) return;
            loginProcess = undefined;
            loginFailed = failed;
          };
          child.once('error', () => finish(true));
          child.once('exit', (code) => finish(code !== 0));
        }
        return send(202, { pending: true });
      }
      if (req.method === 'GET' && req.url === '/api/status')
        return send(200, {
          aiAvailable: Boolean(process.env.AI_GATEWAY_API_KEY && process.env.INTENT_MODEL),
          sample,
          source,
          examplePrompt,
          editPrompt,
          dashboardPrompt,
          sampleStarters: 'Geargiarmor, Geargiarsenal',
        });
      const image = req.method === 'GET' && /^\/card-images\/(\d{1,8})\.jpg$/.exec(req.url);
      if (image) {
        let bytes;
        try {
          bytes = await cardImage(Number(image[1]));
        } catch {
          /* card name remains visible */
        }
        if (!bytes) return send(404, { error: 'Immagine non disponibile.' });
        res.writeHead(200, {
          'Content-Type': 'image/jpeg',
          'Cache-Control': 'private, max-age=86400',
          'X-Content-Type-Options': 'nosniff',
        });
        return res.end(bytes);
      }
      if (
        req.method === 'POST' &&
        ['/api/run', '/api/workspace', '/api/hand-workspace-plan'].includes(req.url)
      ) {
        if (req.headers.origin && req.headers.origin !== `http://${req.headers.host}`)
          return send(403, { error: 'Origin non consentita.' });
        if (!req.headers['content-type']?.startsWith('application/json'))
          return send(415, { error: 'Richiesto JSON.' });
        let raw = '';
        for await (const part of req) {
          raw += part;
          if (Buffer.byteLength(raw) > 32000)
            return send(413, { error: 'Richiesta troppo grande.' });
        }
        const input = JSON.parse(raw);
        if (req.url === '/api/hand-workspace-plan') {
          if (req.headers.origin !== 'http://' + req.headers.host) {
            return send(403, { error: 'Origin non consentita.' });
          }
          if (!validPlanRequest(input)) return send(400, { error: 'Richiesta non valida.' });
          const { AI_GATEWAY_API_KEY: key, INTENT_MODEL: model } = process.env;
          const provider = process.env.INTENT_PLANNER_PROVIDER ?? 'codex';
          if (provider === 'gateway' && (!key || !model)) {
            return send(503, {
              error: 'Configura AI_GATEWAY_API_KEY e INTENT_MODEL sul server locale.',
            });
          }
          if (provider !== 'codex' && provider !== 'gateway') {
            return send(503, { error: 'Provider Intent Runtime non valido. Usa codex o gateway.' });
          }
          try {
            const plan =
              provider === 'codex'
                ? await planHandWorkspaceWithCodex(input)
                : await planHandWorkspace(input, { key, model });
            return send(200, plan);
          } catch (error) {
            const message =
              error.name === 'TimeoutError'
                ? 'Il planner AI non ha risposto in tempo.'
                : provider === 'codex'
                  ? error.message
                  : 'Il planner AI non ha prodotto un piano utilizzabile.';
            return send(502, { error: message });
          }
        }
        if (req.url === '/api/workspace') {
          if (!input || typeof input.intent !== 'string' || input.intent.length > 2000)
            return send(400, { error: 'Richiesta non valida.' });
          // The local lab grants read-only access to the submitted list.
          if (input.mode !== undefined && !['deterministic', 'codex'].includes(input.mode))
            return send(400, { error: 'Modalità non valida.' });
          const intent =
            input.mode === 'codex' ? await interpretWorkspace(input.intent) : input.intent;
          return send(
            200,
            composeDeckWorkspace(
              intent,
              input.deck,
              new Set(['deck.read', 'hand.analyze', 'deck.suggest']),
              {
                starters: input.starters,
                hand: input.hand,
              },
            ),
          );
        }
        if (
          typeof input.intent !== 'string' ||
          !input.intent.trim() ||
          input.intent.length > 2000 ||
          !['demo', 'ai'].includes(input.mode)
        )
          return send(400, { error: 'Richiesta non valida.' });
        const start = performance.now();
        const plan = input.mode === 'ai' ? await planWithAI(input.intent) : demoPlan(input.intent);
        return send(200, {
          ...execute(plan, input),
          mode: input.mode,
          elapsedMs: Math.round(performance.now() - start),
        });
      }
      const files = {
        '/': 'index.html',
        '/decklist': 'decklist.html',
        '/app.js': 'app.js',
        '/workspace.js': 'workspace.js',
        '/style.css': 'style.css',
        '/workspace.css': 'workspace.css',
      };
      if (req.method === 'GET' && Object.hasOwn(files, req.url)) {
        const file = files[req.url];
        res.writeHead(200, {
          'Content-Type': file.endsWith('.js')
            ? 'text/javascript'
            : file.endsWith('.css')
              ? 'text/css'
              : 'text/html',
          'Content-Security-Policy':
            "default-src 'self'; script-src 'self'; style-src 'self'; connect-src 'self'; frame-ancestors 'none'; base-uri 'none'",
          'X-Content-Type-Options': 'nosniff',
        });
        return res.end(await readFile(new URL(`./web/${file}`, import.meta.url)));
      }
      send(404, { error: 'Non trovato.' });
    } catch (error) {
      send(400, { error: error instanceof SyntaxError ? 'JSON non valido.' : error.message });
    }
  });
}
if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  const port = Number(process.argv[2] || process.env.PORT || 4173);
  createServer().listen(port, '127.0.0.1', () =>
    console.log('Intent Runtime: http://127.0.0.1:' + port),
  );
}
