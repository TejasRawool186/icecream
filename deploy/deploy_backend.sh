#!/usr/bin/env bash
##
## ICECREAM — Backend deployment script for AWS EC2 t3.micro (Ubuntu)
## Run as: sudo bash deploy_backend.sh
##

set -euo pipefail

DEPLOY_DIR="/opt/icecream/backend"
REPO_URL="https://github.com/your-org/icecream.git"   # update before running

echo "=== ICECREAM Backend Deployment ==="

# 1. System packages
echo "Installing system dependencies..."
apt-get update -q
apt-get install -y python3 python3-pip python3-venv git nginx certbot python3-certbot-nginx

# 2. Create deployment directory
mkdir -p "$DEPLOY_DIR"

# 3. Clone / pull latest code
if [ -d "$DEPLOY_DIR/.git" ]; then
    echo "Updating existing repo..."
    git -C "$DEPLOY_DIR" pull --ff-only
else
    echo "Cloning repo..."
    git clone --depth 1 "$REPO_URL" /tmp/icecream_repo
    cp -r /tmp/icecream_repo/backend/* "$DEPLOY_DIR/"
fi

# 4. Create Python virtual environment
echo "Setting up Python environment..."
cd "$DEPLOY_DIR"
python3 -m venv venv
venv/bin/pip install --upgrade pip
venv/bin/pip install -r requirements.txt

# 5. Create data directory
mkdir -p "$DEPLOY_DIR/data"
chown ubuntu:ubuntu "$DEPLOY_DIR/data"

# 6. Install systemd service
cp /tmp/icecream_repo/deploy/icecream.service /etc/systemd/system/
systemctl daemon-reload
systemctl enable icecream
systemctl restart icecream

# 7. Install Nginx config
cp /tmp/icecream_repo/deploy/nginx.conf /etc/nginx/sites-available/icecream
ln -sf /etc/nginx/sites-available/icecream /etc/nginx/sites-enabled/icecream
nginx -t && systemctl reload nginx

echo ""
echo "Deployment complete."
echo "Check service status: systemctl status icecream"
echo "Check logs: journalctl -u icecream -f"
echo ""
echo "IMPORTANT: Set up .env at $DEPLOY_DIR/.env before starting service."
echo "IMPORTANT: Run certbot for SSL: certbot --nginx -d api.icecream.app"
