// Zet tekens om die in HTML een betekenis hebben, zodat een bezoeker geen
// script in de pagina kan plaatsen (XSS).
export function escapeHtml(waarde) {
  const tekens = { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' };
  return String(waarde).replace(/[&<>"']/g, (teken) => tekens[teken]);
}

const datum = new Intl.DateTimeFormat('nl-BE', {
  dateStyle: 'medium',
  timeStyle: 'short',
  timeZone: 'Europe/Brussels',
});

export function toonPagina({ berichten, info, fout = '' }) {
  const lijst = berichten
    .map(
      (b) => `<li>
        <p>${escapeHtml(b.tekst)}</p>
        <small>${escapeHtml(b.naam)}, ${datum.format(b.aangemaakt_op)}</small>
      </li>`,
    )
    .join('\n');

  return `<!doctype html>
<html lang="nl">
<head>
  <meta charset="utf-8">
  <meta name="viewport" content="width=device-width, initial-scale=1">
  <title>Gastenboek</title>
  <link rel="stylesheet" href="/style.css">
  <script src="/klok.js" defer></script>
</head>
<body>
  <main>
    <h1>Gastenboek</h1>
    <form method="post" action="/berichten">
      ${fout ? `<p class="fout" role="alert">${escapeHtml(fout)}</p>` : ''}
      <label>Naam <input name="naam" maxlength="50" required></label>
      <label>Bericht <textarea name="tekst" maxlength="500" rows="3" required></textarea></label>
      <button>Plaatsen</button>
    </form>
    <h2>Berichten</h2>
    <ul>${lijst || '<li>Nog geen berichten.</li>'}</ul>
  </main>
  <footer id="versie" data-uitgerold="${escapeHtml(info.uitgerold)}" data-nu="${new Date().toISOString()}">
    Versie <strong id="nummer">${escapeHtml(info.versie)}</strong>
    (commit ${escapeHtml(info.commit.slice(0, 7))}),
    online sinds <span id="duur">…</span>
  </footer>
</body>
</html>`;
}
