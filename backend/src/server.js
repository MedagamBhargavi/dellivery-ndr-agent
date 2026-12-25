const express = require("express");
const cors = require("cors");
require("dotenv").config();

const shipmentRoutes = require("./routes/shipment.routes");
const conversationRoutes = require("./routes/conversation.routes");

const app = express();

// Middleware
app.use(cors());
app.use(express.json());

// Health check
app.get("/api/health", (req, res) => {
  res.json({
    success: true,
    message: "Dellivery NDR Agent backend is running"
  });
});

// API routes
app.use("/api/shipments", shipmentRoutes);
app.use("/api/conversations", conversationRoutes);

// Start server
const PORT = process.env.PORT || 5000;

app.listen(PORT, "0.0.0.0", () => {
  console.log(`Dellivery backend running on port ${PORT}`);
});