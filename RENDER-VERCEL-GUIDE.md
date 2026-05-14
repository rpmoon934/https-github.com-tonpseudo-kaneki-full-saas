# KANEKI DEPLOY GRATUIT - RENDER + VERCEL

## 1. Push GitHub

Si ton projet n est pas encore envoye:

```powershell
cd "C:\Users\tyron\Documents\botfinal\kaneki-full-saas"
git add .
git commit -m "Render Vercel ready"
git push -u origin main
```

---

## 2. Backend sur Render

Va sur:

https://dashboard.render.com/

Clique:

New + > Web Service

Choisis ton repo GitHub.

Configuration:

Root Directory:
```txt
backend
```

Build Command:
```txt
npm install
```

Start Command:
```txt
node server.js
```

Variables a mettre dans Render backend:

```env
PORT=3001
BOT_TOKEN=TON_TOKEN_BOT
CLIENT_ID=TON_CLIENT_ID_APPLICATION
GUILD_ID=TON_ID_SERVEUR
DISCORD_CLIENT_ID=TON_CLIENT_ID_APPLICATION
DISCORD_CLIENT_SECRET=TON_CLIENT_SECRET
DISCORD_CALLBACK_URL=https://TON-BACKEND.onrender.com/auth/discord/callback
SESSION_SECRET=kaneki-session-secret-change-moi
CLIENT_PORTAL_SECRET=kaneki-client-secret-change-moi
PREMIUM_OWNER_ID=852851653699043338
FRONTEND_URL=https://TON-DASHBOARD.vercel.app
CLIENT_PORTAL_URL=https://TON-DASHBOARD.vercel.app/client
PAYPAL_LINK=https://www.paypal.com/paypalme/StShop461
PAYPAL_USERNAME=kanekisk
```

Apres deploy, copie ton lien backend Render:
```txt
https://TON-BACKEND.onrender.com
```

---

## 3. Bot sur Render

Render > New + > Background Worker

Choisis le meme repo GitHub.

Root Directory:
```txt
bot
```

Build Command:
```txt
npm install
```

Start Command:
```txt
node index.js
```

Variables du bot:

```env
BOT_TOKEN=TON_TOKEN_BOT
CLIENT_ID=TON_CLIENT_ID_APPLICATION
GUILD_ID=TON_ID_SERVEUR
PREMIUM_OWNER_ID=852851653699043338
```

---

## 4. Dashboard sur Vercel

Va sur:

https://vercel.com/new

Importe ton repo GitHub.

Root Directory:
```txt
dashboard
```

Variable Vercel:

```env
NEXT_PUBLIC_API_URL=https://TON-BACKEND.onrender.com
```

Deploy.

---

## 5. Discord Developer Portal

Va sur:

https://discord.com/developers/applications

OAuth2 > Redirects

Ajoute:

```txt
https://TON-BACKEND.onrender.com/auth/discord/callback
```

---

## 6. Lien client final

Tu peux envoyer:

```txt
https://TON-DASHBOARD.vercel.app/client
```

Connexion:
```txt
https://TON-DASHBOARD.vercel.app/client/login
```

Creation compte:
```txt
https://TON-DASHBOARD.vercel.app/client/register
```

---

## Important Render gratuit

Sur le plan gratuit, le backend peut dormir apres inactivite.
Quand quelqu un ouvre le panel, il peut mettre quelques secondes a se reveiller.
