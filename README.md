# Kaneki Full SaaS Production Upgrade

## Configuration
Copie `.env.example` vers `.env`.

Variables importantes :
- BOT_TOKEN
- CLIENT_ID
- CLIENT_SECRET
- GUILD_ID
- MONGO_URI
- STRIPE_SECRET
- STRIPE_PRICE_ID

## Discord OAuth
Redirect URI Ã  mettre dans Discord Developer Portal :

http://localhost:3001/auth/discord/callback

Scopes :
- identify
- guilds

## Lancement
Double-clique `launcher.bat`

## URLs
Dashboard : http://localhost:3000
API : http://localhost:3001

## Commandes Discord
/help
/ticket
/giveaway
/balance
/daily
/rank
/premium
