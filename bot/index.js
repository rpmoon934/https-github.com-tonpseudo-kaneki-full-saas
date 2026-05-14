require("dotenv").config({ path: "../.env" });

const fs = require("fs");
const path = require("path");

const {
  Client,
  GatewayIntentBits,
  REST,
  Routes,
  SlashCommandBuilder,
  ActionRowBuilder,
  ButtonBuilder,
  ButtonStyle,
  EmbedBuilder,
  ChannelType,
  PermissionFlagsBits,
  AttachmentBuilder,
  StringSelectMenuBuilder,
  ModalBuilder,
  TextInputBuilder,
  TextInputStyle
} = require("discord.js");

const { createTranscript } = require("./utils/transcript");

const TOKEN = process.env.BOT_TOKEN;
const CLIENT_ID = process.env.CLIENT_ID;
const GUILD_ID = process.env.GUILD_ID || null;

if (!TOKEN) {
  console.log("ERREUR: BOT_TOKEN manquant dans .env");
  process.exit(1);
}

if (!CLIENT_ID) {
  console.log("ERREUR: CLIENT_ID manquant dans .env");
  process.exit(1);
}

const DATA_DIR = path.join(__dirname, "..", "backend", "data");
if (!fs.existsSync(DATA_DIR)) fs.mkdirSync(DATA_DIR, { recursive: true });

const PREMIUM_PATH = path.join(__dirname, "premium-users.json");
const BOT_REPLY_ROLE_ID = "1313206561644216391";

function safeGuildId(guildId) {
  return String(guildId || "default").replace(/[^0-9a-zA-Z_-]/g, "_");
}

function configPath(type, guildId) {
  return path.join(DATA_DIR, `${type}-${safeGuildId(guildId)}.json`);
}

function readJson(filePath, fallback) {
  try {
    if (!fs.existsSync(filePath)) return fallback;
    return { ...fallback, ...JSON.parse(fs.readFileSync(filePath, "utf8")) };
  } catch {
    return fallback;
  }
}

function readTicketConfig(guildId) {
  return readJson(configPath("ticket-config", guildId), {
    ticketCategoryId: "",
    panelChannelId: "",
    logsChannelId: "",
    staffRoleId: "",
    panelTitle: "Kaneki Bot - Panel Tickets",
    panelDescription: "Selectionne une raison pour ouvrir un ticket.",
    ticketReasons: [
      { id: "support", label: "Support", description: "Contacter le staff", emoji: "ðŸŽ«", categoryKey: "support" }
    ],
    ticketCategories: []
  });
}

function readEconomyConfig(guildId) {
  return readJson(configPath("economy-config", guildId), {
    moneyPerMessage: 1,
    dailyReward: 250,
    shopRewards: []
  });
}

function readLevelsConfig(guildId) {
  return readJson(configPath("levels-config", guildId), {
    xpPerMessage: 8,
    xpPerLevel: 100,
    rewards: []
  });
}

function readWelcomeConfig(guildId) {
  return readJson(configPath("welcome-config", guildId), {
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
  });
}

function readPremiumConfig() {
  try {
    if (!fs.existsSync(PREMIUM_PATH)) {
      const base = { premiumUsers: [], adminUsers: [], totalAccessUsers: [], subscriptions: [] };
      fs.writeFileSync(PREMIUM_PATH, JSON.stringify(base, null, 2), "utf8");
      return base;
    }
    const parsed = JSON.parse(fs.readFileSync(PREMIUM_PATH, "utf8"));
    return {
      premiumUsers: Array.isArray(parsed.premiumUsers) ? parsed.premiumUsers : [],
      adminUsers: Array.isArray(parsed.adminUsers) ? parsed.adminUsers : [],
      totalAccessUsers: Array.isArray(parsed.totalAccessUsers) ? parsed.totalAccessUsers : [],
      subscriptions: Array.isArray(parsed.subscriptions) ? parsed.subscriptions : []
    };
  } catch {
    return { premiumUsers: [], adminUsers: [], totalAccessUsers: [], subscriptions: [] };
  }
}

function writePremiumConfig(data) {
  fs.writeFileSync(PREMIUM_PATH, JSON.stringify(data, null, 2), "utf8");
}

function isPremium(userId) {
  const config = readPremiumConfig();
  return (config.premiumUsers || []).includes(userId) || (config.totalAccessUsers || []).includes(userId);
}

function isBotAdmin(member, userId) {
  const config = readPremiumConfig();
  if ((config.adminUsers || []).includes(userId)) return true;
  if ((config.totalAccessUsers || []).includes(userId)) return true;
  if ((config.premiumUsers || []).includes(userId)) return true;
  if (member && member.permissions && member.permissions.has(PermissionFlagsBits.Administrator)) return true;
  return false;
}

const client = new Client({
  intents: [
    GatewayIntentBits.Guilds,
    GatewayIntentBits.GuildMessages,
    GatewayIntentBits.MessageContent,
    GatewayIntentBits.GuildMembers
  ]
});

const economy = new Map();
const levels = new Map();
const spam = new Map();
const dailyCooldown = new Map();
const giveaways = new Map();

const commands = [
  new SlashCommandBuilder().setName("help").setDescription("Afficher l aide Kaneki Bot"),
  new SlashCommandBuilder().setName("ticket").setDescription("Afficher le panel tickets"),
  new SlashCommandBuilder().setName("ping").setDescription("Voir la latence du bot"),
  new SlashCommandBuilder().setName("giveaway").setDescription("Lancer un giveaway simple").addStringOption(o => o.setName("prix").setDescription("Prix").setRequired(true)),
  new SlashCommandBuilder().setName("giveaway-create").setDescription("Creer un giveaway PRO").addStringOption(o => o.setName("prix").setDescription("Prix").setRequired(true)).addStringOption(o => o.setName("duree").setDescription("Ex: 30s, 10m, 1h, 1d").setRequired(true)).addIntegerOption(o => o.setName("gagnants").setDescription("Nombre de gagnants").setRequired(false)).addChannelOption(o => o.setName("salon").setDescription("Salon du giveaway").setRequired(false)).addStringOption(o => o.setName("image").setDescription("URL image").setRequired(false)),
  new SlashCommandBuilder().setName("giveaway-list").setDescription("Liste les giveaways actifs"),
  new SlashCommandBuilder().setName("giveaway-end").setDescription("Terminer un giveaway").addStringOption(o => o.setName("id").setDescription("ID du giveaway").setRequired(true)),
  new SlashCommandBuilder().setName("giveaway-reroll").setDescription("Reroll un giveaway").addStringOption(o => o.setName("id").setDescription("ID du giveaway").setRequired(true)),
  new SlashCommandBuilder().setName("balance").setDescription("Voir ton argent").addUserOption(o => o.setName("user").setDescription("Utilisateur").setRequired(false)),
  new SlashCommandBuilder().setName("daily").setDescription("Recuperer ta recompense quotidienne"),
  new SlashCommandBuilder().setName("rank").setDescription("Voir ton niveau").addUserOption(o => o.setName("user").setDescription("Utilisateur").setRequired(false)),
  new SlashCommandBuilder().setName("premium").setDescription("Voir les offres premium"),
  new SlashCommandBuilder().setName("serverinfo").setDescription("Infos du serveur"),
  new SlashCommandBuilder().setName("avatar").setDescription("Voir ton avatar").addUserOption(o => o.setName("user").setDescription("Utilisateur").setRequired(false)),
  new SlashCommandBuilder().setName("addmoney").setDescription("Admin: donner de l argent").addUserOption(o => o.setName("user").setDescription("Utilisateur").setRequired(true)).addIntegerOption(o => o.setName("amount").setDescription("Montant").setRequired(true)),
  new SlashCommandBuilder().setName("setmoney").setDescription("Admin: definir l argent").addUserOption(o => o.setName("user").setDescription("Utilisateur").setRequired(true)).addIntegerOption(o => o.setName("amount").setDescription("Montant").setRequired(true)),
  new SlashCommandBuilder().setName("addxp").setDescription("Admin: donner de l XP").addUserOption(o => o.setName("user").setDescription("Utilisateur").setRequired(true)).addIntegerOption(o => o.setName("amount").setDescription("Montant XP").setRequired(true)),
  new SlashCommandBuilder().setName("setxp").setDescription("Admin: definir l XP").addUserOption(o => o.setName("user").setDescription("Utilisateur").setRequired(true)).addIntegerOption(o => o.setName("amount").setDescription("Montant XP").setRequired(true)),
  new SlashCommandBuilder().setName("addpremium").setDescription("Admin: donner le premium").addUserOption(o => o.setName("user").setDescription("Utilisateur").setRequired(true)).addStringOption(o => o.setName("plan").setDescription("premium ou total").setRequired(false)),
  new SlashCommandBuilder().setName("removepremium").setDescription("Admin: retirer le premium").addUserOption(o => o.setName("user").setDescription("Utilisateur").setRequired(true)),
  new SlashCommandBuilder().setName("premiumlist").setDescription("Admin: liste premium")
].map(c => c.toJSON());

async function deployCommands() {
  const rest = new REST({ version: "10" }).setToken(TOKEN);
  if (GUILD_ID && GUILD_ID !== "YOUR_GUILD_ID") {
    await rest.put(Routes.applicationGuildCommands(CLIENT_ID, GUILD_ID), { body: commands });
  } else {
    await rest.put(Routes.applicationCommands(CLIENT_ID), { body: commands });
  }
  console.log("Slash commands Kaneki deployees");
}


function giveawayConfigPath(guildId) {
  return path.join(DATA_DIR, `giveaway-config-${safeGuildId(guildId)}.json`);
}

function giveawaysStorePath() {
  return path.join(__dirname, "data", "giveaways.json");
}

function readGiveawayConfig(guildId) {
  return readJson(giveawayConfigPath(guildId), {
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
  });
}

function readGiveawaysStore() {
  try {
    const filePath = giveawaysStorePath();
    if (!fs.existsSync(filePath)) {
      fs.writeFileSync(filePath, "[]", "utf8");
      return [];
    }

    const parsed = JSON.parse(fs.readFileSync(filePath, "utf8"));
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

function writeGiveawaysStore(items) {
  const filePath = giveawaysStorePath();
  fs.writeFileSync(filePath, JSON.stringify(items, null, 2), "utf8");
}

function parseDuration(input) {
  const raw = String(input || "1h").toLowerCase().trim();
  const match = raw.match(/^(\d+)(s|m|h|d|j)$/);
  if (!match) return 60 * 60 * 1000;

  const n = Number(match[1]);
  const unit = match[2];

  if (unit === "s") return n * 1000;
  if (unit === "m") return n * 60 * 1000;
  if (unit === "h") return n * 60 * 60 * 1000;
  if (unit === "d" || unit === "j") return n * 24 * 60 * 60 * 1000;

  return 60 * 60 * 1000;
}

function canManageGiveaway(member, userId, config) {
  if (isBotAdmin(member, userId)) return true;
  if (config.managerRoleId && member?.roles?.cache?.has(config.managerRoleId)) return true;
  return false;
}

function pickWinners(participants, count) {
  const pool = [...participants];
  const winners = [];

  while (pool.length && winners.length < count) {
    const index = Math.floor(Math.random() * pool.length);
    winners.push(pool.splice(index, 1)[0]);
  }

  return winners;
}

async function saveGiveawayRecord(record) {
  const all = readGiveawaysStore();
  const index = all.findIndex((g) => g.id === record.id);
  if (index >= 0) all[index] = record;
  else all.push(record);
  writeGiveawaysStore(all);
}

async function endGiveaway(giveawayId, client) {
  const all = readGiveawaysStore();
  const giveaway = all.find((g) => g.id === giveawayId);

  if (!giveaway || !giveaway.active) return;

  giveaway.active = false;
  giveaway.endedAt = Date.now();

  const participants = Array.isArray(giveaway.participants) ? giveaway.participants : [];
  const winners = pickWinners(participants, giveaway.winnerCount || 1);
  giveaway.winners = winners;

  writeGiveawaysStore(all);

  const guild = await client.guilds.fetch(giveaway.guildId).catch(() => null);
  if (!guild) return;

  const channel = await guild.channels.fetch(giveaway.channelId).catch(() => null);
  if (!channel) return;

  const winnerText = winners.length ? winners.map((id) => "<@" + id + ">").join(", ") : "Aucun gagnant";

  const endEmbed = new EmbedBuilder()
    .setTitle("Giveaway termine")
    .setDescription(
      "Prix : **" + giveaway.prize + "**\n" +
      "Participants : **" + participants.length + "**\n" +
      "Gagnant(s) : " + winnerText
    )
    .setColor(0xFACC15)
    .setFooter({ text: "Kaneki Giveaway System" })
    .setTimestamp();

  const disabledRow = new ActionRowBuilder().addComponents(
    new ButtonBuilder()
      .setCustomId("giveaway_ended")
      .setLabel("Giveaway termine")
      .setStyle(ButtonStyle.Secondary)
      .setDisabled(true)
  );

  const msg = await channel.messages.fetch(giveaway.messageId).catch(() => null);
  if (msg) await msg.edit({ embeds: [endEmbed], components: [disabledRow] }).catch(() => {});

  if (winners.length) {
    await channel.send({
      content: "Giveaway termine ! Gagnant(s) : " + winnerText,
      embeds: [endEmbed]
    }).catch(() => {});
  } else {
    await channel.send(giveaway.noWinnerMessage || "Aucun participant valide.").catch(() => {});
  }

  const config = readGiveawayConfig(giveaway.guildId);

  if (config.autoDmWinner) {
    for (const id of winners) {
      const user = await client.users.fetch(id).catch(() => null);
      if (user) {
        await user.send({
          embeds: [
            new EmbedBuilder()
              .setTitle("Giveaway gagne")
              .setDescription("Tu as gagne **" + giveaway.prize + "** sur **" + guild.name + "**.")
              .setColor(0xFACC15)
              .setTimestamp()
          ]
        }).catch(() => {});
      }
    }
  }

  if (config.logsChannelId) {
    const logs = await guild.channels.fetch(config.logsChannelId).catch(() => null);
    if (logs) {
      await logs.send({
        embeds: [
          new EmbedBuilder()
            .setTitle("Logs Giveaway")
            .setDescription(
              "Giveaway termine\n" +
              "Prix : **" + giveaway.prize + "**\n" +
              "Participants : **" + participants.length + "**\n" +
              "Gagnants : " + winnerText
            )
            .setColor(0x5865F2)
            .setTimestamp()
        ]
      }).catch(() => {});
    }
  }
}
function userKey(guildId, userId) {
  return `${guildId}:${userId}`;
}

function getMoney(guildId, userId) {
  return economy.get(userKey(guildId, userId)) || 0;
}

function setMoney(guildId, userId, amount) {
  economy.set(userKey(guildId, userId), Math.max(0, amount));
}

function addMoney(guildId, userId, amount) {
  setMoney(guildId, userId, getMoney(guildId, userId) + amount);
}

function getXp(guildId, userId) {
  return levels.get(userKey(guildId, userId)) || 0;
}

function setXp(guildId, userId, amount) {
  levels.set(userKey(guildId, userId), Math.max(0, amount));
}

function addXp(guildId, userId, amount) {
  setXp(guildId, userId, getXp(guildId, userId) + amount);
}

function getLevelFromXp(guildId, xp) {
  const config = readLevelsConfig(guildId);
  return Math.floor(xp / Math.max(1, Number(config.xpPerLevel || 100))) + 1;
}

function getTicketParent(config, reason) {
  const categories = Array.isArray(config.ticketCategories) ? config.ticketCategories : [];
  const categoryKey = reason && reason.categoryKey ? reason.categoryKey : "support";
  const found = categories.find(c => c.key === categoryKey && c.categoryId);
  return found && found.categoryId ? found.categoryId : (config.ticketCategoryId || null);
}

function getTicketCreatorId(channel) {
  const topic = channel.topic || "";
  const match = topic.match(/creator:(\d+)/);
  return match ? match[1] : null;
}


function canUseBotReply(member, userId) {
  if (isBotAdmin(member, userId)) return true;
  if (!member || !member.roles || !member.roles.cache) return false;
  return member.roles.cache.has(BOT_REPLY_ROLE_ID);
}
function renderTemplate(text, member) {
  return String(text || "")
    .replaceAll("{user}", String(member.user))
    .replaceAll("{username}", member.user.username)
    .replaceAll("{tag}", member.user.tag)
    .replaceAll("{server}", member.guild.name)
    .replaceAll("{count}", String(member.guild.memberCount));
}

async function sendWelcomeGoodbye(member, type) {
  const config = readWelcomeConfig(member.guild.id);
  const isWelcome = type === "welcome";
  if (isWelcome && !config.welcomeEnabled) return;
  if (!isWelcome && !config.goodbyeEnabled) return;

  const channelId = isWelcome ? config.welcomeChannelId : config.goodbyeChannelId;
  if (!channelId) return;

  const channel = await member.guild.channels.fetch(channelId).catch(() => null);
  if (!channel) return;

  const embed = new EmbedBuilder()
    .setTitle(renderTemplate(isWelcome ? config.welcomeTitle : config.goodbyeTitle, member))
    .setDescription(renderTemplate(isWelcome ? config.welcomeMessage : config.goodbyeMessage, member))
    .setColor(Number(isWelcome ? config.welcomeColor : config.goodbyeColor) || 5793266)
    .setTimestamp();

  if (config.showAvatar) embed.setThumbnail(member.user.displayAvatarURL({ size: 256 }));

  const imageUrl = isWelcome ? config.welcomeImageUrl : config.goodbyeImageUrl;
  if (config.showImage && imageUrl) embed.setImage(imageUrl);

  await channel.send({ embeds: [embed] }).catch(() => {});
}

client.once("ready", async () => {
  console.log("Kaneki Bot connecte : " + client.user.tag);
  await deployCommands().catch(console.error);
  const activeGiveaways = readGiveawaysStore().filter((g) => g.active);
  console.log("Reprise giveaways actifs: " + activeGiveaways.length);
  for (const g of activeGiveaways) {
    const delay = Math.max(2000, Number(g.endAt || 0) - Date.now());
    setTimeout(() => endGiveaway(g.id, client).catch(console.error), delay);
  }
});

client.on("messageCreate", async (m) => {
  if (m.author.bot || !m.guild) return;

  const ecoConfig = readEconomyConfig(m.guild.id);
  const levelConfig = readLevelsConfig(m.guild.id);

  addMoney(m.guild.id, m.author.id, Number(ecoConfig.moneyPerMessage || 1));
  addXp(m.guild.id, m.author.id, Number(levelConfig.xpPerMessage || 8));

  const key = userKey(m.guild.id, m.author.id);
  const count = (spam.get(key) || 0) + 1;
  spam.set(key, count);

  if (count > 6) {
    await m.member.timeout(60000, "Anti spam Kaneki").catch(() => {});
    await m.channel.send("Anti-raid: " + String(m.author) + " a ete timeout 1 minute.").catch(() => {});
    spam.delete(key);
  }

  setTimeout(() => spam.delete(key), 5000);
});

client.on("guildMemberAdd", async (member) => {
  await sendWelcomeGoodbye(member, "welcome");
});

client.on("guildMemberRemove", async (member) => {
  await sendWelcomeGoodbye(member, "goodbye");
});

client.on("interactionCreate", async (i) => {
  try {
    if (i.isChatInputCommand()) {
      if (i.commandName === "help") {
        const embed = new EmbedBuilder()
          .setTitle("Kaneki Bot - Createur de bots")
          .setDescription([
            "**General**: /help, /ping, /serverinfo, /avatar",
            "**Tickets**: /ticket",
            "**Giveaway**: /giveaway",
            "**Economy**: /balance, /daily, /addmoney, /setmoney",
            "**Levels**: /rank, /addxp, /setxp",
            "**Premium**: /premium, /addpremium, /removepremium, /premiumlist"
          ].join("\n"))
          .setColor(0x5865F2);
        return i.reply({ embeds: [embed], ephemeral: true });
      }

      if (i.commandName === "ping") return i.reply("Pong : " + (Date.now() - i.createdTimestamp) + "ms");
      if (i.commandName === "serverinfo") return i.reply("Serveur : " + i.guild.name + "\nMembres : " + i.guild.memberCount);

      if (i.commandName === "avatar") {
        const target = i.options.getUser("user") || i.user;
        return i.reply(target.displayAvatarURL({ size: 1024 }));
      }

      if (i.commandName === "premium") {
        if (isPremium(i.user.id)) {
          return i.reply({
            embeds: [new EmbedBuilder().setTitle("Kaneki Premium").setDescription("Total Access actif sur ton compte Kaneki.").setColor(0xFACC15)],
            ephemeral: true
          });
        }

        const row = new ActionRowBuilder().addComponents(
          new ButtonBuilder().setLabel("Acheter avec PayPal").setStyle(ButtonStyle.Link).setURL("https://www.paypal.com/paypalme/StShop461"),
          new ButtonBuilder().setLabel("Autre paiement: DM @kanekisk").setStyle(ButtonStyle.Secondary).setCustomId("premium_dm_info")
        );

        const embed = new EmbedBuilder()
          .setTitle("Kaneki Premium")
          .setDescription("Abonnement non acquis. Veuillez vous le procurer avec PayPal ou contacter @kanekisk pour un autre paiement.")
          .addFields(
            { name: "PayPal", value: "https://www.paypal.com/paypalme/StShop461" },
            { name: "Autre paiement", value: "Veuillez DM @kanekisk" }
          )
          .setColor(0xFACC15);

        return i.reply({ embeds: [embed], components: [row], ephemeral: true });
      }

      if (i.commandName === "ticket") {
        const config = readTicketConfig(i.guild.id);
        const reasons = config.ticketReasons || [];

        if (!reasons.length) {
          return i.reply({ content: "Aucune raison de ticket configuree dans le panel.", ephemeral: true });
        }

        const menu = new StringSelectMenuBuilder()
          .setCustomId("ticket_reason_menu")
          .setPlaceholder("Choisis la raison du ticket")
          .addOptions(reasons.slice(0, 25).map(reason => ({
            label: reason.label || "Ticket",
            value: reason.id || "support",
            description: reason.description || "Ouvrir un ticket"
          })));

        return i.reply({
          embeds: [
            new EmbedBuilder()
              .setTitle(config.panelTitle || "Kaneki Bot - Panel Tickets")
              .setDescription(config.panelDescription || "Selectionne une raison pour ouvrir un ticket.")
              .setColor(0x5865F2)
          ],
          components: [new ActionRowBuilder().addComponents(menu)]
        });
      }

      if (i.commandName === "giveaway") {
        const prize = i.options.getString("prix");
        return createGiveawayCommand(i, {
          prize,
          duration: "30s",
          winnerCount: 1,
          targetChannel: i.channel,
          image: ""
        });
      }


      if (i.commandName === "giveaway-create") {
        const config = readGiveawayConfig(i.guild.id);

        if (!config.enabled) {
          return i.reply({ content: "Les giveaways sont desactives sur ce serveur.", ephemeral: true });
        }

        if (!canManageGiveaway(i.member, i.user.id, config)) {
          return i.reply({ content: "Tu n as pas la permission de creer des giveaways.", ephemeral: true });
        }

        const prize = i.options.getString("prix");
        const duration = i.options.getString("duree");
        const winnerCount = Math.max(1, Math.min(20, i.options.getInteger("gagnants") || 1));
        const targetChannel = i.options.getChannel("salon") || i.channel;
        const image = i.options.getString("image") || "";

        return createGiveawayCommand(i, { prize, duration, winnerCount, targetChannel, image });
      }

      if (i.commandName === "giveaway-list") {
        const all = readGiveawaysStore().filter((g) => g.guildId === i.guild.id && g.active);

        if (!all.length) {
          return i.reply({ content: "Aucun giveaway actif.", ephemeral: true });
        }

        const text = all.map((g) => "- `" + g.id + "` | " + g.prize + " | participants: " + (g.participants?.length || 0)).join("\n");
        return i.reply({ content: text.slice(0, 1900), ephemeral: true });
      }

      if (i.commandName === "giveaway-end") {
        const config = readGiveawayConfig(i.guild.id);

        if (!canManageGiveaway(i.member, i.user.id, config)) {
          return i.reply({ content: "Tu n as pas la permission de terminer des giveaways.", ephemeral: true });
        }

        const id = i.options.getString("id");
        await endGiveaway(id, i.client);
        return i.reply({ content: "Giveaway termine si l ID etait valide.", ephemeral: true });
      }

      if (i.commandName === "giveaway-reroll") {
        const config = readGiveawayConfig(i.guild.id);

        if (!canManageGiveaway(i.member, i.user.id, config)) {
          return i.reply({ content: "Tu n as pas la permission de reroll des giveaways.", ephemeral: true });
        }

        const id = i.options.getString("id");
        const all = readGiveawaysStore();
        const giveaway = all.find((g) => g.id === id);

        if (!giveaway || !Array.isArray(giveaway.participants) || !giveaway.participants.length) {
          return i.reply({ content: "Giveaway introuvable ou sans participant.", ephemeral: true });
        }

        const winners = pickWinners(giveaway.participants, giveaway.winnerCount || 1);
        giveaway.winners = winners;
        giveaway.updatedAt = Date.now();
        writeGiveawaysStore(all);

        return i.reply("Nouveau gagnant : " + winners.map((w) => "<@" + w + ">").join(", "));
      }
      if (i.commandName === "balance") {
        const target = i.options.getUser("user") || i.user;
        return i.reply("Balance de " + String(target) + ": **" + getMoney(i.guild.id, target.id) + " coins**");
      }

      if (i.commandName === "daily") {
        const ecoConfig = readEconomyConfig(i.guild.id);
        const key = userKey(i.guild.id, i.user.id);
        const last = dailyCooldown.get(key) || 0;
        const now = Date.now();

        if (now - last < 86400000) {
          return i.reply({ content: "Tu as deja recupere ton daily aujourd hui.", ephemeral: true });
        }

        dailyCooldown.set(key, now);
        addMoney(i.guild.id, i.user.id, Number(ecoConfig.dailyReward || 250));
        return i.reply("Tu as recu **" + (ecoConfig.dailyReward || 250) + " coins**.");
      }

      if (i.commandName === "rank") {
        const target = i.options.getUser("user") || i.user;
        const xp = getXp(i.guild.id, target.id);
        const level = getLevelFromXp(i.guild.id, xp);
        return i.reply("Niveau de " + String(target) + ": **" + level + "** | XP : **" + xp + "**");
      }

      if (["addpremium", "removepremium", "premiumlist"].includes(i.commandName)) {
        if (!isBotAdmin(i.member, i.user.id)) {
          return i.reply({ content: "Tu n as pas la permission premium admin.", ephemeral: true });
        }

        const data = readPremiumConfig();

        if (i.commandName === "premiumlist") {
          return i.reply({
            content: "PremiumUsers: " + (data.premiumUsers || []).join(", ") + "\nTotalAccessUsers: " + (data.totalAccessUsers || []).join(", "),
            ephemeral: true
          });
        }

        const target = i.options.getUser("user");

        if (i.commandName === "addpremium") {
          const plan = i.options.getString("plan") || "premium";
          if (!data.premiumUsers.includes(target.id)) data.premiumUsers.push(target.id);

          if (plan === "total") {
            if (!data.totalAccessUsers.includes(target.id)) data.totalAccessUsers.push(target.id);
            if (!data.adminUsers.includes(target.id)) data.adminUsers.push(target.id);
          }

          writePremiumConfig(data);
          return i.reply({ content: "Premium active pour " + target.tag + " plan: " + plan, ephemeral: true });
        }

        if (i.commandName === "removepremium") {
          data.premiumUsers = (data.premiumUsers || []).filter(id => id !== target.id);
          data.totalAccessUsers = (data.totalAccessUsers || []).filter(id => id !== target.id);
          data.adminUsers = (data.adminUsers || []).filter(id => id !== target.id);
          writePremiumConfig(data);
          return i.reply({ content: "Premium retire pour " + target.tag, ephemeral: true });
        }
      }

      if (["addmoney", "setmoney", "addxp", "setxp"].includes(i.commandName)) {
        if (!isBotAdmin(i.member, i.user.id)) {
          return i.reply({ content: "Tu n as pas la permission d utiliser cette commande.", ephemeral: true });
        }

        const target = i.options.getUser("user");
        const amount = i.options.getInteger("amount");
        if (amount < 0) return i.reply({ content: "Le montant doit etre positif.", ephemeral: true });

        if (i.commandName === "addmoney") {
          addMoney(i.guild.id, target.id, amount);
          return i.reply("Ajout de **" + amount + " coins** a " + String(target) + ". Nouvelle balance: **" + getMoney(i.guild.id, target.id) + "**");
        }

        if (i.commandName === "setmoney") {
          setMoney(i.guild.id, target.id, amount);
          return i.reply("Balance de " + String(target) + " definie a **" + amount + " coins**.");
        }

        if (i.commandName === "addxp") {
          addXp(i.guild.id, target.id, amount);
          return i.reply("Ajout de **" + amount + " XP** a " + String(target) + ". Total XP: **" + getXp(i.guild.id, target.id) + "**");
        }

        if (i.commandName === "setxp") {
          setXp(i.guild.id, target.id, amount);
          return i.reply("XP de " + String(target) + " defini a **" + amount + "**.");
        }
      }
    }

    if (i.isStringSelectMenu()) {
      if (i.customId === "ticket_reason_menu") {
        const config = readTicketConfig(i.guild.id);
        const selected = i.values[0];
        const reason = (config.ticketReasons || []).find(r => r.id === selected) || {
          id: "support",
          label: "Support",
          description: "Ticket support",
          categoryKey: "support"
        };
        return createTicket(i, reason);
      }
    }

    if (i.isButton()) {
      if (i.customId && i.customId.startsWith("giveaway_join_")) {
        const giveawayId = i.customId.replace("giveaway_join_", "");
        const all = readGiveawaysStore();
        const giveaway = all.find((g) => String(g.id) === String(giveawayId));
        const config = readGiveawayConfig(i.guild.id);

        if (!giveaway) {
          return i.reply({ content: "Giveaway introuvable. Relance un nouveau giveaway.", ephemeral: true });
        }

        if (!giveaway.active) {
          return i.reply({ content: config.endedMessage || "Ce giveaway est termine.", ephemeral: true });
        }

        if (Number(giveaway.endAt || 0) <= Date.now()) {
          await endGiveaway(giveaway.id, i.client);
          return i.reply({ content: config.endedMessage || "Ce giveaway est termine.", ephemeral: true }).catch(() => {});
        }

        if (config.blacklistRoleId && i.member?.roles?.cache?.has(config.blacklistRoleId)) {
          return i.reply({ content: "Tu ne peux pas participer a ce giveaway.", ephemeral: true });
        }

        if (config.requiredRoleId && !i.member?.roles?.cache?.has(config.requiredRoleId)) {
          return i.reply({ content: "Tu n as pas le role requis pour participer.", ephemeral: true });
        }

        if (config.minAccountDays > 0) {
          const ageDays = Math.floor((Date.now() - i.user.createdTimestamp) / (24 * 60 * 60 * 1000));
          if (ageDays < config.minAccountDays) {
            return i.reply({ content: "Ton compte est trop recent pour participer.", ephemeral: true });
          }
        }

        giveaway.participants = Array.isArray(giveaway.participants) ? giveaway.participants : [];

        if (giveaway.participants.includes(i.user.id)) {
          return i.reply({ content: config.alreadyJoinedMessage || "Tu participes deja a ce giveaway.", ephemeral: true });
        }

        giveaway.participants.push(i.user.id);
        giveaway.updatedAt = Date.now();

        const index = all.findIndex((g) => String(g.id) === String(giveaway.id));
        if (index >= 0) all[index] = giveaway;

        writeGiveawaysStore(all);
        giveaways.set(giveaway.id, giveaway);

        return i.reply({ content: config.joinMessage || "Participation validee.", ephemeral: true });
      }
      // KANEKI_GIVEAWAY_JOIN_PRO_HANDLER
      if (i.customId && i.customId.startsWith("giveaway_join_")) {
        const giveawayId = i.customId.replace("giveaway_join_", "");
        const all = readGiveawaysStore();
        const giveaway = all.find((g) => String(g.id) === String(giveawayId));
        const config = readGiveawayConfig(i.guild.id);

        if (!giveaway) {
          return i.reply({ content: "Giveaway introuvable. Recree le giveaway.", ephemeral: true });
        }

        if (!giveaway.active) {
          return i.reply({ content: config.endedMessage || "Ce giveaway est termine.", ephemeral: true });
        }

        if (Number(giveaway.endAt || 0) <= Date.now()) {
          setTimeout(() => endGiveaway(giveaway.id, i.client).catch(console.error), 500);
          return i.reply({ content: config.endedMessage || "Ce giveaway est termine.", ephemeral: true });
        }

        if (config.blacklistRoleId && i.member?.roles?.cache?.has(config.blacklistRoleId)) {
          return i.reply({ content: "Tu ne peux pas participer a ce giveaway.", ephemeral: true });
        }

        if (config.requiredRoleId && !i.member?.roles?.cache?.has(config.requiredRoleId)) {
          return i.reply({ content: "Tu n as pas le role requis pour participer.", ephemeral: true });
        }

        giveaway.participants = Array.isArray(giveaway.participants) ? giveaway.participants : [];

        if (giveaway.participants.includes(i.user.id)) {
          return i.reply({ content: config.alreadyJoinedMessage || "Tu participes deja a ce giveaway.", ephemeral: true });
        }

        giveaway.participants.push(i.user.id);
        giveaway.updatedAt = Date.now();

        const index = all.findIndex((g) => String(g.id) === String(giveaway.id));
        if (index >= 0) all[index] = giveaway;

        writeGiveawaysStore(all);
        giveaways.set(giveaway.id, giveaway);

        return i.reply({ content: config.joinMessage || "Participation validee.", ephemeral: true });
      }
      if (i.customId === "premium_dm_info") {
        return i.reply({ content: "Pour un autre moyen de paiement, DM @kanekisk.", ephemeral: true });
      }

      if (i.customId === "ticket_claim") {
        const creatorId = getTicketCreatorId(i.channel);
        const creatorMention = creatorId ? "<@" + creatorId + ">" : "le createur";

        await i.channel.send({
          embeds: [
            new EmbedBuilder()
              .setTitle("Ticket pris en charge")
              .setDescription(String(i.user) + " prend en charge ce ticket pour " + creatorMention + ".")
              .setColor(0x22C55E)
              .setTimestamp()
          ]
        });

        return i.reply({ content: "Tu as pris en charge ce ticket.", ephemeral: true });
      }

      if (i.customId === "ticket_bot_reply") {
        if (!canUseBotReply(i.member, i.user.id)) {
          return i.reply({
            content: "Tu dois avoir le role <@&1313206561644216391> pour repondre via le bot.",
            ephemeral: true
          });
        }

        const modal = new ModalBuilder()
          .setCustomId("ticket_bot_reply_modal")
          .setTitle("Reponse officielle Kaneki");

        const titleInput = new TextInputBuilder()
          .setCustomId("ticket_bot_reply_title")
          .setLabel("Titre de la reponse")
          .setStyle(TextInputStyle.Short)
          .setPlaceholder("Reponse du support")
          .setRequired(false)
          .setMaxLength(80);

        const messageInput = new TextInputBuilder()
          .setCustomId("ticket_bot_reply_message")
          .setLabel("Message officiel a envoyer")
          .setStyle(TextInputStyle.Paragraph)
          .setPlaceholder("Ecris la reponse officielle du staff...")
          .setRequired(true)
          .setMaxLength(1500);

        modal.addComponents(
          new ActionRowBuilder().addComponents(titleInput),
          new ActionRowBuilder().addComponents(messageInput)
        );

        return i.showModal(modal);
      }

      if (i.customId === "ticket_delete") {
        if (!isBotAdmin(i.member, i.user.id)) {
          return i.reply({ content: "Tu n as pas la permission de supprimer ce ticket.", ephemeral: true });
        }

        await i.reply({ content: "Suppression du ticket dans 3 secondes...", ephemeral: true });
        setTimeout(() => i.channel.delete().catch(() => {}), 3000);
        return;
      }

      if (i.customId === "ticket_rename") {
        const modal = new ModalBuilder().setCustomId("ticket_rename_modal").setTitle("Renommer le ticket");
        const input = new TextInputBuilder()
          .setCustomId("ticket_new_name")
          .setLabel("Nouveau nom du ticket")
          .setStyle(TextInputStyle.Short)
          .setPlaceholder("ex: ticket-support-kaneki")
          .setRequired(true)
          .setMaxLength(80);

        modal.addComponents(new ActionRowBuilder().addComponents(input));
        return i.showModal(modal);
      }

      if (i.customId === "ticket_add_member") {
        const modal = new ModalBuilder().setCustomId("ticket_add_member_modal").setTitle("Ajouter un membre");
        const input = new TextInputBuilder()
          .setCustomId("ticket_member_id")
          .setLabel("ID Discord du membre")
          .setStyle(TextInputStyle.Short)
          .setPlaceholder("ex: 123456789012345678")
          .setRequired(true)
          .setMaxLength(25);

        modal.addComponents(new ActionRowBuilder().addComponents(input));
        return i.showModal(modal);
      }

      if (i.customId === "ticket_member_info") {
        const creatorId = getTicketCreatorId(i.channel);
        const creator = creatorId ? await i.client.users.fetch(creatorId).catch(() => null) : null;

        const embed = new EmbedBuilder()
          .setTitle("Info ticket")
          .addFields(
            { name: "Createur", value: creator ? String(creator) + " (" + creator.tag + ")" : "Inconnu", inline: false },
            { name: "Salon", value: i.channel.name, inline: true },
            { name: "ID salon", value: i.channel.id, inline: true },
            { name: "Staff", value: String(i.user), inline: true }
          )
          .setColor(0x5865F2)
          .setTimestamp();

        return i.reply({ embeds: [embed], ephemeral: true });
      }

      if (i.customId === "ticket_close") {
        await i.deferReply({ ephemeral: true });

        const buffer = await createTranscript(i.channel);
        const fileForDm = new AttachmentBuilder(buffer, { name: "transcript-" + i.channel.id + ".html" });

        const creatorId = getTicketCreatorId(i.channel);
        if (creatorId) {
          const creator = await i.client.users.fetch(creatorId).catch(() => null);
          if (creator) {
            await creator.send({
              content: "Ton ticket **" + i.channel.name + "** vient d etre ferme. Voici le transcript HTML.",
              files: [fileForDm]
            }).catch(() => {});
          }
        }

        const logConfig = readTicketConfig(i.guild.id);
        if (logConfig.logsChannelId) {
          const logChannel = await i.guild.channels.fetch(logConfig.logsChannelId).catch(() => null);
          if (logChannel) {
            const fileForLog = new AttachmentBuilder(buffer, { name: "transcript-" + i.channel.id + ".html" });
            await logChannel.send({
              content: "Ticket ferme: " + i.channel.name,
              files: [fileForLog]
            }).catch(() => {});
          }
        }

        await i.followUp({ content: "Transcript envoye en DM au createur du ticket. Fermeture du ticket...", ephemeral: true });
        setTimeout(() => i.channel.delete().catch(() => {}), 3000);
        return;
      }
    }

    if (i.isModalSubmit()) {
      if (i.customId === "ticket_bot_reply_modal") {
        if (!canUseBotReply(i.member, i.user.id)) {
          return i.reply({
            content: "Tu dois avoir le role <@&1313206561644216391> pour repondre via le bot.",
            ephemeral: true
          });
        }

        const title = i.fields.getTextInputValue("ticket_bot_reply_title") || "Reponse officielle du support";
        const msg = i.fields.getTextInputValue("ticket_bot_reply_message");
        const creatorId = getTicketCreatorId(i.channel);
        const creatorMention = creatorId ? "<@" + creatorId + ">" : "Utilisateur";

        const embed = new EmbedBuilder()
          .setTitle("Support Kaneki - " + title)
          .setDescription(
            `### Bonjour ${creatorMention},

${msg}

> Notre equipe reste disponible pour toute autre demande.
> Merci d utiliser le support Kaneki.`
          )
          .addFields(
            {
              name: "Equipe Support",
              value: `${i.user}`,
              inline: true
            },
            {
              name: "Ticket",
              value: `${i.channel.name}`,
              inline: true
            },
            {
              name: "Statut",
              value: "Support en cours",
              inline: true
            }
          )
          .setColor(0x5865F2)
          .setThumbnail(i.client.user.displayAvatarURL({ size: 256 }))
          .setFooter({ text: "Kaneki Support â€¢ Reponse officielle" })
          .setTimestamp();

        await i.channel.send({
          content: creatorId ? "<@" + creatorId + ">" : "",
          embeds: [embed],
          allowedMentions: { users: creatorId ? [creatorId] : [] }
        });

        return i.reply({
          content: "Reponse officielle envoyee via le bot.",
          ephemeral: true
        });
      }

      if (i.customId === "ticket_rename_modal") {
        const newName = i.fields.getTextInputValue("ticket_new_name")
          .toLowerCase()
          .replace(/[^a-z0-9-]/g, "-")
          .slice(0, 80);

        await i.channel.setName(newName).catch(() => null);
        return i.reply({ content: "Ticket renomme en **" + newName + "**.", ephemeral: true });
      }

      if (i.customId === "ticket_add_member_modal") {
        const memberId = i.fields.getTextInputValue("ticket_member_id").replace(/\D/g, "");
        const member = await i.guild.members.fetch(memberId).catch(() => null);

        if (!member) {
          return i.reply({ content: "Membre introuvable. Verifie l ID Discord.", ephemeral: true });
        }

        await i.channel.permissionOverwrites.edit(member.id, {
          ViewChannel: true,
          SendMessages: true,
          ReadMessageHistory: true
        }).catch(() => null);

        await i.channel.send(String(member) + " a ete ajoute au ticket par " + String(i.user) + ".").catch(() => {});
        return i.reply({ content: member.user.tag + " ajoute au ticket.", ephemeral: true });
      }
    }
  } catch (err) {
    console.error("Erreur interaction:", err);
    if (!i.replied && !i.deferred) {
      return i.reply({ content: "Erreur interne du bot. Regarde la console.", ephemeral: true }).catch(() => {});
    }
    return i.followUp({ content: "Erreur interne du bot. Regarde la console.", ephemeral: true }).catch(() => {});
  }
});


async function createGiveawayCommand(i, options) {
  const config = readGiveawayConfig(i.guild.id);

  if (!config.enabled) {
    return i.reply({ content: "Les giveaways sont desactives sur ce serveur.", ephemeral: true });
  }

  const prize = options.prize;
  const durationMs = Math.max(10000, parseDuration(options.duration || "30s"));
  const winnerCount = Math.max(1, Math.min(20, Number(options.winnerCount || 1)));
  const targetChannel = options.targetChannel || i.channel;
  const image = options.image || "";
  const endAt = Date.now() + durationMs;
  const id = String(Date.now());

  const embed = new EmbedBuilder()
    .setTitle("Giveaway Kaneki")
    .setDescription(
      "Prix : **" + prize + "**\n\n" +
      "Clique sur le bouton ci-dessous pour participer.\n\n" +
      "Gagnants : **" + winnerCount + "**\n" +
      "Fin : <t:" + Math.floor(endAt / 1000) + ":R>\n" +
      "Organisateur : " + String(i.user)
    )
    .setColor(Number(config.embedColor || 5793266))
    .setFooter({ text: config.footer || "Kaneki Giveaway System" })
    .setTimestamp();

  if (image && image.startsWith("http")) {
    embed.setImage(image);
  }

  const row = new ActionRowBuilder().addComponents(
    new ButtonBuilder()
      .setCustomId("giveaway_join_" + id)
      .setLabel("Participer au giveaway")
      .setStyle(ButtonStyle.Success)
  );

  const msg = await targetChannel.send({
    embeds: [embed],
    components: [row]
  });

  const record = {
    id,
    guildId: i.guild.id,
    channelId: targetChannel.id,
    messageId: msg.id,
    prize,
    winnerCount,
    participants: [],
    winners: [],
    active: true,
    createdBy: i.user.id,
    createdAt: Date.now(),
    endAt,
    noWinnerMessage: config.noWinnerMessage
  };

  giveaways.set(id, record);
  await saveGiveawayRecord(record);

  setTimeout(() => {
    endGiveaway(id, i.client).catch(console.error);
  }, durationMs);

  return i.reply({
    content: "Giveaway cree dans " + String(targetChannel) + " | ID: `" + id + "`",
    ephemeral: true
  });
}
async function createTicket(i, reason) {
  const config = readTicketConfig(i.guild.id);

  const overwrites = [
    { id: i.guild.id, deny: [PermissionFlagsBits.ViewChannel] },
    { id: i.user.id, allow: [PermissionFlagsBits.ViewChannel, PermissionFlagsBits.SendMessages, PermissionFlagsBits.ReadMessageHistory] }
  ];

  if (config.staffRoleId) {
    overwrites.push({
      id: config.staffRoleId,
      allow: [PermissionFlagsBits.ViewChannel, PermissionFlagsBits.SendMessages, PermissionFlagsBits.ReadMessageHistory]
    });
  }

  const channel = await i.guild.channels.create({
    name: "ticket-" + (reason.id || "support") + "-" + i.user.username,
    type: ChannelType.GuildText,
    parent: getTicketParent(config, reason),
    permissionOverwrites: overwrites.filter(Boolean),
    topic: "creator:" + i.user.id + ";reason:" + (reason.id || "support")
  });

  const row = new ActionRowBuilder().addComponents(
    new ButtonBuilder().setCustomId("ticket_claim").setLabel("Prendre en charge").setStyle(ButtonStyle.Success),
    new ButtonBuilder().setCustomId("ticket_bot_reply").setLabel("Reponse officielle").setStyle(ButtonStyle.Primary),
    new ButtonBuilder().setCustomId("ticket_close").setLabel("Fermer").setStyle(ButtonStyle.Danger),
    new ButtonBuilder().setCustomId("ticket_delete").setLabel("Supprimer").setStyle(ButtonStyle.Secondary)
  );

  const row2 = new ActionRowBuilder().addComponents(
    new ButtonBuilder().setCustomId("ticket_rename").setLabel("Renommer").setStyle(ButtonStyle.Primary),
    new ButtonBuilder().setCustomId("ticket_add_member").setLabel("Ajouter Membre").setStyle(ButtonStyle.Secondary),
    new ButtonBuilder().setCustomId("ticket_member_info").setLabel("Info Membre").setStyle(ButtonStyle.Primary)
  );

  const staffPing = config.staffRoleId ? "<@&" + config.staffRoleId + ">" : "";

  await channel.send({
    content: String(i.user) + " " + staffPing,
    embeds: [
      new EmbedBuilder()
        .setTitle("Ticket ouvert - " + (reason.label || "Support"))
        .setDescription(reason.description || "Explique ton probleme, un staff te repondra.")
        .setColor(0x22C55E)
        .setFooter({ text: "Gerez le ticket avec les boutons ci-dessous" })
        .setTimestamp()
    ],
    components: [row, row2]
  }).catch(async (err) => {
    console.error("Erreur envoi message ticket:", err);
    await channel.send("Ticket ouvert par " + String(i.user) + " " + staffPing).catch(() => {});
  });

  if (config.logsChannelId) {
    const logChannel = await i.guild.channels.fetch(config.logsChannelId).catch(() => null);
    if (logChannel) {
      logChannel.send("Ticket cree: " + String(channel) + " | User: " + i.user.tag + " | Raison: " + (reason.label || "Support")).catch(() => {});
    }
  }

  return i.reply({ content: "Ticket cree : " + String(channel), ephemeral: true });
}

client.login(TOKEN);









