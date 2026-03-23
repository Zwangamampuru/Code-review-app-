const express = require("express");
const router = express.Router();
const NavigationLog = require("../models/NavigationLog");

// POST /api/emergency/navigation
router.post("/navigation", async (req, res) => {
  try {
    const { type, userLocation, destination, distance, eta } = req.body;

    const log = new NavigationLog({
      type,
      userLocation,
      destination: { ...destination, distance, eta },
    });

    await log.save();
    res.status(201).json({ message: "Navigation logged successfully", log });
  } catch (err) {
    console.error(err);
    res.status(500).json({ message: "Server error" });
  }
});

// Optional: GET all logs
router.get("/navigation", async (req, res) => {
  try {
    const logs = await NavigationLog.find().sort({ createdAt: -1 });
    res.json(logs);
  } catch (err) {
    console.error(err);
    res.status(500).json({ message: "Server error" });
  }
});

module.exports = router;
