const express = require("express");
const router = express.Router();
const { Item } = require("../models"); // assumes you have Item model

// Get all items
router.get("/", async (req, res) => {
  try {
    const items = await Item.findAll();
    res.json(items);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// Add new item
router.post("/", async (req, res) => {
  try {
    const { name, price, cost_price, quantity } = req.body;

    // Check if item already exists by name
    const existing = await Item.findOne({ where: { name } });

    if (existing) {
      // Update existing item: increment quantity and update price/cost if needed
      existing.price = price;
      existing.cost_price = cost_price;
      existing.quantity += quantity; // increment quantity
      await existing.save();
      return res.json(existing);
    }

    // Create new item
    const newItem = await Item.create({ name, price, cost_price, quantity });
    res.json(newItem);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// Update existing item by id
router.put("/:id", async (req, res) => {
  try {
    const { name, price, cost_price, quantity } = req.body;
    const item = await Item.findByPk(req.params.id);
    if (!item) return res.status(404).json({ error: "Item not found" });

    item.name = name;
    item.price = price;
    item.cost_price = cost_price;
    item.quantity = quantity; // replace quantity
    await item.save();
    res.json(item);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// Delete item
router.delete("/:id", async (req, res) => {
  try {
    const item = await Item.findByPk(req.params.id);
    if (!item) return res.status(404).json({ error: "Item not found" });

    await item.destroy();
    res.json({ success: true });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

module.exports = router;
