const express = require("express");
const fs = require("fs");
const path = require("path");
const router = express.Router();

const DATA_DIR = path.join(__dirname, "..", "data");
const BOT_DATA_DIR = path.join(__dirname, "..", "..", "bot", "data");

if (!fs.existsSync(DATA_DIR)) fs.mkdirSync(DATA_DIR, { recursive: true });
if (!fs.existsSync(BOT_DATA_DIR)) fs.mkdirSync(BOT_DATA_DIR, { recursive: true });

function safeGuildId(guildId) {
  return String(guildId || "default").replace(/[^0-9a-zA-Z_-]/g, "_");
}

function configPath(guildId) {
  return path.join(DATA_DIR, `giveaway-config-${safeGuildId(guildId)}.json`);
}

function giveawaysPath() {
  return path.join(BOT_DATA_DIR, "giveaways.json");
}

const DEFAULT_CONFIG = {
  enabled: true,
  logsChannelId: "",
  managerRoleId: "",
  requiredRoleId: "",
  blacklistRoleId: "",
  minAccountDays: 0,
  embedColor: 5793266,
  autoDmWinner: true,
  premiumOnly: false,
  footer: "Kaneki Giveaway System",
  joinMessage: "Participation validee.",
  alreadyJoinedMessage: "Tu participes deja a ce giveaway.",
  endedMessage: "Ce giveaway est termine.",
  noWinnerMessage: "Aucun participant valide."
};

function readJson(filePath, fallback) {
  try {
    if (!fs.existsSync(filePath)) {
      fs.writeFileSync(filePath, JSON.stringify(fallback, null, 2), "utf8");
      return fallback;
    }

    const parsed = JSON.parse(fs.readFileSync(filePath, "utf8"));
    if (Array.isArray(fallback)) return Array.isArray(parsed) ? parsed : fallback;
    return { ...fallback, ...parsed };
  } catch {
    return fallback;
  }
}

function writeJson(filePath, data) {
  fs.writeFileSync(filePath, JSON.stringify(data, null, 2), "utf8");
}

function getGuildId(req) {
  return req.query.guildId || req.body.guildId || process.env.GUILD_ID || "default";
}

router.get("/config", (req, res) => {
  const guildId = getGuildId(req);
  res.json(readJson(configPath(guildId), DEFAULT_CONFIG));
});

router.post("/config", (req, res) => {
  const guildId = getGuildId(req);
  const body = req.body || {};
  const old = readJson(configPath(guildId), DEFAULT_CONFIG);

  const config = {
    ...old,
    guildId,
    enabled: body.enabled !== false,
    logsChannelId: String(body.logsChannelId || ""),
    managerRoleId: String(body.managerRoleId || ""),
    requiredRoleId: String(body.requiredRoleId || ""),
    blacklistRoleId: String(body.blacklistRoleId || ""),
    minAccountDays: Number(body.minAccountDays || 0),
    embedColor: Number(body.embedColor || 5793266),
    autoDmWinner: body.autoDmWinner !== false,
    premiumOnly: !!body.premiumOnly,
    footer: String(body.footer || DEFAULT_CONFIG.footer).slice(0, 200),
    joinMessage: String(body.joinMessage || DEFAULT_CONFIG.joinMessage).slice(0, 200),
    alreadyJoinedMessage: String(body.alreadyJoinedMessage || DEFAULT_CONFIG.alreadyJoinedMessage).slice(0, 200),
    endedMessage: String(body.endedMessage || DEFAULT_CONFIG.endedMessage).slice(0, 200),
    noWinnerMessage: String(body.noWinnerMessage || DEFAULT_CONFIG.noWinnerMessage).slice(0, 200)
  };

  writeJson(configPath(guildId), config);
  res.json({ ok: true, message: "Configuration giveaways sauvegardee.", config });
});

router.get("/list", (req, res) => {
  const guildId = getGuildId(req);
  const giveaways = readJson(giveawaysPath(), []);
  const filtered = giveaways.filter((g) => String(g.guildId) === String(guildId));
  res.json({ ok: true, giveaways: filtered });
});

router.get("/stats", (req, res) => {
  const guildId = getGuildId(req);
  const giveaways = readJson(giveawaysPath(), []).filter((g) => String(g.guildId) === String(guildId));

  res.json({
    ok: true,
    total: giveaways.length,
    active: giveaways.filter((g) => g.active).length,
    ended: giveaways.filter((g) => !g.active).length,
    participants: giveaways.reduce((acc, g) => acc + (Array.isArray(g.participants) ? g.participants.length : 0), 0),
    winners: giveaways.reduce((acc, g) => acc + (Array.isArray(g.winners) ? g.winners.length : 0), 0)
  });
});

module.exports = router;
