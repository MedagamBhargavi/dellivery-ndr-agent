
const shipments = new Map();

// Synthetic development shipment.
// This is local demo data, not a live TMS record.
const demoShipment = {
  awb: "DLV100001",
  customerName: "Demo Customer",
  phone: "XXXXXX1234",
  language: "English",
  paymentMode: "COD",
  amount: 1499,
  address: {
    line1: "Demo Street",
    city: "Hyderabad",
    state: "Telangana",
    pincode: "500001",
    landmark: ""
  },
  ndr: {
    reason: "CUSTOMER_UNAVAILABLE",
    status: "PENDING"
  }
};

shipments.set(demoShipment.awb, demoShipment);

function getShipmentByAwb(awb) {
  return shipments.get(awb) || null;
}

function addShipment(shipment) {
  if (!shipment || !shipment.awb) {
    throw new Error("A valid AWB is required");
  }

  shipments.set(shipment.awb, shipment);
  return shipment;
}

function getAllShipments() {
  return Array.from(shipments.values());
}

// Update a shipment's delivery address
function updateShipmentAddress(awb, address) {
  const shipment = getShipmentByAwb(awb);

  if (!shipment) {
    return null;
  }

  shipment.address = {
    ...shipment.address,
    ...address
  };

  return shipment;
}

module.exports = {
  getShipmentByAwb,
  addShipment,
  getAllShipments,
  updateShipmentAddress
};
