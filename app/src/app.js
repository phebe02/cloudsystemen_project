import path from 'node:path';
import express from 'express';
import { toonPagina } from './pagina.js';

export function maakApp({ db, info }) {
  const app = express();
  app.disable('x-powered-by');
  app.use((req, res, next) => {
    res.set({
      'Content-Security-Policy': "default-src 'self'; frame-ancestors 'none'",
      'X-Content-Type-Options': 'nosniff',
    });
    next();
  });
  app.use(express.static(path.join(import.meta.dirname, '../public')));
  app.use(express.urlencoded({ extended: false, limit: '10kb' }));

  // 200 = applicatie en database werken, 503 = de database is niet bevraagbaar.
  app.get('/health', async (req, res) => {
    res.set('Cache-Control', 'no-store');
    try {
      await db.controleer();
      res.json({ status: 'ok', database: 'ok', ...info });
    } catch (fout) {
      console.error('Health-check mislukt:', fout.message);
      res.status(503).json({ status: 'fout', database: 'onbereikbaar', ...info });
    }
  });

  app.get('/', async (req, res) => {
    res.send(toonPagina({ berichten: await db.leesBerichten(), info }));
  });

  app.post('/berichten', async (req, res) => {
    const naam = String(req.body?.naam ?? '').trim();
    const tekst = String(req.body?.tekst ?? '').trim();
    if (!naam || !tekst || naam.length > 50 || tekst.length > 500) {
      const berichten = await db.leesBerichten();
      const fout = 'Vul een naam (max. 50 tekens) en een bericht (max. 500 tekens) in.';
      return res.status(400).send(toonPagina({ berichten, info, fout }));
    }
    await db.bewaarBericht(naam, tekst);
    res.redirect(303, '/'); // Vernieuwen verstuurt het formulier zo geen tweede keer.
  });

  // Vier parameters: zo herkent Express dit als de foutafhandeling.
  app.use((fout, req, res, _next) => {
    const status = fout.status ?? 500;
    if (status >= 500) console.error(fout);
    res.status(status).send(status >= 500 ? 'Er ging iets mis. Probeer het later opnieuw.' : 'Ongeldige aanvraag.');
  });

  return app;
}
