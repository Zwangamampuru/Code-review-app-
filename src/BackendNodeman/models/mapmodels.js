const mongoose = require("mongoose");

const CoordinatesSchema = new mongoose.Schema({
  lat: { type: Number, required: true },
  lng: { type: Number, required: true },
});

const NavigationLogSchema = new mongoose.Schema({
  type: { type: String, enum: ["hospital", "police"], required: true },
  userLocation: { type: CoordinatesSchema, required: true },
  destination: {
    name: String,
    address: String,
    phone: String,
    location: CoordinatesSchema,
    distance: String,
    eta: String,
  },
  createdAt: { type: Date, default: Date.now },
});

module.exports = mongoose.model("NavigationLog", NavigationLogSchema);
