const mongoose = require("mongoose");

const GuildSchema = new mongoose.Schema({
  guildId: String,
  name: String,
  premium: { type: Boolean, default: false },
  ticketCategoryId: String,
  logsChannelId: String,
  economyEnabled: { type: Boolean, default: true },
  levelsEnabled: { type: Boolean, default: true },
  createdAt: { type: Date, default: Date.now }
});

module.exports = mongoose.model("Guild", GuildSchema);
