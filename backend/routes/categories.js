const express = require("express");
const db = require("../config/db");
const { authenticate, requireAdmin } = require("../middleware/auth");
const { HttpError, handleError } = require("../utils/httpError");
const router = express.Router();

function parseCategory(body) {
  const name = String(body.name || "").trim().slice(0, 80);
  if (name.length < 2) throw new HttpError(400, "Category name must be at least 2 characters");
  const rawSlug = String(body.slug || "").trim().toLowerCase() || name.toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "");
  if (!/^[a-z0-9-]+$/.test(rawSlug)) {
    throw new HttpError(400, "Slug can only contain lowercase letters, numbers, and hyphens");
  }
  return { name, slug: rawSlug.slice(0, 80) };
}

// GET /api/categories
router.get("/", async (req, res) => {
  try {
    const [categories] = await db.execute("SELECT id, name, slug FROM categories ORDER BY name");
    res.json(categories);
  } catch (error) {
    handleError(res, error, "Unable to retrieve categories");
  }
});

// POST /api/categories (admin)
router.post("/", authenticate, requireAdmin, async (req, res) => {
  try {
    const c = parseCategory(req.body);
    const [existing] = await db.execute("SELECT id FROM categories WHERE slug = ?", [c.slug]);
    if (existing.length) throw new HttpError(409, "A category with this slug already exists");

    const [result] = await db.execute("INSERT INTO categories (name, slug) VALUES (?, ?)", [c.name, c.slug]);
    res.status(201).json({ id: result.insertId, ...c });
  } catch (error) {
    handleError(res, error, "Unable to create category");
  }
});

// PUT /api/categories/:id (admin)
router.put("/:id", authenticate, requireAdmin, async (req, res) => {
  try {
    const c = parseCategory(req.body);
    const [conflict] = await db.execute("SELECT id FROM categories WHERE slug = ? AND id != ?", [c.slug, req.params.id]);
    if (conflict.length) throw new HttpError(409, "Another category already uses this slug");

    const [result] = await db.execute("UPDATE categories SET name = ?, slug = ? WHERE id = ?", [c.name, c.slug, req.params.id]);
    if (!result.affectedRows) throw new HttpError(404, "Category not found");
    res.json({ message: "Category updated" });
  } catch (error) {
    handleError(res, error, "Unable to update category");
  }
});

// DELETE /api/categories/:id (admin)
router.delete("/:id", authenticate, requireAdmin, async (req, res) => {
  try {
    const [result] = await db.execute("DELETE FROM categories WHERE id = ?", [req.params.id]);
    if (!result.affectedRows) throw new HttpError(404, "Category not found");
    res.json({ message: "Category deleted" });
  } catch (error) {
    handleError(res, error, "Unable to delete category");
  }
});

module.exports = router;
