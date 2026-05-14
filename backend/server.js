require("dotenv").config({ path: "../.env" });
const express = require("express");
const cors = require("cors");
const mongoose = require("mongoose");
const http = require("http");
const { Server } = require("socket.io");
const session = require("express-session");
const passport = require("passport");
const DiscordStrategy = require("passport-discord").Strategy;
const stripe = require("stripe")(process.env.STRIPE_SECRET || "sk_test_placeholder");

const apiRoutes = require("./routes/api");
const adminClientsRoutes = require("./routes/adminClients");
const clientPortalRoutes = require("./routes/clientPortal");
const giveawayRoutes = require("./routes/giveaways");
const premiumRoutes = require("./routes/premium");
const billingRoutes = require("./routes/billing");
const authRoutes = require("./routes/auth");

const app = express();
const server = http.createServer(app);
const io = new Server(server, { cors: { origin: "*" } });

app.use(cors({
  origin: "http://localhost:3000",
  credentials: true
}));

app.use(express.json());

app.use(session({
  secret: "kaneki_saas_secret",
  resave: false,
  saveUninitialized: false
}));

app.use(passport.initialize());
app.use(passport.session());

passport.serializeUser((user, done) => done(null, user));
passport.deserializeUser((obj, done) => done(null, obj));

passport.use(new DiscordStrategy({
  clientID: process.env.CLIENT_ID || "1504184198255083540",
  clientSecret: process.env.CLIENT_SECRET || "-3M0ikQG8CKKC04KhiR8rZ0RdtgFlM8s",
  callbackURL: "http://localhost:3001/auth/discord/callback",
  scope: ["identify", "guilds"]
}, (accessToken, refreshToken, profile, done) => {
  profile.accessToken = accessToken;
profile.guilds = profile.guilds || [];
return done(null, profile);
}));

mongoose.connect(process.env.MONGO_URI || "mongodb://127.0.0.1:27017/kaneki_saas")
  .then(() => console.log("âœ… MongoDB connectÃ©"))
  .catch((err) => console.log("âš  MongoDB non connectÃ©:", err.message));

app.get("/", (req, res) => {
  res.json({ status: "Kaneki Full SaaS API Online" });
});

app.get("/auth/discord/start", passport.authenticate("discord"));

app.get("/auth/discord/callback",
  passport.authenticate("discord", { failureRedirect: "/" }),
  (req, res) => {
    res.redirect(process.env.DASHBOARD_URL || "http://localhost:3000");
  }
);

app.post("/billing/create-checkout", async (req, res) => {
  try {
    const session = await stripe.checkout.sessions.create({
      mode: "subscription",
      payment_method_types: ["card"],
      line_items: [{
        price: process.env.STRIPE_PRICE_ID || "price_placeholder",
        quantity: 1
      }],
      success_url: "http://localhost:3000/success",
      cancel_url: "http://localhost:3000/cancel"
    });

    res.json({ url: session.url });
  } catch (err) {
    res.status(500).json({ error: "Stripe non configurÃ©", details: err.message });
  }
});

app.use("/auth", authRoutes);
app.use("/api", apiRoutes);
app.use("/api/admin-clients", adminClientsRoutes);
app.use("/api/client", clientPortalRoutes);
app.use("/api/giveaways", giveawayRoutes);
app.use("/api/premium", premiumRoutes);
app.use("/api/billing", billingRoutes);

io.on("connection", (socket) => {
  console.log("ðŸ“¡ Dashboard connectÃ©");

  setInterval(() => {
    socket.emit("stats", {
      status: "online",
      guilds: 1,
      users: 0,
      tickets: 0,
      premium: false
    });
  }, 3000);
});

const PORT = process.env.API_PORT || 3001;
server.listen(PORT, () => {
  console.log("ðŸš€ API Kaneki lancÃ©e sur " + PORT);
});

console.log(process.env.CLIENT_ID)
require("dotenv").config({ path: "../.env" });






