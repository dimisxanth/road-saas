// src/routes/usage.js
const express = require("express");
const prisma = require("../db");
const { requireAuth } = require("../middleware/auth");

const router = express.Router();

// GET /api/usage  -> επιστρέφει usage του logged-in user
router.get("/", requireAuth, async (req, res) => {
  try {
    const usage = await prisma.usage.findFirst({
      where: { userId: req.user.id },
    });

    return res.json({
      usage: usage || { userId: req.user.id, currentKm: 0, limitKm: 1000, resetAt: null },
    });
  } catch (err) {
    console.error("GET /api/usage error:", err);
    return res.status(500).json({ error: "Server error" });
  }
});

// POST /api/usage -> προσθέτει km στο currentKm
// Περιμένει: { kilometers } ή { distanceKm } (δέχεται και τα δύο)
router.post("/", requireAuth, async (req, res) => {
  try {
    const km =
      req.body?.distanceKm != null ? Number(req.body.distanceKm) :
      req.body?.kilometers != null ? Number(req.body.kilometers) :
      0;

    if (!Number.isFinite(km) || km < 0) {
      return res.status(400).json({ error: "Invalid kilometers/distanceKm" });
    }

    const existing = await prisma.usage.findFirst({
      where: { userId: req.user.id },
    });

    const usage = existing
      ? await prisma.usage.update({
          where: { id: existing.id },
          data: { currentKm: existing.currentKm + Math.round(km) },
        })
      : await prisma.usage.create({
          data: {
            userId: req.user.id,
            currentKm: Math.round(km),
            limitKm: 1000,
            resetAt: null,
          },
        });

    return res.status(201).json({ usage });
  } catch (err) {
    console.error("POST /api/usage error:", err);
    return res.status(500).json({ error: "Server error" });
  }
});

// (ΠΡΟΑΙΡΕΤΙΚΟ) POST /api/usage/reset -> μηδενίζει το currentKm
router.post("/reset", requireAuth, async (req, res) => {
  try {
    const existing = await prisma.usage.findFirst({
      where: { userId: req.user.id },
    });

    const usage = existing
      ? await prisma.usage.update({
          where: { id: existing.id },
          data: { currentKm: 0, resetAt: new Date() },
        })
      : await prisma.usage.create({
          data: { userId: req.user.id, currentKm: 0, limitKm: 1000, resetAt: new Date() },
        });

    return res.json({ usage });
  } catch (err) {
    console.error("POST /api/usage/reset error:", err);
    return res.status(500).json({ error: "Server error" });
  }
});

module.exports = router;
