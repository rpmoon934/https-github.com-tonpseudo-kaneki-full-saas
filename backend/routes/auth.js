const express = require("express");
const router = express.Router();

router.get("/me", (req, res) => {
  res.json(req.user || null);
});

router.get("/discord", (req, res) => {
  res.redirect("/auth/discord/start");
});

module.exports = router;
