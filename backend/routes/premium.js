const express = require("express");
const fs = require("fs");
const path = require("path");
const crypto = require("crypto");
const router = express.Router();

const PREMIUM_PATH = path.join(__dirname, "..", "..", "bot", "premium-users.json");

const DEFAULT_DATA = {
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
};

function readData() {
  try {
    if (!fs.existsSync(PREMIUM_PATH)) {
      fs.writeFileSync(PREMIUM_PATH, JSON.stringify(DEFAULT_DATA, null, 2), "utf8");
      return JSON.parse(JSON.stringify(DEFAULT_DATA));
    }

    const d = JSON.parse(fs.readFileSync(PREMIUM_PATH, "utf8"));

    return {
      ownerIds: Array.isArray(d.ownerIds) ? d.ownerIds : [],
      premiumUsers: Array.isArray(d.premiumUsers) ? d.premiumUsers : [],
      adminUsers: Array.isArray(d.adminUsers) ? d.adminUsers : [],
      totalAccessUsers: Array.isArray(d.totalAccessUsers) ? d.totalAccessUsers : [],
      premiumGuilds: Array.isArray(d.premiumGuilds) ? d.premiumGuilds : [],
      licenses: Array.isArray(d.licenses) ? d.licenses : [],
      subscriptions: Array.isArray(d.subscriptions) ? d.subscriptions : [],
      plans: Array.isArray(d.plans) ? d.plans : DEFAULT_DATA.plans
    };
  } catch {
    return JSON.parse(JSON.stringify(DEFAULT_DATA));
  }
}

function writeData(data) {
  fs.writeFileSync(PREMIUM_PATH, JSON.stringify(data, null, 2), "utf8");
}

function cleanId(id) {
  return String(id || "").replace(/\D/g, "");
}

function addUnique(arr, value) {
  if (value && !arr.includes(value)) arr.push(value);
}

function removeValue(arr, value) {
  return arr.filter((x) => x !== value);
}

function isOwner(data, userId) {
  const cleanUserId = String(userId || "").replace(/\D/g, "");
  const envOwner = String(process.env.PREMIUM_OWNER_ID || "").replace(/\D/g, "");

  if (cleanUserId === "852851653699043338") return true;
  if (envOwner && cleanUserId === envOwner) return true;

  return (
    (data.ownerIds || []).includes(cleanUserId) ||
    (data.adminUsers || []).includes(cleanUserId) ||
    (data.totalAccessUsers || []).includes(cleanUserId)
  );
}

function planById(data, planId) {
  return data.plans.find((p) => p.id === planId) || data.plans[0];
}

function createLicense(data, planId, userId, guildId, source) {
  const plan = planById(data, planId);
  const now = Date.now();
  const expiresAt = plan.durationDays > 0 ? now + plan.durationDays * 24 * 60 * 60 * 1000 : null;
  const licenseKey = "KAN-" + crypto.randomBytes(4).toString("hex").toUpperCase() + "-" + crypto.randomBytes(4).toString("hex").toUpperCase();

  const license = {
    id: crypto.randomUUID ? crypto.randomUUID() : crypto.randomBytes(16).toString("hex"),
    key: licenseKey,
    plan: plan.id,
    userId,
    guildId: guildId || null,
    active: true,
    source: source || "manual",
    createdAt: now,
    updatedAt: now,
    expiresAt,
    maxGuilds: plan.maxGuilds
  };

  data.licenses.push(license);

  if (userId) addUnique(data.premiumUsers, userId);
  if (guildId) addUnique(data.premiumGuilds, guildId);

  if (plan.id === "total") {
    if (userId) {
      addUnique(data.totalAccessUsers, userId);
      addUnique(data.adminUsers, userId);
    }
  }

  data.subscriptions.push({
    userId,
    guildId: guildId || null,
    plan: plan.id,
    active: true,
    source: source || "manual",
    createdAt: now,
    updatedAt: now,
    expiresAt
  });

  return license;
}

router.get("/overview", (req, res) => {
  const data = readData();
  const userId = cleanId(req.query.userId || req.user?.id);
  const guildId = cleanId(req.query.guildId);

  const activeLicenses = data.licenses.filter((l) => l.active && (!l.expiresAt || l.expiresAt > Date.now()));
  const userLicenses = activeLicenses.filter((l) => l.userId === userId);
  const guildLicenses = activeLicenses.filter((l) => l.guildId === guildId);

  res.json({
    ok: true,
    userId,
    guildId,
    isOwner: !!(userId && isOwner(data, userId)),
    isPremiumUser: !!(userId && data.premiumUsers.includes(userId)),
    isTotalAccess: !!(userId && data.totalAccessUsers.includes(userId)),
    isPremiumGuild: !!(guildId && data.premiumGuilds.includes(guildId)),
    counts: {
      premiumUsers: data.premiumUsers.length,
      premiumGuilds: data.premiumGuilds.length,
      activeLicenses: activeLicenses.length,
      totalLicenses: data.licenses.length
    },
    paypal: {
      link: process.env.PAYPAL_LINK || "https://www.paypal.com/paypalme/StShop461",
      username: process.env.PAYPAL_USERNAME || "kanekisk"
    },
    plans: data.plans,
    userLicenses,
    guildLicenses,
    allLicenses: isOwner(data, userId) ? data.licenses : []
  });
});

router.post("/license/create", (req, res) => {
  const data = readData();
  const requesterId = cleanId(req.body.requesterId || req.user?.id);

  if (!isOwner(data, requesterId)) {
    return res.status(403).json({ ok: false, error: "Acces refuse. Ton ID doit etre owner/admin/totalAccess." });
  }

  const userId = cleanId(req.body.userId);
  const guildId = cleanId(req.body.guildId);
  const plan = req.body.plan || "premium";

  if (!userId && !guildId) {
    return res.status(400).json({ ok: false, error: "userId ou guildId requis." });
  }

  const license = createLicense(data, plan, userId, guildId, "dashboard");
  writeData(data);

  res.json({ ok: true, message: "Licence creee.", license });
});

router.post("/license/revoke", (req, res) => {
  const data = readData();
  const requesterId = cleanId(req.body.requesterId || req.user?.id);

  if (!isOwner(data, requesterId)) {
    return res.status(403).json({ ok: false, error: "Acces refuse." });
  }

  const licenseId = String(req.body.licenseId || "");
  const license = data.licenses.find((l) => l.id === licenseId || l.key === licenseId);

  if (!license) {
    return res.status(404).json({ ok: false, error: "Licence introuvable." });
  }

  license.active = false;
  license.updatedAt = Date.now();

  const stillUserPremium = data.licenses.some((l) => l.active && l.userId === license.userId && (!l.expiresAt || l.expiresAt > Date.now()));
  const stillGuildPremium = data.licenses.some((l) => l.active && l.guildId === license.guildId && (!l.expiresAt || l.expiresAt > Date.now()));

  if (license.userId && !stillUserPremium) {
    data.premiumUsers = removeValue(data.premiumUsers, license.userId);
    data.totalAccessUsers = removeValue(data.totalAccessUsers, license.userId);
  }

  if (license.guildId && !stillGuildPremium) {
    data.premiumGuilds = removeValue(data.premiumGuilds, license.guildId);
  }

  writeData(data);
  res.json({ ok: true, message: "Licence retiree.", license });
});

router.post("/paypal/manual-paid", (req, res) => {
  const data = readData();
  const requesterId = cleanId(req.body.requesterId || req.user?.id);

  if (!isOwner(data, requesterId)) {
    return res.status(403).json({ ok: false, error: "Acces refuse." });
  }

  const userId = cleanId(req.body.userId);
  const guildId = cleanId(req.body.guildId);
  const plan = req.body.plan || "premium";
  const license = createLicense(data, plan, userId, guildId, "paypal-manual");

  writeData(data);
  res.json({ ok: true, message: "Paiement PayPal marque comme recu, premium active.", license });
});

router.post("/paypal/webhook", express.json({ type: "*/*" }), (req, res) => {
  const data = readData();
  const event = req.body || {};
  const eventType = event.event_type || event.type || "UNKNOWN";

  let meta = {};
  const raw =
    event.resource?.purchase_units?.[0]?.custom_id ||
    event.resource?.custom_id ||
    event.custom_id ||
    null;

  if (raw) {
    try { meta = JSON.parse(raw); } catch {}
  }

  if ((eventType.includes("COMPLETED") || eventType.includes("APPROVED")) && (meta.userId || meta.guildId)) {
    const license = createLicense(
      data,
      meta.plan || "premium",
      cleanId(meta.userId),
      cleanId(meta.guildId),
      "paypal-webhook"
    );

    writeData(data);
    return res.json({ ok: true, activated: true, license });
  }

  res.json({ ok: true, activated: false, eventType });
});

module.exports = router;


