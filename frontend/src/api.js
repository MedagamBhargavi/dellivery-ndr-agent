
const API_BASE_URL = (
  import.meta.env.VITE_API_URL || "http://localhost:5000"
).replace(/\/$/, "");

export async function checkBackend() {
  try {
    const response = await fetch(`${API_BASE_URL}/api/health`);

    if (!response.ok) {
      throw new Error("Backend request failed");
    }

    return await response.json();
  } catch (error) {
    console.error("Backend connection error:", error);
    throw error;
  }
}

// Fetch shipments with pagination
export async function getShipments(page = 1, limit = 10) {
  try {
    const response = await fetch(
      `${API_BASE_URL}/api/shipments?page=${page}&limit=${limit}`
    );

    const data = await response.json();

    if (!response.ok) {
      throw new Error(data.message || "Failed to fetch shipments");
    }

    return data;
  } catch (error) {
    console.error("Shipment fetching error:", error);
    throw error;
  }
}

// Fetch one shipment using AWB
export async function getShipmentByAwb(awb) {
  try {
    const response = await fetch(
      `${API_BASE_URL}/api/shipments/${encodeURIComponent(awb)}`
    );

    const data = await response.json();

    if (!response.ok) {
      throw new Error(data.message || "Shipment not found");
    }

    return data;
  } catch (error) {
    console.error("Shipment lookup error:", error);
    throw error;
  }
}
