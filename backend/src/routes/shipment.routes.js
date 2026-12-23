
const express = require("express");
const router = express.Router();

const {
  getShipmentByAwb,
  getAllShipments
} = require("../services/shipmentStore");

// Get shipments with pagination
router.get("/", (req, res) => {
  const page = Number.parseInt(req.query.page, 10) || 1;
  const limit = Number.parseInt(req.query.limit, 10) || 10;

  if (
    !Number.isInteger(page) ||
    !Number.isInteger(limit) ||
    page < 1 ||
    limit < 1
  ) {
    return res.status(400).json({
      success: false,
      message: "Page and limit must be positive integers"
    });
  }

  // Maximum 100 shipments per page
  const pageSize = Math.min(limit, 100);

  const allShipments = getAllShipments();

  const totalShipments = allShipments.length;
  const totalPages = Math.ceil(totalShipments / pageSize);

  const startIndex = (page - 1) * pageSize;

  const shipments = allShipments.slice(
    startIndex,
    startIndex + pageSize
  );

  res.json({
    success: true,
    pagination: {
      currentPage: page,
      pageSize,
      totalShipments,
      totalPages,
      hasNextPage: page < totalPages,
      hasPreviousPage: page > 1
    },
    shipments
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
  