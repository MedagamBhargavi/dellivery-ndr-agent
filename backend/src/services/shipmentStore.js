
const shipments = new Map();
const optedOutPhones = new Set();

// Normalize phone numbers before comparing them.
function normalizePhone(phone) {
  return String(phone || "").replace(/\D/g, "");
}

// Synthetic development shipments.
// These are local demo records, not live TMS records.
const demoShipments = [
  {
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
  },
  {
    awb: "DLV100002",
    customerName: "Rahul Sharma",
    phone: "XXXXXX2345",
    language: "Hindi",
    paymentMode: "COD",
    amount: 899,
    address: {
      line1: "Green Park Road",
      city: "Delhi",
      state: "Delhi",
      pincode: "110016",
      landmark: "Near Metro Station"
    },
    ndr: {
      reason: "INCORRECT_ADDRESS",
      status: "PENDING"
    }
  },
  {
    awb: "DLV100003",
    customerName: "Priya Reddy",
    phone: "XXXXXX3456",
    language: "English",
    paymentMode: "COD",
    amount: 2199,
    address: {
      line1: "Lake View Street",
      city: "Bengaluru",
      state: "Karnataka",
      pincode: "560001",
      landmark: ""
    },
    ndr: {
      reason: "CUSTOMER_REFUSED",
      status: "PENDING"
    }
  },
  {
    awb: "DLV100004",
    customerName: "Arun Kumar",
    phone: "XXXXXX4567",
    language: "Tamil",
    paymentMode: "COD",
    amount: 1299,
    address: {
      line1: "Anna Nagar",
      city: "Chennai",
      state: "Tamil Nadu",
      pincode: "600040",
      landmark: "Near Bus Stop"
    },
    ndr: {
      reason: "CUSTOMER_UNAVAILABLE",
      status: "PENDING"
    }
  },
  {
    awb: "DLV100005",
    customerName: "Sneha Patel",
    phone: "XXXXXX5678",
    language: "Hinglish",
    paymentMode: "COD",
    amount: 1799,
    address: {
      line1: "Satellite Road",
      city: "Ahmedabad",
      state: "Gujarat",
      pincode: "380015",
      landmark: ""
    },
    ndr: {
      reason: "DELIVERY_ATTEMPT_FAILED",
      status: "PENDING"
    }
  },
  {
    awb: "DLV100006",
    customerName: "Karthik",
    phone: "XXXXXX6789",
    language: "Tamil",
    paymentMode: "COD",
    amount: 999,
    address: {
      line1: "Main Road",
      city: "Coimbatore",
      state: "Tamil Nadu",
      pincode: "641001",
      landmark: "Near Market"
    },
    ndr: {
      reason: "ADDRESS_INCOMPLETE",
      status: "PENDING"
    }
  }
];

// Load synthetic shipments into the local store.
demoShipments.forEach((shipment) => {
  shipments.set(shipment.awb, shipment);
});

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

// Update a shipment's delivery address.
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

// Record customer opt-out.
function recordOptOut(phone) {
  const normalized = normalizePhone(phone);

  if (!normalized) {
    return false;
  }

  optedOutPhones.add(normalized);
  return true;
}

// Check customer opt-out.
function isPhoneOptedOut(phone) {
  const normalized = normalizePhone(phone);

  if (!normalized) {
    return false;
  }

  return optedOutPhones.has(normalized);
}

module.exports = {
  getShipmentByAwb,
  addShipment,
  getAllShipments,
  updateShipmentAddress,
  recordOptOut,
  isPhoneOptedOut
};
