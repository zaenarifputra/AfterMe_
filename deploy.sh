#!/bin/bash
# ═══════════════════════════════════════════════════════════════
# AfterMe Production Deploy Script
# Run this on your VPS after cloning the repo
# Usage: chmod +x deploy.sh && ./deploy.sh
# ═══════════════════════════════════════════════════════════════

set -e

APP_DIR="/var/www/afterme"
DOMAIN="afterme.my.id"

echo ""
echo "╔══════════════════════════════════════╗"
echo "║   AfterMe Production Deploy          ║"
echo "╚══════════════════════════════════════╝"
echo ""

# ── Step 1: System dependencies ──────────────────────────────────
echo "▶ [1/7] Installing system dependencies..."
sudo apt-get update -qq
sudo apt-get install -y -qq curl git nginx certbot python3-certbot-nginx

# ── Step 2: Install Node.js 22 ───────────────────────────────────
echo "▶ [2/7] Setting up Node.js 22..."
if ! command -v node &> /dev/null || [[ "$(node -v)" != v22* ]]; then
  curl -fsSL https://deb.nodesource.com/setup_22.x | sudo -E bash -
  sudo apt-get install -y -qq nodejs
fi
echo "   Node.js $(node -v) ✓"

# ── Step 3: Install PM2 process manager ──────────────────────────
echo "▶ [3/7] Setting up PM2 process manager..."
if ! command -v pm2 &> /dev/null; then
  sudo npm install -g pm2
fi
echo "   PM2 $(pm2 -v) ✓"

# ── Step 4: Clone/pull repo ──────────────────────────────────────
echo "▶ [4/7] Deploying application code..."
if [ -d "$APP_DIR" ]; then
  cd "$APP_DIR"
  git pull origin main
else
  sudo mkdir -p "$APP_DIR"
  sudo chown "$USER:$USER" "$APP_DIR"
  cd "$APP_DIR"
  echo "   ⚠  Please clone your repo into $APP_DIR:"
  echo "      git clone https://github.com/YOUR_USER/AfterMe_.git $APP_DIR"
  echo "      Then run this script again."
  exit 1
fi

# ── Step 5: Build ────────────────────────────────────────────────
echo "▶ [5/7] Installing dependencies & building..."
npm ci
npm run build
echo "   Build complete ✓"

# ── Step 6: Configure environment ────────────────────────────────
echo "▶ [6/7] Checking environment..."
if [ ! -f "$APP_DIR/.env" ]; then
  echo ""
  echo "   ⚠  .env file not found!"
  echo "   Create it with: nano $APP_DIR/.env"
  echo "   Use .env.production as a template."
  echo ""
  cp .env.production .env
  echo "   Created .env from template — please edit it now:"
  echo "   nano $APP_DIR/.env"
  echo ""
  read -p "   Press Enter after you've configured .env..."
fi

# Ensure NODE_ENV=production
if ! grep -q "^NODE_ENV=production" .env; then
  sed -i 's/^NODE_ENV=.*/NODE_ENV=production/' .env 2>/dev/null || echo "NODE_ENV=production" >> .env
fi

# ── Step 7: Start with PM2 ───────────────────────────────────────
echo "▶ [7/7] Starting application with PM2..."
pm2 delete afterme 2>/dev/null || true
pm2 start app.js --name afterme --env production
pm2 save
pm2 startup 2>/dev/null || true

# ── Configure nginx ──────────────────────────────────────────────
echo ""
echo "▶ Configuring nginx reverse proxy..."
sudo cp "$APP_DIR/nginx.conf" /etc/nginx/sites-available/afterme
sudo ln -sf /etc/nginx/sites-available/afterme /etc/nginx/sites-enabled/afterme
sudo rm -f /etc/nginx/sites-enabled/default
sudo nginx -t && sudo systemctl reload nginx
echo "   nginx configured ✓"

# ── SSL (optional) ───────────────────────────────────────────────
echo ""
read -p "▶ Set up free SSL with Let's Encrypt? (y/N): " setup_ssl
if [[ "$setup_ssl" =~ ^[Yy]$ ]]; then
  sudo certbot --nginx -d "$DOMAIN" -d "www.$DOMAIN" --non-interactive --agree-tos --email "admin@$DOMAIN"
  echo "   SSL configured ✓"
fi

# ── Done ─────────────────────────────────────────────────────────
echo ""
echo "╔══════════════════════════════════════╗"
echo "║   ✅ Deploy Complete!                ║"
echo "╚══════════════════════════════════════╝"
echo ""
echo "  App running at: http://$DOMAIN"
echo "  PM2 status:     pm2 status"
echo "  PM2 logs:       pm2 logs afterme"
echo "  Restart app:    pm2 restart afterme"
echo ""
echo "  Useful commands:"
echo "    pm2 monit          — live monitoring"
echo "    pm2 restart afterme — restart after deploy"
echo "    sudo certbot renew  — renew SSL certificate"
echo ""
