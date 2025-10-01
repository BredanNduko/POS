const express = require("express");
const router = express.Router();
const pool = require("../db");

// Get all credits
router.get("/", async (req, res) => {
  try {
    const result = await pool.query("SELECT * FROM credits ORDER BY id DESC");
    res.json(result.rows);
  } catch (err) {
    console.error(err.message);
    res.status(500).send("Server error fetching credits");
  }
});

// Add a credit entry
router.post("/", async (req, res) => {
  try {
    const { customer, amount } = req.body;
    const result = await pool.query(
      "INSERT INTO credits (customer, amount) VALUES ($1, $2) RETURNING *",
      [customer, amount]
    );
    res.json(result.rows[0]);
  } catch (err) {
    console.error(err.message);
    res.status(500).send("Server error adding credit");
  }
});

module.exports = router;
