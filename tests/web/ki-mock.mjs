// Nachgebildeter Anthropic-Server für die Browser-Tests des KI-Assistenten. Läuft nur lokal (127.0.0.1:5175).
// Im Test gibt es damit nie einen echten Aufruf und keinen echten Schlüssel. /last zeigt, was der Server der
// App geschickt hat (damit der Test prüfen kann, dass Namen vorher ersetzt wurden).
import { createServer } from 'node:http';

let last = null, count = 0;
const reply = (res, status, body) => { res.writeHead(status, { 'content-type': 'application/json' }); res.end(JSON.stringify(body)); };
// Mitlaufende Antwort wie beim echten Dienst (Server-Sent Events). Der Text kommt in Stücken von 9 Zeichen, damit
// ein Platzhalter wie „[Person 1]“ sicher über eine Stückgrenze läuft.
function sse(res, base, text, stop = 'end_turn') {
  res.writeHead(200, { 'content-type': 'text/event-stream', 'cache-control': 'no-cache' });
  const send = (type, data) => res.write(`event: ${type}\ndata: ${JSON.stringify({ type, ...data })}\n\n`);
  send('message_start', { message: { ...base, content: [], stop_reason: null } });
  if (text) {
    send('content_block_start', { index: 0, content_block: { type: 'text', text: '' } });
    for (let i = 0; i < text.length; i += 9) send('content_block_delta', { index: 0, delta: { type: 'text_delta', text: text.slice(i, i + 9) } });
    send('content_block_stop', { index: 0 });
  }
  send('message_delta', { delta: { stop_reason: stop, stop_sequence: null }, usage: { output_tokens: 5 } });
  send('message_stop', {});
  res.end();
}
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
      if (user.includes('ABLEHNEN')) return body.stream === true ? sse(res, base, '', 'refusal') : reply(res, 200, { ...base, content: [], stop_reason: 'refusal' });
      const termin = /TERMINTEST mit (\[Person [\d.]+\])/.exec(user);
      const text = termin ? `Gern. Bestätige den Termin unten mit einem Klick.\n@@TERMIN|${termin[1]}|2027-01-14T10:30@@`
        : system.includes('Aufgabe: Schreibhilfe') ? 'Überarbeitet: [Person 1] liefert Bestellungen zuverlässig und pünktlich ab.'
        : system.includes('Aufgabe: Abgleich') ? '## Deutliche Unterschiede\n- Fachkompetenz: [Person 1] sieht Stufe 4, die Führungskraft Stufe 3.\n## Fragen für das Gespräch\n- Welche Beispiele hast du vor Augen?'
        : system.includes('Aufgabe: Gesprächs-Coach') ? '## Einstieg\nDank an [Person 1] für das Jahr.\n## Heikle Punkte\n- Beobachtung: Termine wurden zweimal verschoben. Frage: Was hat gefehlt?\n## Abschluss\nNächste Schritte gemeinsam festhalten.'
          : '- Das Ziel nennt keinen Termin. Bis wann soll es erreicht sein?\n- Woran misst du den Erfolg?';
      if (body.stream === true) return sse(res, base, text);
      reply(res, 200, { ...base, content: [{ type: 'text', text }], stop_reason: 'end_turn' });
    });
    return;
  }
  reply(res, 404, { error: 'not found' });
}).listen(5175, '127.0.0.1');
