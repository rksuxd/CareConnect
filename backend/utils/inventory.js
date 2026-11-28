const { HttpError } = require("./httpError");

// Moves stock in or out of one inventory item and records the movement.
// Must be called with a transaction connection.
async function adjustStock(conn, inventoryId, type, quantity, { pledgeId = null, userId = null, note = null } = {}) {
  const [rows] = await conn.execute(
    "SELECT name, quantity_on_hand FROM inventory_items WHERE id = ? FOR UPDATE",
    [inventoryId]
  );
  if (!rows.length) throw new HttpError(404, "Inventory item not found");

  const delta = type === "IN" ? quantity : -quantity;
  if (rows[0].quantity_on_hand + delta < 0) {
    throw new HttpError(400, `Not enough ${rows[0].name} in stock (${rows[0].quantity_on_hand} on hand)`);
  }

  await conn.execute(
    "UPDATE inventory_items SET quantity_on_hand = quantity_on_hand + ? WHERE id = ?",
    [delta, inventoryId]
  );
  await conn.execute(
    `INSERT INTO inventory_movements (inventory_item_id, pledge_id, type, quantity, note, created_by)
     VALUES (?, ?, ?, ?, ?, ?)`,
    [inventoryId, pledgeId, type, quantity, note, userId]
  );
}

// Finds the stock record for a need, creating it the first time goods arrive
async function inventoryIdForNeed(conn, item) {
  const [rows] = await conn.execute("SELECT id FROM inventory_items WHERE need_id = ?", [item.need_id]);
  if (rows.length) return rows[0].id;
  const [result] = await conn.execute(
    "INSERT INTO inventory_items (need_id, name, category_id, unit) VALUES (?, ?, ?, ?)",
    [item.need_id, item.item_name, item.category_id, item.unit]
  );
  return result.insertId;
}

module.exports = { adjustStock, inventoryIdForNeed };
