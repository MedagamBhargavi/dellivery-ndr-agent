
const express = require("express");
const cors = require("cors");
require("dotenv").config();

const shipmentRoutes = require("./routes/shipment.routes");
const conversationRoutes = require("./routes/conversation.routes");
const evalRoutes = require("./routes/eval.routes");

const app = express();

app.use(cors());
app.use(express.json());

app.get("/api/health", (req, res) => {
  res.json({
    success: true,
    message: "Dellivery NDR Agent backend is running"
  });
});

app.use("/api/shipments", shipmentRoutes);
app.use("/api/conversations", conversationRoutes);

if (process.env.ENABLE_EVAL_ENDPOINTS === "true") {
  app.use("/api/eval", evalRoutes);
  console.log("Evaluation endpoints enabled");
}

const PORT = process.env.PORT || 5000;

app.listen(PORT, "0.0.0.0", () => {
  console.log(`Dellivery backend running on port ${PORT}`);
});
