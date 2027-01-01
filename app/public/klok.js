// Laat zien hoe lang de versie online staat en telt elke seconde door.
const footer = document.querySelector('#versie');
const duur = document.querySelector('#duur');
const nummer = document.querySelector('#nummer');

const uitgerold = Date.parse(footer.dataset.uitgerold);
// De klok van de bezoeker kan fout staan: reken met de tijd van de server.
const afwijking = Date.parse(footer.dataset.nu) - Date.now();

function toonDuur() {
  const totaal = Math.max(0, Math.floor((Date.now() + afwijking - uitgerold) / 1000));
  const dagen = Math.floor(totaal / 86400);
  const uren = Math.floor((totaal % 86400) / 3600);
  const minuten = Math.floor((totaal % 3600) / 60);
  duur.textContent = `${dagen} d ${uren} u ${minuten} min ${totaal % 60} s`;
}

toonDuur();
setInterval(toonDuur, 1000);

// Is er intussen een andere uitrol gebeurd? Laad dan de pagina opnieuw,
// behalve als de bezoeker net iets aan het typen is.
setInterval(async () => {
  try {
    const info = await (await fetch('/health')).json();
    const typt = [...document.querySelectorAll('input, textarea')].some((veld) => veld.value);
    if (Date.parse(info.uitgerold) !== uitgerold && !typt) location.reload();
    else nummer.textContent = info.versie;
  } catch {
    // Server even weg, bijvoorbeeld tijdens een uitrol: later opnieuw proberen.
  }
}, 30000);
