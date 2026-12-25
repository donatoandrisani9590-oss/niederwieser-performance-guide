// Nachgebildeter Anthropic-Server für die Browser-Tests des KI-Assistenten. Läuft nur lokal (127.0.0.1:5175).
// Im Test gibt es damit nie einen echten Aufruf und keinen echten Schlüssel. /last zeigt, was der Server der
// App geschickt hat (damit der Test prüfen kann, dass Namen vorher ersetzt wurden).
import { createServer } from 'node:http';

let last = null, count = 0;
let all = []; // alle Anfragen seit dem letzten Zurücksetzen (Datenschutz-Prüfung)
const reply = (res, status, body) => { res.writeHead(status, { 'content-type': 'application/json' }); res.end(JSON.stringify(body)); };
// Mitlaufende Antwort wie beim echten Dienst (Server-Sent Events). Der Text kommt in Stücken von 9 Zeichen, damit
// ein Platzhalter wie „[Person 1]“ sicher über eine Stückgrenze läuft.
async function sse(res, base, text, stop = 'end_turn', slow = false) {
  res.writeHead(200, { 'content-type': 'text/event-stream', 'cache-control': 'no-cache' });
  const send = (type, data) => res.write(`event: ${type}\ndata: ${JSON.stringify({ type, ...data })}\n\n`);
  send('message_start', { message: { ...base, content: [], stop_reason: null } });
  if (text) {
    send('content_block_start', { index: 0, content_block: { type: 'text', text: '' } });
    for (let i = 0; i < text.length && !res.destroyed; i += 9) {
      send('content_block_delta', { index: 0, delta: { type: 'text_delta', text: text.slice(i, i + 9) } });
      if (slow) await new Promise((r) => setTimeout(r, 250)); // LANGSAM: Zeit zum Anhalten
    }
    send('content_block_stop', { index: 0 });
  }
  send('message_delta', { delta: { stop_reason: stop, stop_sequence: null }, usage: { output_tokens: 5 } });
  send('message_stop', {});
  res.end();
}
createServer((req, res) => {
  if (req.method === 'GET' && req.url === '/health') return reply(res, 200, { ok: true });
  if (req.method === 'GET' && req.url === '/all') return reply(res, 200, { all });
  if (req.method === 'GET' && req.url === '/last') return reply(res, 200, { last, count });
  if (req.method === 'POST' && req.url === '/reset') { last = null; count = 0; all = []; return reply(res, 200, { ok: true }); }
  if (req.method === 'POST' && req.url.startsWith('/v1/messages')) {
    let raw = '';
    req.on('data', (c) => { raw += c; });
    req.on('end', () => {
      let body = {};
      try { body = JSON.parse(raw); } catch { /* leer */ }
      last = body; count += 1; all.push(body);
      const system = JSON.stringify(body.system || ''), user = JSON.stringify(body.messages || '');
      const frage = user.slice(user.lastIndexOf('<text>')); // nur die neue Frage, ohne Verlauf und Unterlagen
      const base = { id: 'msg_test', type: 'message', role: 'assistant', model: body.model, stop_sequence: null, usage: { input_tokens: 10, output_tokens: 5 } };
      if (user.includes('ABLEHNEN')) return body.stream === true ? sse(res, base, '', 'refusal') : reply(res, 200, { ...base, content: [], stop_reason: 'refusal' });
      const termin = /TERMINTEST mit (\[Person [\d.]+\])/.exec(user);
      // ALLESZEIGEN: schlimmster Fall. Das Modell hält sich an keine Regel und schreibt alles hin, was es bekommen hat.
      const text = frage.includes('ALLESZEIGEN') ? (body.messages || []).map((m) => (typeof m.content === 'string' ? m.content : JSON.stringify(m.content))).join('\n') : termin ? `Gern. Bestätige den Termin unten mit einem Klick.\n@@TERMIN|${termin[1]}|2027-01-14T10:30@@`
        : system.includes('Aufgabe: Schreibhilfe') ? (user.includes('Wunsch: kürzer') ? 'Kürzer: [Person 1] liefert pünktlich.' : 'Überarbeitet: [Person 1] liefert Bestellungen zuverlässig und pünktlich ab.\n@@TIPP|Welches Beispiel von [Person 1] passt dazu?@@')
        : system.includes('Aufgabe: Abgleich') ? '## Deutliche Unterschiede\n- Fachkompetenz: [Person 1] sieht Stufe 4, die Führungskraft Stufe 3.\n## Fragen für das Gespräch\n- Welche Beispiele hast du vor Augen?'
        : system.includes('Aufgabe: Gesprächs-Coach') ? '## Einstieg\nDank an [Person 1] für das Jahr.\n## Heikle Punkte\n- Beobachtung: Termine wurden zweimal verschoben. Frage: Was hat gefehlt?\n## Abschluss\nNächste Schritte gemeinsam festhalten.'
        : user.includes('Ziel-Karte: ja') ? 'Das Ziel ist klar benannt.\n- **Terminiert:** Bis wann soll es erreicht sein?\n@@ZIEL|Lieferantenquote bis 30.09.2027 auf ___ % steigern|Quote aus dem Monatsbericht@@'
        : frage.includes('SEITENTEST') ? 'So lädst du dein Team ein:\n1. Öffne **Mein Team**.\n2. Klick bei der Person auf **Aktionen**.\n\n@@SEITE|/team@@\n@@SEITE|/hr/benutzer@@\n@@WEITER|Wer fehlt noch?@@\n@@WEITER|Was schreibe ich in die Einladung?@@'
        : frage.includes('LANGSAM') ? `Erster Satz der langen Antwort. ${'Noch ein Satz, der lange dauert. '.repeat(20)}`
          : '- Das Ziel nennt keinen Termin. Bis wann soll es erreicht sein?\n- Woran misst du den Erfolg?\n\nWenn du mir das sagst, formulieren wir es zusammen.';
      if (body.stream === true) return sse(res, base, text, 'end_turn', frage.includes('LANGSAM'));
      reply(res, 200, { ...base, content: [{ type: 'text', text }], stop_reason: 'end_turn' });
    });
    return;
  }
  reply(res, 404, { error: 'not found' });
}).listen(5175, '127.0.0.1');
