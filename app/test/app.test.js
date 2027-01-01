import assert from 'node:assert/strict';
import { after, before, beforeEach, test } from 'node:test';
import { maakApp } from '../src/app.js';
import { wachtOpDatabase } from '../src/db.js';
import { escapeHtml } from '../src/pagina.js';

// Nagebootste database: deze tests controleren enkel de applicatie.
// De echte database wordt getest door scripts/rooktest.sh.
let berichten;
let kapot;
const db = {
  async controleer() { if (kapot) throw new Error('geen verbinding'); },
  async leesBerichten() { return berichten; },
  async bewaarBericht(naam, tekst) { berichten.unshift({ naam, tekst, aangemaakt_op: new Date() }); },
};
const info = { versie: '1.2.3', commit: 'abcdef1234', uitgerold: '2026-01-01T00:00:00Z' };

let server;
let url;
before(async () => {
  server = maakApp({ db, info }).listen(0);
  await new Promise((klaar) => server.once('listening', klaar));
  url = `http://127.0.0.1:${server.address().port}`;
});
after(() => server.close());
beforeEach(() => { berichten = []; kapot = false; });

const verstuur = (velden) =>
  fetch(`${url}/berichten`, { method: 'POST', body: new URLSearchParams(velden), redirect: 'manual' });

test('de pagina toont berichten en de versie', async () => {
  berichten = [{ naam: 'An', tekst: 'Hallo daar', aangemaakt_op: new Date() }];
  const html = await (await fetch(url)).text();
  assert.match(html, /Hallo daar/);
  assert.match(html, /1\.2\.3/);
  assert.match(html, /data-uitgerold="2026-01-01T00:00:00Z"/);
});

test('het formulier bewaart een bericht en stuurt terug naar de pagina', async () => {
  const antwoord = await verstuur({ naam: 'Bo', tekst: 'Dag' });
  assert.equal(antwoord.status, 303);
  assert.equal(berichten[0].tekst, 'Dag');
});

test('een leeg of te lang bericht wordt geweigerd', async () => {
  assert.equal((await verstuur({ naam: 'Bo', tekst: '  ' })).status, 400);
  assert.equal((await verstuur({ naam: 'Bo', tekst: 'x'.repeat(501) })).status, 400);
  assert.equal(berichten.length, 0);
});

test('HTML van een bezoeker wordt niet uitgevoerd', async () => {
  await verstuur({ naam: 'Eva', tekst: '<script>alert(1)</script>' });
  const html = await (await fetch(url)).text();
  assert.doesNotMatch(html, /<script>alert/);
  assert.equal(escapeHtml(`<a href="x">'&`), '&lt;a href=&quot;x&quot;&gt;&#39;&amp;');
});

test('health geeft 200 als de database werkt en 503 als ze weg is', async () => {
  const goed = await fetch(`${url}/health`);
  assert.equal(goed.status, 200);
  assert.equal((await goed.json()).versie, '1.2.3');
  kapot = true;
  const slecht = await fetch(`${url}/health`);
  assert.equal(slecht.status, 503);
  assert.equal((await slecht.json()).database, 'onbereikbaar');
});

test('de applicatie blijft proberen tot de database klaar is', async () => {
  let keren = 0;
  const trageDb = { async controleer() { if (++keren < 3) throw new Error('start op'); } };
  await wachtOpDatabase(trageDb, { pauzeMs: 1 });
  assert.equal(keren, 3);
  kapot = true;
  await assert.rejects(wachtOpDatabase(db, { pogingen: 2, pauzeMs: 1 }));
});
