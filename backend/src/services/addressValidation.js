
function validatePincode(pincode) {
  const cleanedPincode = String(pincode).trim();

  // Indian pincodes must contain exactly 6 digits.
  if (!/^[1-9][0-9]{5}$/.test(cleanedPincode)) {
    return {
      valid: false,
      message: "Please provide a valid 6-digit Indian pincode."
    };
  }

  return {
    valid: true,
    pincode: cleanedPincode,
    message: "Pincode format is valid."
  };
}

function extractPincode(message) {
  const match = message.match(/\b[1-9][0-9]{5}\b/);
  return match ? match[0] : null;
}

module.exports = {
  validatePincode,
  extractPincode
};
