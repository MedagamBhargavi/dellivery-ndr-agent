
function detectIntent(message) {
  const text = message.toLowerCase().trim();

  // 1. Customer refuses or cancels the order
  if (
    text.includes("don't want") ||
    text.includes("do not want") ||
    text.includes("cancel") ||
    text.includes("not ordered") ||
    text.includes("did not order") ||
    text.includes("never ordered") ||
    text.includes("refuse") ||
    text.includes("nahi chahiye") ||
    text.includes("nahi lena") ||
    text.includes("முடியாது") ||
    text.includes("வேண்டாம்") ||
    text.includes("ஆர்டர் செய்யவில்லை")
  ) {
    return "REFUSE_ORDER";
  }

  // 2. Customer wants to update address
  if (
    text.includes("wrong address") ||
    text.includes("address is wrong") ||
    text.includes("address wrong") ||
    text.includes("delivery address is wrong") ||
    text.includes("my address is incorrect") ||
    text.includes("address is incorrect") ||
    text.includes("change address") ||
    text.includes("change my address") ||
    text.includes("change my delivery address") ||
    text.includes("update address") ||
    text.includes("update my address") ||
    text.includes("correct address") ||
    text.includes("address update") ||
    text.includes("address galat") ||
    text.includes("pata badlo") ||
    text.includes("முகவரி மாற்ற") ||
    text.includes("தவறான முகவரி")
  ) {
    return "ADDRESS_UPDATE";
  }

  // 3. Customer wants another delivery date
  if (
    text.includes("tomorrow") ||
    text.includes("reschedule") ||
    text.includes("another day") ||
    text.includes("deliver later") ||
    text.includes("evening") ||
    text.includes("kal deliver") ||
    text.includes("kal bhejo") ||
    text.includes("நாளை") ||
    text.includes("மீண்டும் டெலிவரி")
  ) {
    return "RESCHEDULE";
  }

  // 4. Customer confirms availability
  if (
    text === "yes" ||
    text === "okay" ||
    text === "ok" ||
    text === "available" ||
    text.includes("deliver today") ||
    text === "haan" ||
    text === "theek hai" ||
    text === "ஆம்" ||
    text === "சரி"
  ) {
    return "CONFIRM_DELIVERY";
  }

  // 5. Customer wants prepaid payment
  if (
    text.includes("prepaid") ||
    text.includes("pay online") ||
    text.includes("online payment") ||
    text.includes("online pay")
  ) {
    return "SWITCH_TO_PREPAID";
  }

  return "UNKNOWN";
}

function generateReply(intent) {
  const replies = {
    REFUSE_ORDER:
      "We understand your decision. We will record your refusal request for review.",

    ADDRESS_UPDATE:
      "Sure! Please share your complete corrected address, including street, area, city, state and 6-digit pincode.",

    RESCHEDULE:
      "Certainly! Please tell us your preferred delivery date and time slot.",

    CONFIRM_DELIVERY:
      "Thank you! We have noted your availability. Please confirm that you will be present to receive the order.",

    SWITCH_TO_PREPAID:
      "You can choose online payment if it is supported for your order. Would you like to proceed?",

    UNKNOWN:
      "Sorry, I didn't understand. Would you like to reschedule delivery, update your address, switch to online payment, or refuse the order?"
  };

  return replies[intent] || replies.UNKNOWN;
}

function processMessage(message) {
  const intent = detectIntent(message);

  return {
    intent,
    reply: generateReply(intent)
  };
}

module.exports = {
  detectIntent,
  generateReply,
  processMessage
};
