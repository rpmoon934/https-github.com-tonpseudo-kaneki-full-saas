const mongoose = require("mongoose");

const TicketSchema = new mongoose.Schema({
  guildId: String,
  userId: String,
  channelId: String,
  status: { type: String, default: "open" },
  transcriptHtml: String,
  createdAt: { type: Date, default: Date.now },
  closedAt: Date
});

module.exports = mongoose.model("Ticket", TicketSchema);
