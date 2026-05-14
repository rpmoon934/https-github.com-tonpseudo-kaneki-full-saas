const express = require("express");
const fs = require("fs");
const path = require("path");
const router = express.Router();

let Guild;
let Ticket;

try { Guild = require("../models/Guild"); } catch { Guild = null; }
try { Ticket = require("../models/Ticket"); } catch { Ticket = null; }

const DATA_DIR = path.join(__dirname, "..", "data");
if (!fs.existsSync(DATA_DIR)) fs.mkdirSync(DATA_DIR, { recursive: true });

function safeGuildId(guildId) {
  return String(guildId || "default").replace(/[^0-9a-zA-Z_-]/g, "_");
}

function configPath(type, guildId) {
  return path.join(DATA_DIR, `${type}-${safeGuildId(guildId)}.json`);
}

function getGuildId(req) {
  return req.query.guildId || req.body.guildId || process.env.GUILD_ID || "default";
}

function readJson(filePath, fallback) {
  try {
    if (!fs.existsSync(filePath)) {
      writeJson(filePath, fallback);
      return fallback;
    }
    return { ...fallback, ...JSON.parse(fs.readFileSync(filePath, "utf8")) };
  } catch {
    return fallback;
  }
}

function writeJson(filePath, data) {
  fs.writeFileSync(filePath, JSON.stringify(data, null, 2), "utf8");
}

const DEFAULT_TICKET_CONFIG = {
  ticketCategoryId: "",
  panelChannelId: "",
  logsChannelId: "",
  staffRoleId: "",
  panelTitle: "Kaneki Bot - Panel Tickets",
  panelDescription: "Selectionne une raison dans le menu ci-dessous pour ouvrir un ticket.",
  ticketReasons: [
    { id: "legal", label: "Reprise Legale", description: "Reprendre une entreprise legale", emoji: "ðŸ¢", categoryKey: "support" },
    { id: "illegal", label: "Reprise Illegale", description: "Reprendre une cite ou organisation", emoji: "ðŸ”«", categoryKey: "illegal" },
    { id: "staff", label: "Contact Staff", description: "Contacter un membre de l equipe", emoji: "â“", categoryKey: "staff" },
    { id: "apply", label: "Candidature Staff CM", description: "Rejoindre l equipe staff ou community manager", emoji: "ðŸ“¤", categoryKey: "support" },
    { id: "fondation", label: "Contact Fondation", description: "Contacter la fondation", emoji: "ðŸ‘‘", categoryKey: "support" }
  ],
  ticketCategories: [
    { key: "support", name: "Ticket Support", categoryId: "" },
    { key: "illegal", name: "Ticket Dossier Illegal", categoryId: "" },
    { key: "staff", name: "Ticket Plainte Staff / Joueurs", categoryId: "" },
    { key: "boutique", name: "Ticket Boutique", categoryId: "" }
  ]
};

const DEFAULT_ECONOMY_CONFIG = {
  moneyPerMessage: 1,
  dailyReward: 250,
  shopRewards: [
    { id: "vip", name: "VIP Role", price: 1000, description: "Role VIP sur le serveur" },
    { id: "color", name: "Color Role", price: 500, description: "Role couleur personnalise" },
    { id: "box", name: "Mystery Box", price: 250, description: "Recompense surprise" }
  ]
};

const DEFAULT_LEVELS_CONFIG = {
  xpPerMessage: 8,
  xpPerLevel: 100,
  rewards: [
    { level: 5, reward: "Role actif" },
    { level: 10, reward: "Role veteran" },
    { level: 20, reward: "Role elite" }
  ]
};

const DEFAULT_WELCOME_CONFIG = {
  welcomeEnabled: true,
  goodbyeEnabled: true,
  welcomeChannelId: "",
  goodbyeChannelId: "",
  welcomeTitle: "Bienvenue sur le serveur",
  welcomeMessage: "Bienvenue {user} sur {server}. Nous sommes maintenant {count} membres.",
  goodbyeTitle: "Au revoir",
  goodbyeMessage: "{user} a quitte {server}. Nous sommes maintenant {count} membres.",
  welcomeColor: 5793266,
  goodbyeColor: 15158332,
  showAvatar: true,
  showImage: true,
  welcomeImageUrl: "",
  goodbyeImageUrl: ""
};

function discordEmoji(value) {
  const emoji = String(value || "").trim();
  if (!emoji) return undefined;
  return { name: emoji };
}

function cleanSelectOptions(options) {
  return options.map((option) => {
    if (!option.emoji || !option.emoji.name) {
      delete option.emoji;
    }
    return option;
  });
}
function readTicketConfig(guildId) {
  const parsed = readJson(configPath("ticket-config", guildId), DEFAULT_TICKET_CONFIG);
  return {
    ...DEFAULT_TICKET_CONFIG,
    ...parsed,
    ticketReasons: Array.isArray(parsed.ticketReasons) && parsed.ticketReasons.length
      ? parsed.ticketReasons
      : DEFAULT_TICKET_CONFIG.ticketReasons,
    ticketCategories: Array.isArray(parsed.ticketCategories) && parsed.ticketCategories.length
      ? parsed.ticketCategories
      : DEFAULT_TICKET_CONFIG.ticketCategories
  };
}

function readEconomyConfig(guildId) {
  const parsed = readJson(configPath("economy-config", guildId), DEFAULT_ECONOMY_CONFIG);
  return {
    ...DEFAULT_ECONOMY_CONFIG,
    ...parsed,
    shopRewards: Array.isArray(parsed.shopRewards) ? parsed.shopRewards : DEFAULT_ECONOMY_CONFIG.shopRewards
  };
}

function readLevelsConfig(guildId) {
  const parsed = readJson(configPath("levels-config", guildId), DEFAULT_LEVELS_CONFIG);
  return {
    ...DEFAULT_LEVELS_CONFIG,
    ...parsed,
    rewards: Array.isArray(parsed.rewards) ? parsed.rewards : DEFAULT_LEVELS_CONFIG.rewards
  };
}

function readWelcomeConfig(guildId) {
  return readJson(configPath("welcome-config", guildId), DEFAULT_WELCOME_CONFIG);
}

router.get("/stats", async (req, res) => {
  try {
    const guilds = Guild ? await Guild.countDocuments() : 1;
    const tickets = Ticket ? await Ticket.countDocuments() : 0;
    res.json({ status: "online", guilds, tickets, users: 0 });
  } catch {
    res.json({ status: "online", guilds: 1, tickets: 0, users: 0, mongo: "offline" });
  }
});

router.get("/guilds", async (req, res) => {
  try {
    const userGuilds = req.user?.guilds || [];
    const ADMINISTRATOR = 0x8n;
    const MANAGE_GUILD = 0x20n;

    const filtered = userGuilds.filter((guild) => {
      if (guild.owner) return true;
      try {
        const permissions = BigInt(guild.permissions || 0);
        return (permissions & ADMINISTRATOR) === ADMINISTRATOR || (permissions & MANAGE_GUILD) === MANAGE_GUILD;
      } catch {
        return false;
      }
    });

    const mapped = filtered.map((g) => ({
      id: g.id,
      name: g.name,
      icon: g.icon,
      owner: !!g.owner,
      permissions: g.permissions,
      iconUrl: g.icon ? `https://cdn.discordapp.com/icons/${g.id}/${g.icon}.png` : null
    }));

    if (mapped.length > 0) return res.json(mapped);
  } catch {}

  res.json([
    {
      id: process.env.GUILD_ID || "default",
      name: process.env.GUILD_NAME || "District 75",
      icon: null,
      iconUrl: null,
      fallback: true
    }
  ]);
});

router.get("/tickets", async (req, res) => {
  try {
    const tickets = Ticket ? await Ticket.find().sort({ createdAt: -1 }).limit(50) : [];
    res.json(tickets);
  } catch {
    res.json([]);
  }
});

router.get("/tickets/config", (req, res) => {
  res.json(readTicketConfig(getGuildId(req)));
});

router.post("/tickets/config", (req, res) => {
  const guildId = getGuildId(req);
  const body = req.body || {};
  const oldConfig = readTicketConfig(guildId);

  const config = {
    ...oldConfig,
    guildId,
    ticketCategoryId: body.ticketCategoryId || "",
    panelChannelId: body.panelChannelId || "",
    logsChannelId: body.logsChannelId || "",
    staffRoleId: body.staffRoleId || "",
    panelTitle: body.panelTitle || DEFAULT_TICKET_CONFIG.panelTitle,
    panelDescription: body.panelDescription || DEFAULT_TICKET_CONFIG.panelDescription,
    ticketReasons: Array.isArray(body.ticketReasons)
      ? body.ticketReasons.filter(r => r && r.label).map((r, index) => ({
          id: String(r.id || `reason_${index + 1}`).toLowerCase().replace(/[^a-z0-9_]/g, "_"),
          label: String(r.label).slice(0, 80),
          description: String(r.description || "Ouvrir un ticket").slice(0, 100),
          emoji: String(r.emoji || "ðŸŽ«").slice(0, 8),
          categoryKey: String(r.categoryKey || "support").toLowerCase().replace(/[^a-z0-9_]/g, "_")
        }))
      : oldConfig.ticketReasons,
    ticketCategories: Array.isArray(body.ticketCategories)
      ? body.ticketCategories.filter(c => c && c.key).map((c, index) => ({
          key: String(c.key || `category_${index + 1}`).toLowerCase().replace(/[^a-z0-9_]/g, "_"),
          name: String(c.name || "Categorie ticket").slice(0, 80),
          categoryId: String(c.categoryId || "")
        }))
      : (oldConfig.ticketCategories || DEFAULT_TICKET_CONFIG.ticketCategories)
  };

  writeJson(configPath("ticket-config", guildId), config);
  res.json({ ok: true, message: "Configuration tickets sauvegardee.", config });
});

router.post("/tickets/send-panel", async (req, res) => {
  try {
    const guildId = getGuildId(req);
    const config = readTicketConfig(guildId);
    const channelId = req.body.panelChannelId || config.panelChannelId || config.logsChannelId;
    const token = process.env.BOT_TOKEN;

    if (!token || token === "YOUR_BOT_TOKEN") {
      return res.status(400).json({ ok: false, error: "BOT_TOKEN manquant dans le fichier .env" });
    }

    if (!channelId) {
      return res.status(400).json({ ok: false, error: "ID salon panel Discord manquant." });
    }

    const options = cleanSelectOptions(config.ticketReasons.slice(0, 25).map((reason) => ({
      label: reason.label,
      value: reason.id,
      description: reason.description || "Ouvrir un ticket",
      emoji: discordEmoji(reason.emoji || "ðŸŽ«")
    })));

    const payload = {
      embeds: [
        {
          title: config.panelTitle || DEFAULT_TICKET_CONFIG.panelTitle,
          description: config.panelDescription || DEFAULT_TICKET_CONFIG.panelDescription,
          color: 5793266,
          footer: { text: "Kaneki Bot - Createur de bots" }
        }
      ],
      components: [
        {
          type: 1,
          components: [
            {
              type: 3,
              custom_id: "ticket_reason_menu",
              placeholder: "Choisis la raison du ticket",
              min_values: 1,
              max_values: 1,
              options
            }
          ]
        }
      ]
    };

    const response = await fetch(`https://discord.com/api/v10/channels/${channelId}/messages`, {
      method: "POST",
      headers: {
        "Authorization": `Bot ${token}`,
        "Content-Type": "application/json"
      },
      body: JSON.stringify(payload)
    });

    const data = await response.json().catch(() => ({}));

    if (!response.ok) {
      return res.status(response.status).json({ ok: false, error: data.message || "Discord API error", discordCode: data.code, details: data });
    }

    res.json({ ok: true, message: "Panel Discord envoye avec succes.", discord: data });
  } catch (err) {
    res.status(500).json({ ok: false, error: err.message });
  }
});

router.get("/economy/config", (req, res) => {
  res.json(readEconomyConfig(getGuildId(req)));
});

router.post("/economy/config", (req, res) => {
  const guildId = getGuildId(req);
  const body = req.body || {};

  const config = {
    guildId,
    moneyPerMessage: Number(body.moneyPerMessage || 1),
    dailyReward: Number(body.dailyReward || 250),
    shopRewards: Array.isArray(body.shopRewards)
      ? body.shopRewards.map((r, index) => ({
          id: String(r.id || `reward_${index + 1}`).toLowerCase().replace(/[^a-z0-9_]/g, "_"),
          name: String(r.name || "Reward").slice(0, 80),
          price: Number(r.price || 0),
          description: String(r.description || "").slice(0, 200)
        }))
      : DEFAULT_ECONOMY_CONFIG.shopRewards
  };

  writeJson(configPath("economy-config", guildId), config);
  res.json({ ok: true, message: "Configuration economy sauvegardee.", config });
});

router.get("/levels/config", (req, res) => {
  res.json(readLevelsConfig(getGuildId(req)));
});

router.post("/levels/config", (req, res) => {
  const guildId = getGuildId(req);
  const body = req.body || {};

  const config = {
    guildId,
    xpPerMessage: Number(body.xpPerMessage || 8),
    xpPerLevel: Number(body.xpPerLevel || 100),
    rewards: Array.isArray(body.rewards)
      ? body.rewards.map((r) => ({
          level: Number(r.level || 1),
          reward: String(r.reward || "Reward").slice(0, 120)
        }))
      : DEFAULT_LEVELS_CONFIG.rewards
  };

  writeJson(configPath("levels-config", guildId), config);
  res.json({ ok: true, message: "Configuration levels sauvegardee.", config });
});

router.get("/welcome/config", (req, res) => {
  res.json(readWelcomeConfig(getGuildId(req)));
});

router.post("/welcome/config", (req, res) => {
  const guildId = getGuildId(req);
  const body = req.body || {};
  const oldConfig = readWelcomeConfig(guildId);

  const config = {
    ...oldConfig,
    guildId,
    welcomeEnabled: !!body.welcomeEnabled,
    goodbyeEnabled: !!body.goodbyeEnabled,
    welcomeChannelId: body.welcomeChannelId || "",
    goodbyeChannelId: body.goodbyeChannelId || "",
    welcomeTitle: body.welcomeTitle || DEFAULT_WELCOME_CONFIG.welcomeTitle,
    welcomeMessage: body.welcomeMessage || DEFAULT_WELCOME_CONFIG.welcomeMessage,
    goodbyeTitle: body.goodbyeTitle || DEFAULT_WELCOME_CONFIG.goodbyeTitle,
    goodbyeMessage: body.goodbyeMessage || DEFAULT_WELCOME_CONFIG.goodbyeMessage,
    welcomeColor: Number(body.welcomeColor || DEFAULT_WELCOME_CONFIG.welcomeColor),
    goodbyeColor: Number(body.goodbyeColor || DEFAULT_WELCOME_CONFIG.goodbyeColor),
    showAvatar: body.showAvatar !== false,
    showImage: body.showImage !== false,
    welcomeImageUrl: body.welcomeImageUrl || "",
    goodbyeImageUrl: body.goodbyeImageUrl || ""
  };

  writeJson(configPath("welcome-config", guildId), config);
  res.json({ ok: true, message: "Configuration bienvenue/aurevoir sauvegardee.", config });
});


router.post("/discord/test-channel", async (req, res) => {
  try {
    const token = process.env.BOT_TOKEN;
    const channelId = req.body.channelId;

    if (!token) {
      return res.status(400).json({
        ok: false,
        error: "BOT_TOKEN absent du .env lu par le backend"
      });
    }

    if (!channelId) {
      return res.status(400).json({
        ok: false,
        error: "channelId manquant"
      });
    }

    const channelRes = await fetch(`https://discord.com/api/v10/channels/${channelId}`, {
      headers: { Authorization: `Bot ${token}` }
    });

    const channelData = await channelRes.json().catch(() => ({}));

    if (!channelRes.ok) {
      return res.status(channelRes.status).json({
        ok: false,
        step: "GET_CHANNEL",
        status: channelRes.status,
        error: channelData.message || "Impossible de lire le salon",
        details: channelData
      });
    }

    const msgRes = await fetch(`https://discord.com/api/v10/channels/${channelId}/messages`, {
      method: "POST",
      headers: {
        Authorization: `Bot ${token}`,
        "Content-Type": "application/json"
      },
      body: JSON.stringify({
        content: "Test Kaneki: le bot peut envoyer dans ce salon."
      })
    });

    const msgData = await msgRes.json().catch(() => ({}));

    if (!msgRes.ok) {
      return res.status(msgRes.status).json({
        ok: false,
        step: "SEND_MESSAGE",
        status: msgRes.status,
        error: msgData.message || "Impossible d envoyer un message",
        details: msgData
      });
    }

    res.json({
      ok: true,
      message: "Salon valide, token valide, permission envoi OK.",
      channel: {
        id: channelData.id,
        name: channelData.name,
        type: channelData.type,
        guild_id: channelData.guild_id
      }
    });
  } catch (err) {
    res.status(500).json({
      ok: false,
      error: err.message
    });
  }
});

module.exports = router;



