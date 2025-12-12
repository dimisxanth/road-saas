// src/routes/projects.js
const express = require("express");
const prisma = require("../db");
const { requireAuth } = require("../middleware/auth");

const router = express.Router();

// GET /api/projects
router.get("/", requireAuth, async (req, res) => {
  try {
    const projects = await prisma.project.findMany({
      // ✅ Σίγουρο, χωρίς να βασίζεται σε FK field name (ownerId/createdBy/userId)
      where: { user: { id: req.user.id } },
      orderBy: { createdAt: "desc" },
    });

    return res.json({ projects });
  } catch (err) {
    console.error("GET /api/projects error:", err);
    return res.status(500).json({ error: "Server error" });
  }
});

// POST /api/projects
router.post("/", requireAuth, async (req, res) => {
  try {
    const { name } = req.body;
    if (!name) return res.status(400).json({ error: "Name is required" });

    const project = await prisma.project.create({
      data: {
        name,
        // ✅ Το schema σου απαιτεί relation user
        user: { connect: { id: req.user.id } },
      },
    });

    return res.status(201).json({ project });
  } catch (err) {
    console.error("POST /api/projects error:", err);
    return res.status(500).json({ error: "Server error" });
  }
});

module.exports = router;
