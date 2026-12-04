require("dotenv").config();
const path = require("path");
const express = require("express");
const cors = require("cors");
const helmet = require("helmet");

if (!process.env.JWT_SECRET) {
  process.env.JWT_SECRET = "careconnect-dev-secret-change-in-production";
  console.warn("[AI Studio] JWT_SECRET not set — using development fallback secret");
}

const authRoutes = require("./routes/auth");
const categoryRoutes = require("./routes/categories");
const driveRoutes = require("./routes/drives");
const needRoutes = require("./routes/needs");
const pledgeRoutes = require("./routes/pledges");
const inventoryRoutes = require("./routes/inventory");
const volunteerRoutes = require("./routes/volunteers");
const shiftRoutes = require("./routes/shifts");
const adminRoutes = require("./routes/admin");
const reminders = require("./utils/reminders");

const app = express();

// Behind a proxy or host (AI Studio, Render, Railway, Nginx and so on) trust proxy headers
app.set("trust proxy", Number(process.env.TRUST_PROXY) || 1);
app.use(
  helmet({
    contentSecurityPolicy: false,
    crossOriginEmbedderPolicy: false,
    frameguard: false,
  })
);

app.use(cors({ origin: process.env.CLIENT_URL || true }));
app.use(express.json({ limit: "100kb" }));

app.get("/api/health", (req, res) => {
  res.json({ message: "CareConnect API is running" });
});

app.use("/api/auth", authRoutes);
app.use("/api/categories", categoryRoutes);
app.use("/api/drives", driveRoutes);
app.use("/api/needs", needRoutes);
app.use("/api/pledges", pledgeRoutes);
app.use("/api/inventory", inventoryRoutes);
app.use("/api/volunteers", volunteerRoutes);
app.use("/api/shifts", shiftRoutes);
app.use("/api/admin", adminRoutes);

app.use("/api", (req, res) => {
  res.status(404).json({ message: "Route not found" });
});

const frontendDist = path.join(__dirname, "../frontend/dist");
app.use(express.static(frontendDist));
app.get("*", (req, res) => {
  res.sendFile(path.join(frontendDist, "index.html"));
});

const PORT = Number(process.env.PORT) || 3000;

if (require.main === module) {
  // Create or upgrade the tables the app needs before accepting any request
  reminders
    .ensureSchema()
    .catch((error) => console.error(`Could not prepare the database tables: ${error.message}`))
    .finally(() => {
      app.listen(PORT, "0.0.0.0", () => {
        console.log(`Server running on http://0.0.0.0:${PORT}`);
        reminders.start();
      });
    });
}

module.exports = { app };