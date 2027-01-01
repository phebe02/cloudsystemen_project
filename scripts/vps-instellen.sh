#!/usr/bin/env bash
# Eenmalig, als root, op een nieuwe VPS met Ubuntu of Debian. Vanaf je eigen computer:
#   ssh root@IP-ADRES 'bash -s' -- "$(cat gastenboek_deploy.pub)" < scripts/vps-instellen.sh
# Er wordt niets van dit project op de VPS gebouwd of bewaard.
set -euo pipefail
publieke_sleutel="$*"
[[ "$publieke_sleutel" == ssh-ed25519\ * ]] || { echo "Geef de publieke ed25519-sleutel mee"; exit 1; }
export DEBIAN_FRONTEND=noninteractive

apt-get update -q </dev/null
apt-get install -yq curl ufw unattended-upgrades </dev/null # automatische beveiligingsupdates
command -v docker >/dev/null || { curl -fsSL https://get.docker.com -o /tmp/docker.sh; sh /tmp/docker.sh </dev/null; }
systemctl enable --now docker containerd # start na elke reboot

# Aparte gebruiker voor de pipeline, zonder wachtwoord.
id deploy >/dev/null 2>&1 || adduser --disabled-password --gecos "" deploy </dev/null
usermod -aG docker deploy
install -d -m 700 -o deploy -g deploy /home/deploy/.ssh
echo "$publieke_sleutel" > /home/deploy/.ssh/authorized_keys
chown deploy:deploy /home/deploy/.ssh/authorized_keys
chmod 600 /home/deploy/.ssh/authorized_keys
install -d -m 750 -o deploy -g deploy /opt/gastenboek

# Enkel SSH, HTTP en HTTPS naar binnen.
ufw allow OpenSSH
ufw allow 80/tcp
ufw allow 443/tcp
ufw --force enable
echo "Klaar. Test nu: ssh -i gastenboek_deploy deploy@IP-ADRES docker ps"
