FROM postgres:17.12-alpine3.25@sha256:84962f84a57fd2e6333de040999ad81cb6497e10bbf428579955fec06c5db325

# Minstens de versie met de fix voor CVE-2026-124747.
# Mag weg zodra de basisimage zelf een nieuwere versie bevat.
RUN apk add --no-cache 'busybox>=1.38.0-r12' 'busybox-binsh>=1.38.0-r12' 'ssl_client>=1.38.0-r12'

# gosu dient enkel om van root naar postgres te wisselen. Wij starten meteen als
# postgres, dus het is overbodig (en het geeft vaak meldingen in de kwetsbaarheidsscan).
RUN rm -f /usr/local/bin/gosu

# PostgreSQL voert deze scripts alfabetisch uit, maar enkel als de database nog leeg is.
COPY init/ /docker-entrypoint-initdb.d/

USER postgres

# Gezond = de tabel is bevraagbaar. Via TCP, want tijdens het laden van de scripts
# luistert PostgreSQL enkel op een lokale socket en zou de check te vroeg slagen.
HEALTHCHECK --interval=10s --timeout=5s --start-period=60s --start-interval=2s --retries=5 \
  CMD PGPASSWORD="$POSTGRES_PASSWORD" psql -h 127.0.0.1 -U "$POSTGRES_USER" -d "$POSTGRES_DB" -qtAc 'SELECT 1 FROM berichten LIMIT 1' || exit 1
