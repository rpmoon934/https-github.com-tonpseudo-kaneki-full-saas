const express = require("express");
const fs = require("fs");
const path = require("path");
const router = express.Router();

const PREMIUM_PATH = path.join(__dirname, "..", "..", "bot", "premium-users.json");

const DEFAULT_PREMIUM = {
  premiumUsers: [],
  adminUsers: [],
  totalAccessUsers: [],
  subscriptions: []
};

function readPremium() {
  try {
    if (!fs.existsSync(PREMIUM_PATH)) {
      fs.writeFileSync(PREMIUM_PATH, JSON.stringify(DEFAULT_PREMIUM, null, 2), "utf8");
      return { ...DEFAULT_PREMIUM };
    }

    const parsed = JSON.parse(fs.readFileSync(PREMIUM_PATH, "utf8"));

    return {
      ownerIds: Array.isArray(parsed.ownerIds) ? parsed.ownerIds : [],
      premiumUsers: Array.isArray(parsed.premiumUsers) ? parsed.premiumUsers : [],
      adminUsers: Array.isArray(parsed.adminUsers) ? parsed.adminUsers : [],
      totalAccessUsers: Array.isArray(parsed.totalAccessUsers) ? parsed.totalAccessUsers : [],
      subscriptions: Array.isArray(parsed.subscriptions) ? parsed.subscriptions : []
    };
  } catch {
    return { ...DEFAULT_PREMIUM };
  }
}

function writePremium(data) {
  fs.writeFileSync(PREMIUM_PATH, JSON.stringify(data, null, 2), "utf8");
}

function addUnique(arr, value) {
  if (!arr.includes(value)) arr.push(value);
}

function activateUser(userId, plan, source, guildId) {
  const data = readPremium();
  const cleanUserId = String(userId || "").replace(/\D/g, "");

  if (!cleanUserId) return { ok: false, error: "userId invalide" };

  if (plan === "total") {
    addUnique(data.totalAccessUsers, cleanUserId);
    addUnique(data.premiumUsers, cleanUserId);
    addUnique(data.adminUsers, cleanUserId);
  } else {
    addUnique(data.premiumUsers, cleanUserId);
  }

  const now = Date.now();
  const expiresAt = plan === "total" ? null : now + 30 * 24 * 60 * 60 * 1000;

  const existing = data.subscriptions.find((s) => s.userId === cleanUserId);
  if (existing) {
    existing.plan = plan;
    existing.source = source;
    existing.guildId = guildId || existing.guildId || null;
    existing.active = true;
    existing.updatedAt = now;
    existing.expiresAt = expiresAt;
  } else {
    data.subscriptions.push({
      userId: cleanUserId,
      guildId: guildId || null,
      plan,
      source,
      active: true,
      createdAt: now,
      updatedAt: now,
      expiresAt
    });
  }

  writePremium(data);
  return { ok: true, premium: data };
}

router.get("/status", (req, res) => {
  const userId = String(req.query.userId || req.user?.id || "").replace(/\D/g, "");
  const data = readPremium();

  res.json({
    ok: true,
    userId,
    isPremium: !!(userId && data.premiumUsers.includes(userId)),
    isAdmin: !!(userId && data.adminUsers.includes(userId)),
    isTotalAccess: !!(userId && data.totalAccessUsers.includes(userId)),
    subscription: data.subscriptions.find((s) => s.userId === userId) || null,
    paypal: {
      link: process.env.PAYPAL_LINK || "https://www.paypal.com/paypalme/StShop461",
      username: process.env.PAYPAL_USERNAME || "kanekisk",
      apiReady: !!(process.env.PAYPAL_CLIENT_ID && process.env.PAYPAL_CLIENT_SECRET && !String(process.env.PAYPAL_CLIENT_ID).includes("TON_"))
    }
  });
});

router.get("/plans", (req, res) => {
  res.json({
    ok: true,
    plans: [
      {
        id: "premium",
        name: "Premium 1 serveur",
        price: "4.99",
        currency: "EUR",
        features: ["Tickets avances", "Bienvenue / au revoir", "Economy + levels", "Panel serveur", "Support standard"]
      },
      {
        id: "total",
        name: "Total Access",
        price: "19.99",
        currency: "EUR",
        features: ["Tous les serveurs", "Acces admin premium", "Commandes premium", "Modules illimites", "Support prioritaire"]
      }
    ]
  });
});

router.post("/manual-activate", (req, res) => {
  const requesterId = String(req.body.requesterId || req.user?.id || "").replace(/\D/g, "");
  const targetUserId = String(req.body.userId || "").replace(/\D/g, "");
  const plan = req.body.plan === "total" ? "total" : "premium";
  const data = readPremium();

  const allowed = requesterId === "852851653699043338" || requesterId === String(process.env.PREMIUM_OWNER_ID || "").replace(/\D/g, "") || data.adminUsers.includes(requesterId) || data.totalAccessUsers.includes(requesterId) || (data.ownerIds || []).includes(requesterId);

  if (!allowed) {
    return res.status(403).json({
      ok: false,
      error: "Acces refuse. Ton ID doit etre owner/admin/totalAccess."
    });
  }

  const result = activateUser(targetUserId, plan, "manual-dashboard", req.body.guildId || null);
  res.json(result.ok ? { ok: true, message: "Premium active.", plan } : result);
});

router.post("/paypal/create-order", async (req, res) => {
  try {
    const clientId = process.env.PAYPAL_CLIENT_ID;
    const secret = process.env.PAYPAL_CLIENT_SECRET;
    const mode = process.env.PAYPAL_MODE === "sandbox" ? "sandbox" : "live";
    const base = mode === "sandbox" ? "https://api-m.sandbox.paypal.com" : "https://api-m.paypal.com";

    if (!clientId || !secret || String(clientId).includes("TON_")) {
      return res.status(400).json({
        ok: false,
        error: "PayPal API non configuree. Ajoute PAYPAL_CLIENT_ID et PAYPAL_CLIENT_SECRET dans .env."
      });
    }

    const userId = String(req.body.userId || req.user?.id || "").replace(/\D/g, "");
    const guildId = String(req.body.guildId || "");
    const plan = req.body.plan === "total" ? "total" : "premium";
    const price = plan === "total" ? "19.99" : "4.99";

    if (!userId) return res.status(400).json({ ok: false, error: "userId manquant" });

    const tokenRes = await fetch(base + "/v1/oauth2/token", {
      method: "POST",
      headers: {
        Authorization: "Basic " + Buffer.from(clientId + ":" + secret).toString("base64"),
        "Content-Type": "application/x-www-form-urlencoded"
      },
      body: "grant_type=client_credentials"
    });

    const tokenData = await tokenRes.json().catch(() => ({}));
    if (!tokenRes.ok) return res.status(400).json({ ok: false, error: "PayPal auth failed", details: tokenData });

    const orderRes = await fetch(base + "/v2/checkout/orders", {
      method: "POST",
      headers: {
        Authorization: "Bearer " + tokenData.access_token,
        "Content-Type": "application/json"
      },
      body: JSON.stringify({
        intent: "CAPTURE",
        purchase_units: [
          {
            amount: { currency_code: "EUR", value: price },
            custom_id: JSON.stringify({ userId, guildId, plan })
          }
        ],
        application_context: {
          brand_name: "Kaneki Bot",
          landing_page: "NO_PREFERENCE",
          user_action: "PAY_NOW",
          return_url: "http://localhost:3000/billing?paypal=success",
          cancel_url: "http://localhost:3000/billing?paypal=cancel"
        }
      })
    });

    const order = await orderRes.json().catch(() => ({}));
    if (!orderRes.ok) return res.status(400).json({ ok: false, error: "PayPal order failed", details: order });

    const approvalUrl = (order.links || []).find((l) => l.rel === "approve")?.href;

    res.json({ ok: true, orderId: order.id, approvalUrl });
  } catch (err) {
    res.status(500).json({ ok: false, error: err.message });
  }
});

router.post("/paypal/webhook", express.json({ type: "*/*" }), (req, res) => {
  try {
    const secret = req.headers["x-kaneki-paypal-secret"];
    const expected = process.env.PAYPAL_WEBHOOK_SECRET || "";

    if (expected && secret !== expected) {
      return res.status(401).json({ ok: false, error: "Webhook secret invalide" });
    }

    const event = req.body || {};
    const eventType = event.event_type || event.type || "UNKNOWN";

    let meta = {};
    const customId = event.resource?.purchase_units?.[0]?.custom_id || event.resource?.custom_id || null;
    if (customId) {
      try { meta = JSON.parse(customId); } catch {}
    }

    if ((eventType.includes("COMPLETED") || eventType.includes("APPROVED")) && meta.userId) {
      const result = activateUser(meta.userId, meta.plan || "premium", "paypal-webhook", meta.guildId || null);
      return res.json({ ok: true, message: "Webhook recu, premium active.", activation: result });
    }

    res.json({ ok: true, message: "Webhook recu sans activation.", eventType });
  } catch (err) {
    res.status(500).json({ ok: false, error: err.message });
  }
});

module.exports = router;

