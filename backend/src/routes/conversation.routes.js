
const express = require("express");
const router = express.Router();

const {
  getShipmentByAwb,
  updateShipmentAddress
} = require("../services/shipmentStore");

const {
  createConversation,
  getConversation,
  addMessage,
  setOutcome,
  closeConversation
} = require("../services/conversationStore");

const { processMessage } = require("../services/agentService");

const {
  validatePincode,
  extractPincode
} = require("../services/addressValidation");

// Helper: send an agent reply
function sendReply(conversation, reply, res, extra = {}) {
  addMessage(conversation.id, "agent", reply);

  return res.json({
    success: true,
    ...extra,
    messages: [{ text: reply }]
  });
}

function isYes(text) {
  const value = text.toLowerCase().trim();

  return [
    "yes", "yes confirm", "confirm", "okay", "ok",
    "haan", "ha", "theek hai", "ஆம்", "சரி"
  ].includes(value);
}

function isNo(text) {
  const value = text.toLowerCase().trim();

  return [
    "no", "no thanks", "cancel", "nahi", "nahin",
    "இல்லை", "வேண்டாம்"
  ].includes(value);
}

// Basic check that the customer has supplied a date and time.
function looksLikeDeliverySlot(text) {
  const value = text.toLowerCase();

  const hasDate =
    /\b(today|tomorrow|tonight|monday|tuesday|wednesday|thursday|friday|saturday|sunday)\b/.test(value);

  const hasTime =
    /\b(am|pm|morning|afternoon|evening|night)\b/.test(value) ||
    /\b\d{1,2}(:\d{2})?\s*(am|pm)\b/.test(value);

  return hasDate && hasTime;
}

// Start a conversation
router.post("/", (req, res) => {
  const { awb } = req.body;

  if (!awb) {
    return res.status(400).json({
      success: false,
      message: "AWB is required"
    });
  }

  const shipment = getShipmentByAwb(awb);

  if (!shipment) {
    return res.status(404).json({
      success: false,
      message: "Shipment not found"
    });
  }

  const conversation = createConversation(shipment);

  res.status(201).json({
    success: true,
    conversation_id: conversation.id,
    messages: conversation.messages.map(message => ({
      text: message.text
    }))
  });
});

// Handle customer messages
router.post("/:id/messages", (req, res) => {
  const { text } = req.body;

  if (!text || typeof text !== "string" || !text.trim()) {
    return res.status(400).json({
      success: false,
      message: "Message text is required"
    });
  }

  const customerMessage = text.trim();
  const conversation = getConversation(req.params.id);

  if (!conversation) {
    return res.status(404).json({
      success: false,
      message: "Conversation not found"
    });
  }

  if (conversation.status === "CLOSED") {
    return res.status(400).json({
      success: false,
      message: "This conversation is closed"
    });
  }

  addMessage(conversation.id, "customer", customerMessage);

  // STEP 1: Customer provides corrected address details
  if (conversation.pendingAction === "ADDRESS_DETAILS") {
    const pincode = extractPincode(customerMessage);

    if (!pincode || !validatePincode(pincode).valid) {
      return sendReply(
        conversation,
        "Please provide a valid 6-digit Indian pincode along with your corrected address.",
        res
      );
    }

    const addressText = customerMessage
      .replace(pincode, "")
      .replace(/[,;\s]+$/, "")
      .trim();

    if (addressText.length < 5) {
      return sendReply(
        conversation,
        "Please share your complete corrected address, including your street, area, city and state.",
        res
      );
    }

    conversation.pendingAddress = {
      line1: addressText,
      pincode
    };

    conversation.pendingAction = "CONFIRM_ADDRESS";

    return sendReply(
      conversation,
      `Please confirm your corrected address: ${addressText}, Pincode: ${pincode}. Reply YES to confirm or NO to cancel.`,
      res,
      { pending_confirmation: true }
    );
  }

  // STEP 2: Customer confirms or rejects proposed address
  if (conversation.pendingAction === "CONFIRM_ADDRESS") {
    if (isYes(customerMessage)) {
      const updatedShipment = updateShipmentAddress(
        conversation.awb,
        conversation.pendingAddress
      );

      if (!updatedShipment) {
        return res.status(404).json({
          success: false,
          message: "Shipment not found"
        });
      }

      conversation.pendingAddress = null;
      conversation.pendingAction = null;

      setOutcome(
        conversation.id,
        "ADDRESS_UPDATED",
        "Customer confirmed the corrected address and pincode"
      );

      return sendReply(
        conversation,
        "Thank you! Your corrected address has been saved in our demo shipment records.",
        res,
        { outcome: conversation.outcome }
      );
    }

    if (isNo(customerMessage)) {
      conversation.pendingAddress = null;
      conversation.pendingAction = "ADDRESS_DETAILS";

      return sendReply(
        conversation,
        "No problem. Please send your corrected address and 6-digit pincode again.",
        res
      );
    }

    return sendReply(
      conversation,
      "Please reply YES to confirm this address or NO to change it.",
      res,
      { pending_confirmation: true }
    );
  }

  // STEP 3: Customer provides requested delivery date and time
  if (conversation.pendingAction === "RESCHEDULE_SLOT") {
    if (!looksLikeDeliverySlot(customerMessage)) {
      return sendReply(
        conversation,
        "Please provide both your preferred delivery day and time, for example: Tomorrow between 6 PM and 8 PM.",
        res
      );
    }

    conversation.pendingReschedule = {
      requestedSlot: customerMessage
    };

    conversation.pendingAction = "CONFIRM_RESCHEDULE";

    return sendReply(
      conversation,
      `Please confirm your requested delivery slot: ${customerMessage}. Reply YES to confirm or NO to choose another slot.`,
      res,
      { pending_confirmation: true }
    );
  }

  // STEP 4: Customer confirms or rejects the delivery slot
  if (conversation.pendingAction === "CONFIRM_RESCHEDULE") {
    if (isYes(customerMessage)) {
      const requestedSlot =
        conversation.pendingReschedule.requestedSlot;

      conversation.pendingReschedule = null;
      conversation.pendingAction = null;

      setOutcome(
        conversation.id,
        "REATTEMPT_SCHEDULED",
        `Customer confirmed the requested delivery slot: ${requestedSlot}`
      );

      closeConversation(conversation.id);

      return sendReply(
        conversation,
        `Thank you! Your requested delivery slot (${requestedSlot}) has been confirmed in our demo records.`,
        res,
        {
          outcome: conversation.outcome,
          status: conversation.status
        }
      );
    }

    if (isNo(customerMessage)) {
      conversation.pendingReschedule = null;
      conversation.pendingAction = "RESCHEDULE_SLOT";

      return sendReply(
        conversation,
        "No problem! Please tell us your preferred delivery day and time slot.",
        res
      );
    }

    return sendReply(
      conversation,
      "Please reply YES to confirm this delivery slot or NO to choose another slot.",
      res,
      { pending_confirmation: true }
    );
  }

  // STEP 5: Process a new customer intent
  const result = processMessage(customerMessage);

  if (result.intent === "ADDRESS_UPDATE") {
    conversation.pendingAction = "ADDRESS_DETAILS";

    return sendReply(
      conversation,
      "Sure! Please share your complete corrected address, including street, area, city, state and 6-digit pincode.",
      res,
      { intent: result.intent }
    );
  }

  if (result.intent === "RESCHEDULE") {
    conversation.pendingAction = "RESCHEDULE_SLOT";

    return sendReply(
      conversation,
      result.reply,
      res,
      { intent: result.intent }
    );
  }

  if (result.intent === "REFUSE_ORDER") {
    setOutcome(
      conversation.id,
      "RTO_REQUESTED",
      "Customer refused the order; RTO requires confirmation"
    );

    closeConversation(conversation.id);
  }

  if (result.intent === "SWITCH_TO_PREPAID") {
    setOutcome(
      conversation.id,
      "PREPAID_REQUESTED",
      "Customer requested online payment"
    );
  }

  return sendReply(
    conversation,
    result.reply,
    res,
    {
      intent: result.intent,
      outcome: conversation.outcome,
      status: conversation.status
    }
  );
});

// Get conversation and event timeline
router.get("/:id", (req, res) => {
  const conversation = getConversation(req.params.id);

  if (!conversation) {
    return res.status(404).json({
      success: false,
      message: "Conversation not found"
    });
  }

  res.json({
    success: true,
    conversation
  });
});

module.exports = router;
