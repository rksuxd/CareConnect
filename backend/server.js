require("dotenv").config();
const express = require("express");
const cors = require("cors");
const helmet = require("helmet");

if (!process.env.JWT_SECRET) {
  console.error("JWT_SECRET is missing. Copy .env.example to .env and set it.");
  process.exit(1);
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

// Behind a proxy or host (Render, Railway, Nginx and so on) set TRUST_PROXY=1 so rate limits
// count each visitor's real address instead of the proxy's
if (process.env.TRUST_PROXY) app.set("trust proxy", Number(process.env.TRUST_PROXY) || process.env.TRUST_PROXY);
app.use(helmet());

app.use(cors({ origin: process.env.CLIENT_URL }));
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

app.use((req, res) => {
  res.status(404).json({ message: "Route not found" });
});

const PORT = process.env.PORT || 5000;

// Create or upgrade the tables the app needs before accepting any request
reminders
  .ensureSchema()
  .catch((error) => console.error(`Could not prepare the database tables: ${error.message}`))
  .finally(() => {
    app.listen(PORT, () => {
      console.log(`Server running on port ${PORT}`);
      reminders.start();
    });
  });