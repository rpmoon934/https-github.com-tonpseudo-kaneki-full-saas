const express = require("express");
const fs = require("fs");
const path = require("path");
const crypto = require("crypto");
const router = express.Router();

const DATA_DIR = path.join(__dirname, "..", "data");
const CLIENTS_PATH = path.join(DATA_DIR, "clients.json");
const PREMIUM_PATH = path.join(__dirname, "..", "..", "bot", "premium-users.json");

if (!fs.existsSync(DATA_DIR)) fs.mkdirSync(DATA_DIR, { recursive: true });

function readJson(file, fallback) {
  try {
    if (!fs.existsSync(file)) {
      fs.writeFileSync(file, JSON.stringify(fallback, null, 2), "utf8");
      return fallback;
    }
    const parsed = JSON.parse(fs.readFileSync(file, "utf8"));
    return parsed || fallback;
  } catch {
    return fallback;
  }
}

function writeJson(file, data) {
  fs.writeFileSync(file, JSON.stringify(data, null, 2), "utf8");
}

function cleanId(id) {
  return String(id || "").replace(/\D/g, "");
}

function hashPassword(password, salt = crypto.randomBytes(16).toString("hex")) {
  const hash = crypto.pbkdf2Sync(String(password), salt, 100000, 64, "sha512").toString("hex");
  return { salt, hash };
}

function verifyPassword(password, salt, hash) {
  const checked = hashPassword(password, salt).hash;
  return crypto.timingSafeEqual(Buffer.from(checked), Buffer.from(hash));
}

function tokenFor(client) {
  const secret = process.env.CLIENT_PORTAL_SECRET || "kaneki-client-secret";
  const payload = Buffer.from(JSON.stringify({
    id: client.id,
    username: client.username,
    discordId: client.discordId || "",
    iat: Date.now()
  })).toString("base64url");

  const sig = crypto.createHmac("sha256", secret).update(payload).digest("base64url");
  return payload + "." + sig;
}

function readToken(req) {
  const header = req.headers.authorization || "";
  const token = header.replace("Bearer ", "");
  if (!token || !token.includes(".")) return null;

  const [payload, sig] = token.split(".");
  const secret = process.env.CLIENT_PORTAL_SECRET || "kaneki-client-secret";
  const expected = crypto.createHmac("sha256", secret).update(payload).digest("base64url");

  if (sig !== expected) return null;

  try {
    return JSON.parse(Buffer.from(payload, "base64url").toString("utf8"));
  } catch {
    return null;
  }
}

function clients() {
  return readJson(CLIENTS_PATH, []);
}

function saveClients(list) {
  writeJson(CLIENTS_PATH, list);
}

function premiumData() {
  return readJson(PREMIUM_PATH, {
    ownerIds: [],
    premiumUsers: [],
    adminUsers: [],
    totalAccessUsers: [],
    premiumGuilds: [],
    licenses: [],
    subscriptions: [],
    plans: [
      { id: "premium", name: "Premium", price: "4.99", durationDays: 30, maxGuilds: 1 },
      { id: "pro", name: "Premium Pro", price: "9.99", durationDays: 30, maxGuilds: 3 },
      { id: "total", name: "Total Access", price: "19.99", durationDays: 0, maxGuilds: 999 }
    ]
  });
}

function savePremium(data) {
  writeJson(PREMIUM_PATH, data);
}

function createLicenseForClient(client, planId = "premium", guildId = "") {
  const data = premiumData();
  const plan = (data.plans || []).find((p) => p.id === planId) || (data.plans || [])[0] || {
    id: "premium",
    durationDays: 30,
    maxGuilds: 1
  };

  const now = Date.now();
  const expiresAt = plan.durationDays > 0 ? now + plan.durationDays * 24 * 60 * 60 * 1000 : null;
  const key = "KAN-" + crypto.randomBytes(4).toString("hex").toUpperCase() + "-" + crypto.randomBytes(4).toString("hex").toUpperCase();

  const license = {
    id: crypto.randomUUID ? crypto.randomUUID() : crypto.randomBytes(16).toString("hex"),
    key,
    plan: plan.id,
    userId: client.discordId || "",
    clientId: client.id,
    guildId: cleanId(guildId),
    active: true,
    source: "client-portal",
    createdAt: now,
    updatedAt: now,
    expiresAt,
    maxGuilds: plan.maxGuilds
  };

  data.licenses = Array.isArray(data.licenses) ? data.licenses : [];
  data.premiumUsers = Array.isArray(data.premiumUsers) ? data.premiumUsers : [];
  data.premiumGuilds = Array.isArray(data.premiumGuilds) ? data.premiumGuilds : [];
  data.subscriptions = Array.isArray(data.subscriptions) ? data.subscriptions : [];

  data.licenses.push(license);

  if (client.discordId && !data.premiumUsers.includes(client.discordId)) data.premiumUsers.push(client.discordId);
  if (guildId && !data.premiumGuilds.includes(cleanId(guildId))) data.premiumGuilds.push(cleanId(guildId));

  data.subscriptions.push({
    clientId: client.id,
    userId: client.discordId || "",
    guildId: cleanId(guildId),
    plan: plan.id,
    active: true,
    source: "client-portal",
    createdAt: now,
    updatedAt: now,
    expiresAt
  });

  savePremium(data);

  return license;
}

function publicClient(c) {
  return {
    id: c.id,
    username: c.username,
    discordId: c.discordId || "",
    discordTag: c.discordTag || "",
    plan: c.plan || "free",
    paid: !!c.paid,
    createdAt: c.createdAt,
    guilds: c.guilds || []
  };
}

router.post("/register", (req, res) => {
  const username = String(req.body.username || "").trim().toLowerCase();
  const password = String(req.body.password || "");
  const discordId = cleanId(req.body.discordId);
  const discordTag = String(req.body.discordTag || "");

  if (username.length < 3) return res.status(400).json({ ok: false, error: "Nom utilisateur trop court." });
  if (password.length < 6) return res.status(400).json({ ok: false, error: "Mot de passe minimum 6 caracteres." });

  const list = clients();
  if (list.some((c) => c.username === username)) {
    return res.status(400).json({ ok: false, error: "Nom utilisateur deja utilise." });
  }

  const hp = hashPassword(password);
  const client = {
    id: crypto.randomUUID ? crypto.randomUUID() : crypto.randomBytes(16).toString("hex"),
    username,
    passwordHash: hp.hash,
    passwordSalt: hp.salt,
    discordId,
    discordTag,
    plan: "free",
    paid: false,
    guilds: [],
    createdAt: Date.now(),
    updatedAt: Date.now()
  };

  list.push(client);
  saveClients(list);

  res.json({ ok: true, client: publicClient(client), token: tokenFor(client) });
});

router.post("/login", (req, res) => {
  const username = String(req.body.username || "").trim().toLowerCase();
  const password = String(req.body.password || "");

  const list = clients();
  const client = list.find((c) => c.username === username);

  if (!client) return res.status(401).json({ ok: false, error: "Compte introuvable." });

  const ok = verifyPassword(password, client.passwordSalt, client.passwordHash);
  if (!ok) return res.status(401).json({ ok: false, error: "Mot de passe incorrect." });

  res.json({ ok: true, client: publicClient(client), token: tokenFor(client) });
});

router.get("/me", (req, res) => {
  const token = readToken(req);
  if (!token) return res.status(401).json({ ok: false, error: "Non connecte." });

  const list = clients();
  const client = list.find((c) => c.id === token.id);
  if (!client) return res.status(401).json({ ok: false, error: "Compte introuvable." });

  const premium = premiumData();
  const licenses = (premium.licenses || []).filter((l) => l.clientId === client.id || (client.discordId && l.userId === client.discordId));

  res.json({
    ok: true,
    client: publicClient(client),
    licenses,
    paypal: process.env.PAYPAL_LINK || "https://www.paypal.com/paypalme/StShop461"
  });
});

router.post("/link-discord", (req, res) => {
  const token = readToken(req);
  if (!token) return res.status(401).json({ ok: false, error: "Non connecte." });

  const discordId = cleanId(req.body.discordId);
  const discordTag = String(req.body.discordTag || "");

  if (!discordId) return res.status(400).json({ ok: false, error: "Discord ID invalide." });

  const list = clients();
  const client = list.find((c) => c.id === token.id);
  if (!client) return res.status(401).json({ ok: false, error: "Compte introuvable." });

  client.discordId = discordId;
  client.discordTag = discordTag;
  client.updatedAt = Date.now();

  saveClients(list);
  res.json({ ok: true, client: publicClient(client), token: tokenFor(client) });
});

router.post("/mark-paid", (req, res) => {
  const token = readToken(req);
  if (!token) return res.status(401).json({ ok: false, error: "Non connecte." });

  const list = clients();
  const client = list.find((c) => c.id === token.id);
  if (!client) return res.status(401).json({ ok: false, error: "Compte introuvable." });

  const plan = req.body.plan || "premium";
  const guildId = cleanId(req.body.guildId);

  client.plan = plan;
  client.paid = true;
  if (guildId && !(client.guilds || []).includes(guildId)) {
    client.guilds = client.guilds || [];
    client.guilds.push(guildId);
  }
  client.updatedAt = Date.now();

  const license = createLicenseForClient(client, plan, guildId);

  saveClients(list);

  res.json({ ok: true, message: "Paiement marque comme recu, licence activee.", client: publicClient(client), license });
});

router.get("/share-link", (req, res) => {
  res.json({
    ok: true,
    url: process.env.CLIENT_PORTAL_URL || "http://localhost:3000/client",
    register: (process.env.CLIENT_PORTAL_URL || "http://localhost:3000/client") + "/register",
    login: (process.env.CLIENT_PORTAL_URL || "http://localhost:3000/client") + "/login"
  });
});

module.exports = router;
