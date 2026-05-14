const express = require("express");
const fs = require("fs");
const path = require("path");
const router = express.Router();

const DATA_DIR = path.join(__dirname, "..", "data");
const CLIENTS_PATH = path.join(DATA_DIR, "clients.json");
const PREMIUM_PATH = path.join(__dirname, "..", "..", "bot", "premium-users.json");

function cleanId(id) {
  return String(id || "").replace(/\D/g, "");
}

function readJson(file, fallback) {
  try {
    if (!fs.existsSync(file)) {
      fs.writeFileSync(file, JSON.stringify(fallback, null, 2), "utf8");
      return fallback;
    }

    return JSON.parse(fs.readFileSync(file, "utf8"));
  } catch {
    return fallback;
  }
}

function writeJson(file, data) {
  fs.writeFileSync(file, JSON.stringify(data, null, 2), "utf8");
}

function readClients() {
  return readJson(CLIENTS_PATH, []);
}

function readPremium() {
  return readJson(PREMIUM_PATH, {
    ownerIds: [],
    premiumUsers: [],
    adminUsers: [],
    totalAccessUsers: [],
    premiumGuilds: [],
    licenses: [],
    subscriptions: [],
    plans: []
  });
}

function writePremium(data) {
  writeJson(PREMIUM_PATH, data);
}

function isOwner(userId) {
  const clean = cleanId(userId);
  const data = readPremium();
  const envOwner = cleanId(process.env.PREMIUM_OWNER_ID);

  return (
    clean === "852851653699043338" ||
    clean === envOwner ||
    (data.ownerIds || []).includes(clean) ||
    (data.adminUsers || []).includes(clean) ||
    (data.totalAccessUsers || []).includes(clean)
  );
}

function safeClient(client) {
  return {
    id: client.id,
    username: client.username,
    discordId: client.discordId || "",
    discordTag: client.discordTag || "",
    plan: client.plan || "free",
    paid: !!client.paid,
    guilds: Array.isArray(client.guilds) ? client.guilds : [],
    createdAt: client.createdAt || null,
    updatedAt: client.updatedAt || null
  };
}

router.get("/overview", (req, res) => {
  const requesterId = cleanId(req.query.requesterId || req.user?.id);

  if (!isOwner(requesterId)) {
    return res.status(403).json({
      ok: false,
      error: "Acces refuse admin clients."
    });
  }

  const clients = readClients();
  const premium = readPremium();

  const safeClients = clients.map((client) => {
    const licenses = (premium.licenses || []).filter(
      (l) => l.clientId === client.id || (client.discordId && l.userId === client.discordId)
    );

    const subscriptions = (premium.subscriptions || []).filter(
      (s) => s.clientId === client.id || (client.discordId && s.userId === client.discordId)
    );

    const activeLicenses = licenses.filter((l) => l.active && (!l.expiresAt || l.expiresAt > Date.now()));

    return {
      ...safeClient(client),
      licenses,
      subscriptions,
      activeLicenses,
      premiumActive: activeLicenses.length > 0 || (client.discordId && (premium.premiumUsers || []).includes(client.discordId)),
      totalAccess: client.discordId && (premium.totalAccessUsers || []).includes(client.discordId)
    };
  });

  res.json({
    ok: true,
    stats: {
      clients: safeClients.length,
      paidClients: safeClients.filter((c) => c.paid).length,
      premiumClients: safeClients.filter((c) => c.premiumActive).length,
      totalLicenses: (premium.licenses || []).length,
      activeLicenses: (premium.licenses || []).filter((l) => l.active).length,
      guilds: new Set(safeClients.flatMap((c) => c.guilds || [])).size
    },
    clients: safeClients,
    plans: premium.plans || []
  });
});

router.post("/client/update", (req, res) => {
  const requesterId = cleanId(req.body.requesterId || req.user?.id);

  if (!isOwner(requesterId)) {
    return res.status(403).json({ ok: false, error: "Acces refuse." });
  }

  const clientId = String(req.body.clientId || "");
  const clients = readClients();
  const client = clients.find((c) => c.id === clientId);

  if (!client) {
    return res.status(404).json({ ok: false, error: "Client introuvable." });
  }

  if (typeof req.body.plan === "string") client.plan = req.body.plan;
  if (typeof req.body.paid === "boolean") client.paid = req.body.paid;
  if (typeof req.body.discordId === "string") client.discordId = cleanId(req.body.discordId);
  if (typeof req.body.discordTag === "string") client.discordTag = String(req.body.discordTag);
  if (Array.isArray(req.body.guilds)) client.guilds = req.body.guilds.map(cleanId).filter(Boolean);

  client.updatedAt = Date.now();

  writeJson(CLIENTS_PATH, clients);
  res.json({ ok: true, message: "Client modifie.", client: safeClient(client) });
});

router.post("/client/delete", (req, res) => {
  const requesterId = cleanId(req.body.requesterId || req.user?.id);

  if (!isOwner(requesterId)) {
    return res.status(403).json({ ok: false, error: "Acces refuse." });
  }

  const clientId = String(req.body.clientId || "");
  const clients = readClients();
  const filtered = clients.filter((c) => c.id !== clientId);

  writeJson(CLIENTS_PATH, filtered);

  res.json({ ok: true, message: "Client supprime." });
});

router.post("/license/toggle", (req, res) => {
  const requesterId = cleanId(req.body.requesterId || req.user?.id);

  if (!isOwner(requesterId)) {
    return res.status(403).json({ ok: false, error: "Acces refuse." });
  }

  const premium = readPremium();
  const licenseId = String(req.body.licenseId || "");
  const license = (premium.licenses || []).find((l) => l.id === licenseId || l.key === licenseId);

  if (!license) {
    return res.status(404).json({ ok: false, error: "Licence introuvable." });
  }

  license.active = !license.active;
  license.updatedAt = Date.now();

  writePremium(premium);
  res.json({ ok: true, message: "Licence modifiee.", license });
});

module.exports = router;
