#!/bin/bash
set -euo pipefail
ip=$1
revision=$2
dnf install -y nodejs22 nginx python3.11 python3.11-pip
install -d /opt/ielts/scripts /var/lib/ielts /var/www/acme
useradd --system --home-dir /var/lib/ielts --shell /sbin/nologin ielts
chown ielts:ielts /var/lib/ielts
chmod 700 /var/lib/ielts
ln -s /var/lib/ielts /opt/ielts/.data
for file in serve accounts coach classes imports bedrock exam-grading; do
  curl --retry 5 -fsSL "https://raw.githubusercontent.com/ngducmanh21/IELTS_Platform/$revision/scripts/$file.mjs" -o "/opt/ielts/scripts/$file.mjs"
done
curl --retry 5 -fsSL "https://raw.githubusercontent.com/ngducmanh21/IELTS_Platform/$revision/scripts/exam-keys.json" -o /opt/ielts/scripts/exam-keys.json
node_bin=$(command -v node-22 || command -v node)
cat >/etc/systemd/system/ielts.service <<EOF
[Unit]
Description=IELTS account API
After=network.target
[Service]
User=ielts
Environment=IELTS_PUBLIC_ORIGIN=https://ielts-platform-one-khaki.vercel.app
ExecStart=$node_bin /opt/ielts/scripts/serve.mjs
Restart=on-failure
ProtectSystem=strict
ReadWritePaths=/var/lib/ielts
NoNewPrivileges=true
PrivateTmp=true
UMask=0077
[Install]
WantedBy=multi-user.target
EOF
systemctl daemon-reload
systemctl enable --now ielts
cat >/etc/nginx/nginx.conf <<'EOF'
events {}
http {
  include /etc/nginx/mime.types;
  client_max_body_size 10m;
  server {
    listen 80 default_server;
    location /.well-known/acme-challenge/ { root /var/www/acme; }
    location / { return 404; }
  }
  include /etc/nginx/conf.d/ielts-tls.conf;
}
EOF
touch /etc/nginx/conf.d/ielts-tls.conf
systemctl enable --now nginx
python3.11 -m venv /opt/ielts-certbot
/opt/ielts-certbot/bin/pip install 'certbot>=5.4,<7'
/opt/ielts-certbot/bin/certbot certonly --webroot -w /var/www/acme --ip-address "$ip" --preferred-profile shortlived --cert-name ielts-api --agree-tos --register-unsafely-without-email --non-interactive
cat >/etc/nginx/conf.d/ielts-tls.conf <<'EOF'
server {
  listen 443 ssl default_server;
  ssl_certificate /etc/letsencrypt/live/ielts-api/fullchain.pem;
  ssl_certificate_key /etc/letsencrypt/live/ielts-api/privkey.pem;
  location /api/school/ { proxy_pass http://127.0.0.1:3000; }
  location / { return 404; }
}
EOF
nginx -t
systemctl reload nginx
cat >/etc/systemd/system/ielts-renew.service <<'EOF'
[Service]
Type=oneshot
ExecStart=/opt/ielts-certbot/bin/certbot renew --quiet --deploy-hook "systemctl reload nginx"
EOF
cat >/etc/systemd/system/ielts-renew.timer <<'EOF'
[Timer]
OnCalendar=*-*-* 00,08,16:00:00
RandomizedDelaySec=10m
Persistent=true
[Install]
WantedBy=timers.target
EOF
systemctl daemon-reload
systemctl enable --now ielts-renew.timer
curl --retry 5 -fsSL "https://raw.githubusercontent.com/ngducmanh21/IELTS_Platform/$revision/deploy/backup.py" -o /opt/ielts/backup.py
cat >/etc/systemd/system/ielts-backup.service <<'EOF'
[Service]
Type=oneshot
User=ielts
UMask=0077
ExecStart=/usr/bin/python3.11 /opt/ielts/backup.py /var/lib/ielts/school.sqlite /var/lib/ielts/backups
ExecStartPost=/usr/bin/find /var/lib/ielts/backups -maxdepth 1 -type f -name school-*.sqlite -mtime +14 -delete
EOF
cat >/etc/systemd/system/ielts-backup.timer <<'EOF'
[Timer]
OnCalendar=daily
Persistent=true
[Install]
WantedBy=timers.target
EOF
systemctl daemon-reload
systemctl enable --now ielts-backup.timer
