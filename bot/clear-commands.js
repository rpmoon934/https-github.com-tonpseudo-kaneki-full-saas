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

async function main() {
  console.log("Suppression des commandes globales...");
  await rest.put(Routes.applicationCommands(CLIENT_ID), { body: [] });
  console.log("OK commandes globales supprimees.");

  if (GUILD_ID && GUILD_ID !== "YOUR_GUILD_ID") {
    console.log("Suppression des commandes du serveur " + GUILD_ID + "...");
    await rest.put(Routes.applicationGuildCommands(CLIENT_ID, GUILD_ID), { body: [] });
    console.log("OK commandes serveur supprimees.");
  } else {
    console.log("GUILD_ID absent: commandes serveur non supprimees.");
    console.log("Ajoute GUILD_ID=ID_DE_TON_SERVEUR dans .env pour supprimer celles du serveur.");
  }

  console.log("TERMINE. Maintenant relance node index.js pour remettre une seule liste propre.");
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
