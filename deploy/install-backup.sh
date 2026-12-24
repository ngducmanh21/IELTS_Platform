#!/bin/bash
set -euo pipefail
revision=$1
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

systemctl start ielts-backup.service
systemctl list-timers ielts-backup.timer --no-pager
ls -lt /var/lib/ielts/backups | head -5
