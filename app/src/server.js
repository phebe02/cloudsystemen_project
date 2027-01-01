import { maakApp } from './app.js';
import { maakDatabase, wachtOpDatabase } from './db.js';

const info = {
  versie: process.env.APP_VERSION ?? 'dev', // zit in de image, zie Dockerfile
  commit: process.env.GIT_SHA ?? 'onbekend', // zit in de image, zie Dockerfile
  uitgerold: process.env.DEPLOYED_AT || new Date().toISOString(), // gezet bij de uitrol
};

const db = maakDatabase();
await wachtOpDatabase(db);

const poort = Number(process.env.PORT ?? 3000);
const server = maakApp({ db, info }).listen(poort, () => {
  console.log(`Gastenboek ${info.versie} luistert op poort ${poort}`);
});

// Docker stuurt SIGTERM bij het stoppen: lopende aanvragen eerst afwerken.
for (const signaal of ['SIGTERM', 'SIGINT']) {
  process.once(signaal, () => {
    server.close(async () => {
      await db.sluit();
      process.exit(0);
    });
  });
}
