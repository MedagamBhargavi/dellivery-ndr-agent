
const express = require("express");
const router = express.Router();

const {
  getShipmentByAwb,
  getAllShipments
} = require("../services/shipmentStore");

// Get all shipments
router.get("/", (req, res) => {
  res.json({
    success: true,
    shipments: getAllShipments()
  });
});

// Get shipment by AWB
router.get("/:awb", (req, res) => {
  const shipment = getShipmentByAwb(req.params.awb);

  if (!shipment) {
    return res.status(404).json({
      success: false,
      message: "Shipment not found"
    });
  }

  res.json({
    success: true,
    shipment
  });
});

module.exports = router;
