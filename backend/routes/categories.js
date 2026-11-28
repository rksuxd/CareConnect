const express = require("express");
const db = require("../config/db");
const { handleError } = require("../utils/httpError");
const router = express.Router();

// GET /api/categories
router.get("/", async (req, res) => {
  try {
    const [categories] = await db.execute("SELECT id, name, slug FROM categories ORDER BY name");
    res.json(categories);
  } catch (error) {
    handleError(res, error, "Unable to retrieve categories");
  }
});

module.exports = router;
