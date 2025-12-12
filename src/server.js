// src/server.js
const express = require("express");
const cors = require("cors");
const cookieParser = require("cookie-parser");
const path = require("path");
require("dotenv").config();

const authRoutes = require("./routes/auth");
const projectRoutes = require("./routes/projects");
const usageRoutes = require("./routes/usage");
const billingRoutes = require("./routes/billing");

const app = express();
const PORT = process.env.PORT || 3000;

// Αν είσαι πίσω από Nginx / proxy (production)
app.set("trust proxy", 1);

app.use(
  cors({
    origin: process.env.CORS_ORIGIN || "http://localhost:5173",
    credentials: true,
  })
);

app.use(express.json({ limit: "2mb" }));
app.use(cookieParser());

// ✅ Serve GRS static files (βάλε το GRS στο: backend/public/GRS1)
const GRS_DIR = path.join(__dirname, "..", "public", "GRS1");
app.use("/", express.static(GRS_DIR));

// ✅ Αν πας στο /, στείλε το index.html του GRS
app.get("/", (req, res) => {
  res.sendFile(path.join(GRS_DIR, "index.html"));
});

// Health check
app.get("/api/health", (req, res) => {
  res.json({ status: "ok" });
});

// API routes
app.use("/api/auth", authRoutes);
app.use("/api/projects", projectRoutes);
app.use("/api/usage", usageRoutes);
app.use("/api/billing", billingRoutes);

// 404 handler
app.use((req, res) => {
  res.status(404).json({ error: "Not found" });
});

// Error handler
app.use((err, req, res, next) => {
  console.error("Unhandled error:", err);
  res.status(500).json({ error: "Server error" });
});

app.listen(PORT, () => {
  console.log(`Server listening on http://localhost:${PORT}`);
});
