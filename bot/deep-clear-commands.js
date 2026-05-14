require("dotenv").config({ path: "../.env" });

const { REST, Routes } = require("discord.js");

const TOKEN = process.env.BOT_TOKEN;
const CLIENT_ID = process.env.CLIENT_ID;
const GUILD_ID = process.env.GUILD_ID;

if (!TOKEN) {
  console.log("ERREUR: BOT_TOKEN manquant dans .env");
  process.exit(1);
}

if (!CLIENT_ID) {
  console.log("ERREUR: CLIENT_ID manquant dans .env");
  process.exit(1);
}

const rest = new REST({ version: "10" }).setToken(TOKEN);

async function getBotGuilds() {
  const res = await fetch("https://discord.com/api/v10/users/@me/guilds", {
    headers: { Authorization: `Bot ${TOKEN}` }
  });

  const data = await res.json().catch(() => []);

  if (!res.ok) {
    console.log("Impossible de lister les serveurs du bot:", data);
    return [];
  }

  return data;
}

async function listGlobalCommands() {
  try {
    const cmds = await rest.get(Routes.applicationCommands(CLIENT_ID));
    console.log("\nCommandes globales trouvees:", cmds.length);
    cmds.forEach((c) => console.log("- GLOBAL /" + c.name + " | id=" + c.id));
    return cmds;
  } catch (err) {
    console.log("Erreur lecture global:", err.message);
    return [];
  }
}

async function listGuildCommands(guildId, guildName) {
  try {
    const cmds = await rest.get(Routes.applicationGuildCommands(CLIENT_ID, guildId));
    console.log("\nCommandes serveur trouvees pour " + guildName + " (" + guildId + "):", cmds.length);
    cmds.forEach((c) => console.log("- GUILD /" + c.name + " | id=" + c.id));
    return cmds;
  } catch (err) {
    console.log("Erreur lecture serveur " + guildId + ":", err.message);
    return [];
  }
}

async function clearGlobalCommands() {
  console.log("\nSuppression commandes globales...");
  await rest.put(Routes.applicationCommands(CLIENT_ID), { body: [] });
  console.log("OK global vide.");
}

async function clearGuildCommands(guildId, guildName) {
  console.log("\nSuppression commandes serveur: " + guildName + " (" + guildId + ")");
  await rest.put(Routes.applicationGuildCommands(CLIENT_ID, guildId), { body: [] });
  console.log("OK serveur vide.");
}

async function main() {
  console.log("CLIENT_ID utilise:", CLIENT_ID);
  console.log("GUILD_ID .env:", GUILD_ID || "absent");

  await listGlobalCommands();

  const guilds = await getBotGuilds();
  console.log("\nServeurs ou le bot est present:", guilds.length);
  guilds.forEach((g) => console.log("- " + g.name + " | " + g.id));

  for (const guild of guilds) {
    await listGuildCommands(guild.id, guild.name);
  }

  await clearGlobalCommands();

  for (const guild of guilds) {
    await clearGuildCommands(guild.id, guild.name);
  }

  if (GUILD_ID && !guilds.some((g) => g.id === GUILD_ID)) {
    try {
      await clearGuildCommands(GUILD_ID, "GUILD_ID .env");
    } catch (err) {
      console.log("Impossible de clear GUILD_ID .env:", err.message);
    }
  }

  console.log("\n=====================================");
  console.log("CLEAR TERMINE");
  console.log("=====================================");
  console.log("IMPORTANT:");
  console.log("1) Attends 2 minutes");
  console.log("2) Fais CTRL+R dans Discord");
  console.log("3) Relance ensuite node index.js");
  console.log("");
  console.log("Si tu vois encore les commandes en double AVANT de relancer index.js, elles viennent d une autre application/bot Discord.");
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
