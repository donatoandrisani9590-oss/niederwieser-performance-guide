// Nachgebildeter Anthropic-Server für die Browser-Tests des KI-Assistenten. Läuft nur lokal (127.0.0.1:5175).
// Im Test gibt es damit nie einen echten Aufruf und keinen echten Schlüssel. /last zeigt, was der Server der
// App geschickt hat (damit der Test prüfen kann, dass Namen vorher ersetzt wurden).
import { createServer } from 'node:http';

let last = null, count = 0;
const reply = (res, status, body) => { res.writeHead(status, { 'content-type': 'application/json' }); res.end(JSON.stringify(body)); };
createServer((req, res) => {
  if (req.method === 'GET' && req.url === '/health') return reply(res, 200, { ok: true });
  if (req.method === 'GET' && req.url === '/last') return reply(res, 200, { last, count });
  if (req.method === 'POST' && req.url === '/reset') { last = null; count = 0; return reply(res, 200, { ok: true }); }
  if (req.method === 'POST' && req.url.startsWith('/v1/messages')) {
    let raw = '';
    req.on('data', (c) => { raw += c; });
    req.on('end', () => {
      let body = {};
      try { body = JSON.parse(raw); } catch { /* leer */ }
      last = body; count += 1;
      const system = JSON.stringify(body.system || ''), user = JSON.stringify(body.messages || '');
      const base = { id: 'msg_test', type: 'message', role: 'assistant', model: body.model, stop_sequence: null, usage: { input_tokens: 10, output_tokens: 5 } };
      if (user.includes('ABLEHNEN')) return reply(res, 200, { ...base, content: [], stop_reason: 'refusal' });
      const text = system.includes('Aufgabe: Schreibhilfe') ? 'Überarbeitet: [Person 1] liefert Bestellungen zuverlässig und pünktlich ab.'
        : system.includes('Aufgabe: Gesprächs-Coach') ? '## Einstieg\nDank an [Person 1] für das Jahr.\n## Heikle Punkte\n- Beobachtung: Termine wurden zweimal verschoben. Frage: Was hat gefehlt?\n## Abschluss\nNächste Schritte gemeinsam festhalten.'
          : '- Das Ziel nennt keinen Termin. Bis wann soll es erreicht sein?\n- Woran misst du den Erfolg?';
      reply(res, 200, { ...base, content: [{ type: 'text', text }], stop_reason: 'end_turn' });
    });
    return;
  }
  reply(res, 404, { error: 'not found' });
}).listen(5175, '127.0.0.1');
