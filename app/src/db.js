import pg from 'pg';

// De verbindingsgegevens komen uit omgevingsvariabelen, nooit uit de code.
export function maakDatabase(env = process.env) {
  const pool = new pg.Pool({
    host: env.DB_HOST,
    port: Number(env.DB_PORT ?? 5432),
    database: env.DB_NAME,
    user: env.DB_USER,
    password: env.DB_PASSWORD,
    max: 5,
    connectionTimeoutMillis: 3000,
    query_timeout: 3000,
  });

  // Zonder deze handler stopt Node als een verbinding wegvalt terwijl ze niets doet.
  pool.on('error', (fout) => console.error('Databaseverbinding weggevallen:', fout.message));

  return {
    async controleer() {
      await pool.query('SELECT 1 FROM berichten LIMIT 1');
    },
    async leesBerichten() {
      const { rows } = await pool.query(
        'SELECT naam, tekst, aangemaakt_op FROM berichten ORDER BY id DESC LIMIT 50',
      );
      return rows;
    },
    async bewaarBericht(naam, tekst) {
      // $1 en $2 zijn parameters: zo is SQL-injectie niet mogelijk.
      await pool.query('INSERT INTO berichten (naam, tekst) VALUES ($1, $2)', [naam, tekst]);
    },
    sluit: () => pool.end(),
  };
}

// Compose wacht al op de database, maar na een reboot van de VPS start Docker
// alle containers tegelijk. Daarom wacht de applicatie zelf ook.
export async function wachtOpDatabase(db, { pogingen = 30, pauzeMs = 2000 } = {}) {
  for (let poging = 1; ; poging++) {
    try {
      await db.controleer();
      return;
    } catch (fout) {
      if (poging >= pogingen) throw fout;
      console.log(`Database nog niet klaar (poging ${poging}): ${fout.message}`);
      await new Promise((klaar) => setTimeout(klaar, pauzeMs));
    }
  }
}
