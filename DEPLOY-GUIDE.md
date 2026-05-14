# KANEKI DEPLOY GUIDE GRATUIT

## 1. GitHub

Dans PowerShell:

```powershell
cd "C:\Users\tyron\Documents\bot final\kaneki-full-saas"
git init
git add .
git commit -m "Kaneki SaaS ready"
```

Cree un repo GitHub, puis:

```powershell
git remote add origin TON_LIEN_REPO
git branch -M main
git push -u origin main
```

## 2. Railway Backend

Railway > New Project > Deploy from GitHub.

Service Backend start command:

```txt
node backend/server.js
```

Variables Railway backend:

```env
BOT_TOKEN=...
CLIENT_ID=...
GUILD_ID=...
DISCORD_CLIENT_ID=...
DISCORD_CLIENT_SECRET=...
DISCORD_CALLBACK_URL=https://TON_BACKEND.up.railway.app/auth/discord/callback
SESSION_SECRET=...
CLIENT_PORTAL_SECRET=...
PREMIUM_OWNER_ID=852851653699043338
FRONTEND_URL=https://TON_DASHBOARD.vercel.app
CLIENT_PORTAL_URL=https://TON_DASHBOARD.vercel.app/client
PAYPAL_LINK=https://www.paypal.com/paypalme/StShop461
PAYPAL_USERNAME=kanekisk
```

## 3. Railway Bot

Cree un deuxieme service Railway avec le meme repo.

Start command:

```txt
node bot/index.js
```

Variables Railway bot:

```env
BOT_TOKEN=...
CLIENT_ID=...
GUILD_ID=...
PREMIUM_OWNER_ID=852851653699043338
```

## 4. Vercel Dashboard

Vercel > Add New Project > importe ton GitHub repo.

Root Directory:

```txt
dashboard
```

Variables Vercel:

```env
NEXT_PUBLIC_API_URL=https://TON_BACKEND.up.railway.app
```

## 5. Discord Developer Portal

OAuth2 Redirect URI:

```txt
https://TON_BACKEND.up.railway.app/auth/discord/callback
```

## 6. Lien client final

```txt
https://TON_DASHBOARD.vercel.app/client
```
