#!/usr/bin/env bash
# Start de echte images en controleert het lees- en schrijfpad, ook na een herstart.
# Verwacht dat lokaal/gastenboek/app:test en db:test al gebouwd zijn.
set -euo pipefail
cd "$(dirname "$0")/.."

export COMPOSE_PROJECT_NAME=gastenboek-rooktest
compose() { docker compose --env-file .env.example -f compose.yaml -f compose.lokaal.yaml "$@"; }
opruimen() {
  code=$?
  [ "$code" -eq 0 ] || compose logs --tail 50
  compose down --volumes >/dev/null 2>&1
  exit "$code"
}
trap opruimen EXIT

url=http://127.0.0.1:3000
bevat() { curl -fsS "$url/" | grep -F "$1" >/dev/null; }

echo "1. Starten met een lege database"
compose up -d --no-build --wait --wait-timeout 120 app db

echo "2. Testdata uit de database-image is zichtbaar"
bevat 'Welkom in het gastenboek!'

echo "3. Een bericht wegschrijven"
curl -fsS -o /dev/null --data-urlencode naam=CI --data-urlencode 'tekst=Overleeft dit een herstart?' "$url/berichten"

echo "4. Containers verwijderen en opnieuw maken: het bericht is er nog"
compose down
compose up -d --no-build --wait --wait-timeout 120 app db
bevat 'Overleeft dit een herstart?'

echo "5. Geen enkele container draait als root"
for dienst in app db; do
  uid=$(compose exec -T "$dienst" id -u)
  echo "   $dienst: uid $uid"
  [ "$uid" != 0 ]
done

echo "6. Health-check meldt een weggevallen database"
compose stop db
status=$(curl -s -o /dev/null -w '%{http_code}' "$url/health")
[ "$status" = 503 ]

echo "7. En herstelt vanzelf"
compose start db
for _ in $(seq 30); do
  if curl -fsS "$url/health" 2>/dev/null; then echo; echo "Rooktest geslaagd"; exit 0; fi
  sleep 1
done
exit 1
