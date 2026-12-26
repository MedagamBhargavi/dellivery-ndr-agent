
const express = require("express");
const router = express.Router();

const {
  getShipmentByAwb,
  updateShipmentAddress,
  recordOptOut,
  isPhoneOptedOut
} = require("../services/shipmentStore");

const {
  createConversation,
  getConversation,
  getHumanReviewConversations,
  addMessage,
  setOutcome,
  closeConversation,
  setHumanReviewStatus,
  addHumanReviewNote
} = require("../services/conversationStore");

const { processMessage } = require("../services/agentService");

const {
  validatePincode,
  extractPincode
} = require("../services/addressValidation");

// Multilingual prompts
function getPrompt(key, language, values = {}) {
  const prompts = {
    English: {
      ADDRESS_DETAILS: "Please share your complete corrected address, including street, area, city, state and 6-digit pincode.",
      INVALID_PIN: "Please provide a valid 6-digit Indian pincode along with your corrected address.",
      INCOMPLETE_ADDRESS: "Please share your complete corrected address, including your street, area, city and state.",
      CONFIRM_ADDRESS: `Please confirm your corrected address: ${values.address}, Pincode: ${values.pincode}. Reply YES to confirm or NO to cancel.`,
      ADDRESS_SAVED: "Thank you! Your corrected address has been saved in our demo shipment records.",
      ADDRESS_RETRY: "No problem. Please send your corrected address and 6-digit pincode again.",
      ADDRESS_YES_NO: "Please reply YES to confirm this address or NO to change it.",
      RESCHEDULE_DETAILS: "Please tell us your preferred delivery date and time slot.",
      INVALID_SLOT: "Please provide both your preferred delivery day and time, for example: Tomorrow at 6 PM.",
      CONFIRM_SLOT: `Please confirm your requested delivery slot: ${values.slot}. Reply YES to confirm or NO to choose another slot.`,
      SLOT_SAVED: `Thank you! Your requested delivery slot (${values.slot}) has been confirmed in our demo records.`,
      SLOT_RETRY: "No problem! Please tell us your preferred delivery day and time slot.",
      SLOT_YES_NO: "Please reply YES to confirm this delivery slot or NO to choose another slot.",
      HUMAN_REVIEW_ACK: "Your request has been forwarded to our operations team for human review. A team member will assist you.",
      HUMAN_REVIEW_WAIT: "Your conversation is awaiting human review. Our operations team will assist you shortly."
    },

    Hindi: {
      ADDRESS_DETAILS: "कृपया अपना पूरा सही पता, गली, क्षेत्र, शहर, राज्य और 6 अंकों के पिनकोड सहित भेजें।",
      INVALID_PIN: "कृपया सही पते के साथ 6 अंकों का वैध भारतीय पिनकोड भेजें।",
      INCOMPLETE_ADDRESS: "कृपया अपना पूरा सही पता, गली, क्षेत्र, शहर और राज्य सहित भेजें।",
      CONFIRM_ADDRESS: `कृपया अपना सही पता जांचें: ${values.address}, पिनकोड: ${values.pincode}। पुष्टि के लिए हाँ और बदलने के लिए नहीं लिखें।`,
      ADDRESS_SAVED: "धन्यवाद! आपका सही पता हमारे डेमो रिकॉर्ड में सेव कर दिया गया है।",
      ADDRESS_RETRY: "कोई बात नहीं। कृपया अपना सही पता और 6 अंकों का पिनकोड दोबारा भेजें।",
      ADDRESS_YES_NO: "पते की पुष्टि करने के लिए हाँ या बदलने के लिए नहीं लिखें।",
      RESCHEDULE_DETAILS: "कृपया अपनी पसंद की डिलीवरी तारीख और समय बताएं।",
      INVALID_SLOT: "कृपया डिलीवरी का दिन और समय दोनों बताएं। उदाहरण: कल शाम 6 बजे।",
      CONFIRM_SLOT: `कृपया अपनी डिलीवरी का समय जांचें: ${values.slot}। पुष्टि के लिए हाँ या दूसरा समय चुनने के लिए नहीं लिखें।`,
      SLOT_SAVED: `धन्यवाद! आपकी डिलीवरी का समय (${values.slot}) हमारे डेमो रिकॉर्ड में दर्ज कर दिया गया है।`,
      SLOT_RETRY: "कोई बात नहीं। कृपया अपनी पसंद की डिलीवरी तारीख और समय बताएं।",
      SLOT_YES_NO: "इस डिलीवरी समय की पुष्टि के लिए हाँ या दूसरा समय चुनने के लिए नहीं लिखें।",
      HUMAN_REVIEW_ACK: "आपका अनुरोध हमारी ऑपरेशन टीम को मानवीय समीक्षा के लिए भेज दिया गया है। हमारी टीम का सदस्य आपकी सहायता करेगा।",
      HUMAN_REVIEW_WAIT: "आपकी बातचीत मानवीय समीक्षा की प्रतीक्षा में है। हमारी ऑपरेशन टीम जल्द ही आपकी सहायता करेगी।"
    },

    Hinglish: {
      ADDRESS_DETAILS: "Please apna complete correct address, street, area, city, state aur 6-digit pincode ke saath share kijiye.",
      INVALID_PIN: "Please apne correct address ke saath valid 6-digit Indian pincode bhejiye.",
      INCOMPLETE_ADDRESS: "Please apna complete address, street, area, city aur state ke saath share kijiye.",
      CONFIRM_ADDRESS: `Please apna corrected address check kijiye: ${values.address}, Pincode: ${values.pincode}. Confirm karne ke liye YES aur change karne ke liye NO reply kijiye.`,
      ADDRESS_SAVED: "Thank you! Aapka corrected address hamare demo records mein save ho gaya hai.",
      ADDRESS_RETRY: "Koi baat nahi. Please apna corrected address aur 6-digit pincode dobara bhejiye.",
      ADDRESS_YES_NO: "Address confirm karne ke liye YES ya change karne ke liye NO reply kijiye.",
      RESCHEDULE_DETAILS: "Bilkul! Aap apni preferred delivery date aur time slot bata dijiye.",
      INVALID_SLOT: "Please apna preferred delivery day aur time dono bataiye. Example: Kal shaam 6 PM.",
      CONFIRM_SLOT: `Please apna delivery slot confirm kijiye: ${values.slot}. Confirm karne ke liye YES ya doosra slot choose karne ke liye NO reply kijiye.`,
      SLOT_SAVED: `Thank you! Aapka delivery slot (${values.slot}) hamare demo records mein confirm ho gaya hai.`,
      SLOT_RETRY: "Koi baat nahi! Please apni preferred delivery date aur time slot bataiye.",
      SLOT_YES_NO: "Delivery slot confirm karne ke liye YES ya doosra slot choose karne ke liye NO reply kijiye.",
      HUMAN_REVIEW_ACK: "Aapka request hamari operations team ko human review ke liye forward kar diya gaya hai. Team ka member aapki help karega.",
      HUMAN_REVIEW_WAIT: "Aapki conversation human review ka wait kar rahi hai. Hamari operations team jald hi aapki help karegi."
    },

    Tamil: {
      ADDRESS_DETAILS: "தயவுசெய்து உங்கள் முழுமையான சரியான முகவரி, தெரு, பகுதி, நகரம், மாநிலம் மற்றும் 6 இலக்க அஞ்சல் குறியீட்டை அனுப்புங்கள்.",
      INVALID_PIN: "தயவுசெய்து சரியான முகவரியுடன் 6 இலக்க அஞ்சல் குறியீட்டை அனுப்புங்கள்.",
      INCOMPLETE_ADDRESS: "தயவுசெய்து உங்கள் முழுமையான முகவரி, தெரு, பகுதி, நகரம் மற்றும் மாநிலத்தை அனுப்புங்கள்.",
      CONFIRM_ADDRESS: `உங்கள் முகவரியைச் சரிபார்க்கவும்: ${values.address}, அஞ்சல் குறியீடு: ${values.pincode}. உறுதிப்படுத்த ஆம் என்றும் மாற்ற இல்லை என்றும் பதிலளிக்கவும்.`,
      ADDRESS_SAVED: "நன்றி! உங்கள் சரியான முகவரி எங்கள் டெமோ பதிவுகளில் சேமிக்கப்பட்டுள்ளது.",
      ADDRESS_RETRY: "பரவாயில்லை. உங்கள் சரியான முகவரி மற்றும் 6 இலக்க அஞ்சல் குறியீட்டை மீண்டும் அனுப்புங்கள்.",
      ADDRESS_YES_NO: "முகவரியை உறுதிப்படுத்த ஆம் அல்லது மாற்ற இல்லை என்று பதிலளிக்கவும்.",
      RESCHEDULE_DETAILS: "உங்களுக்கு விருப்பமான டெலிவரி தேதி மற்றும் நேரத்தைத் தெரிவிக்கவும்.",
      INVALID_SLOT: "தயவுசெய்து டெலிவரி நாள் மற்றும் நேரம் இரண்டையும் தெரிவிக்கவும். உதாரணம்: நாளை மாலை 6 மணிக்கு.",
      CONFIRM_SLOT: `உங்கள் டெலிவரி நேரத்தை உறுதிப்படுத்தவும்: ${values.slot}. உறுதிப்படுத்த சரி அல்லது வேறு நேரத்திற்கு மாற்ற இல்லை என்று பதிலளிக்கவும்.`,
      SLOT_SAVED: `நன்றி! உங்கள் டெலிவரி நேரம் (${values.slot}) எங்கள் டெமோ பதிவுகளில் உறுதிப்படுத்தப்பட்டுள்ளது.`,
      SLOT_RETRY: "பரவாயில்லை! உங்களுக்கு விருப்பமான டெலிவரி தேதி மற்றும் நேரத்தைத் தெரிவிக்கவும்.",
      SLOT_YES_NO: "டெலிவரி நேரத்தை உறுதிப்படுத்த சரி அல்லது வேறு நேரத்தைத் தேர்வு செய்ய இல்லை என்று பதிலளிக்கவும்.",
      HUMAN_REVIEW_ACK: "உங்கள் கோரிக்கை எங்கள் செயல்பாட்டுக் குழுவின் மனித மதிப்பாய்விற்கு அனுப்பப்பட்டுள்ளது. எங்கள் குழு உறுப்பினர் உங்களுக்கு உதவுவார்.",
      HUMAN_REVIEW_WAIT: "உங்கள் உரையாடல் மனித மதிப்பாய்விற்காக காத்திருக்கிறது. எங்கள் செயல்பாட்டுக் குழு விரைவில் உங்களுக்கு உதவும்."
    }
  };

  const selected = prompts[language] || prompts.English;
  return selected[key] || prompts.English[key] || "";
}

// Send agent reply
function sendReply(conversation, reply, res, extra = {}) {
  addMessage(conversation.id, "agent", reply);

  return res.json({
    success: true,
    ...extra,
    messages: [{ text: reply }]
  });
}

// Confirmation detection
function isYes(text) {
  const value = text.toLowerCase().trim();

  return [
    "yes", "yes confirm", "confirm", "okay", "ok",
    "haan", "ha", "theek hai",
    "हाँ", "हां", "ठीक है",
    "ஆம்", "சரி"
  ].includes(value);
}

function isNo(text) {
  const value = text.toLowerCase().trim();

  return [
    "no", "no thanks", "cancel", "nahi", "nahin",
    "नहीं", "नही",
    "இல்லை", "வேண்டாம்"
  ].includes(value);
}

// Check delivery date and time
function looksLikeDeliverySlot(text) {
  const value = text.toLowerCase().trim();

  const hasDate =
    /\b(today|tomorrow|tonight|monday|tuesday|wednesday|thursday|friday|saturday|sunday|kal|aaj|parso)\b/.test(value) ||
    /कल|आज|परसों|நாளை|இன்று/.test(value);

  const hasTime =
    /\b(am|pm|morning|afternoon|evening|night|shaam|subah|dopahar|raat|baje|bajey)\b/.test(value) ||
    /\b\d{1,2}(:\d{2})?\s*(am|pm)?\b/.test(value) ||
    /शाम|सुबह|दोपहर|बजे|மாலை|காலை|மணி|இரவு/.test(value);

  return hasDate && hasTime;
}

function getRequestedSlot(message, result) {
  if (result.deliverySlot && result.deliverySlot.display) {
    return result.deliverySlot.display;
  }

  if (looksLikeDeliverySlot(message)) {
    return message.trim();
  }

  return null;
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

  if (isPhoneOptedOut(shipment.phone)) {
    return res.status(403).json({
      success: false,
      opted_out: true,
      message: "This customer has opted out of delivery-related messages."
    });
  }

  const conversation = createConversation(shipment);

  return res.status(201).json({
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

  const safetyResult = processMessage(customerMessage);
  conversation.language = safetyResult.language;

  // STOP / opt-out
  if (safetyResult.intent === "STOP") {
    recordOptOut(conversation.phone);

    setOutcome(
      conversation.id,
      "OPT_OUT_RECORDED",
      "Customer requested to stop receiving messages"
    );

    closeConversation(conversation.id);

    return sendReply(
      conversation,
      safetyResult.reply,
      res,
      {
        outcome: conversation.outcome,
        status: conversation.status
      }
    );
  }

  // Handle explicit human handoff and abusive messages
  if (
    safetyResult.intent === "HUMAN_HANDOFF" ||
    safetyResult.intent === "ABUSIVE"
  ) {
    conversation.pendingAction = "HUMAN_REVIEW";

    const reviewReason =
      safetyResult.intent === "HUMAN_HANDOFF"
        ? "Customer explicitly requested human assistance"
        : "Abusive message detected; conversation flagged for human review";

    setOutcome(
      conversation.id,
      "HUMAN_REVIEW_REQUIRED",
      reviewReason
    );

    return sendReply(
      conversation,
      getPrompt("HUMAN_REVIEW_ACK", safetyResult.language),
      res,
      {
        intent: safetyResult.intent,
        outcome: conversation.outcome,
        status: conversation.status,
        human_review_required: true
      }
    );
  }

  // Pause automated replies while human review is pending
  if (conversation.pendingAction === "HUMAN_REVIEW") {
    return sendReply(
      conversation,
      getPrompt(
        "HUMAN_REVIEW_WAIT",
        conversation.language || "English"
      ),
      res,
      {
        outcome: conversation.outcome,
        status: conversation.status,
        human_review_required: true
      }
    );
  }

  const language = conversation.language || "English";

  // Corrected address
  if (conversation.pendingAction === "ADDRESS_DETAILS") {
    const pincode = extractPincode(customerMessage);

    if (!pincode || !validatePincode(pincode).valid) {
      return sendReply(
        conversation,
        getPrompt("INVALID_PIN", language),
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
        getPrompt("INCOMPLETE_ADDRESS", language),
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
      getPrompt("CONFIRM_ADDRESS", language, {
        address: addressText,
        pincode
      }),
      res,
      { pending_confirmation: true }
    );
  }

  // Confirm corrected address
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
        getPrompt("ADDRESS_SAVED", language),
        res,
        { outcome: conversation.outcome }
      );
    }

    if (isNo(customerMessage)) {
      conversation.pendingAddress = null;
      conversation.pendingAction = "ADDRESS_DETAILS";

      return sendReply(
        conversation,
        getPrompt("ADDRESS_RETRY", language),
        res
      );
    }

    return sendReply(
      conversation,
      getPrompt("ADDRESS_YES_NO", language),
      res,
      { pending_confirmation: true }
    );
  }

  // Customer provides a delivery slot
  if (conversation.pendingAction === "RESCHEDULE_SLOT") {
    const requestedSlot = getRequestedSlot(
      customerMessage,
      safetyResult
    );

    if (!requestedSlot) {
      return sendReply(
        conversation,
        getPrompt("INVALID_SLOT", language),
        res
      );
    }

    conversation.pendingReschedule = { requestedSlot };
    conversation.pendingAction = "CONFIRM_RESCHEDULE";

    return sendReply(
      conversation,
      getPrompt("CONFIRM_SLOT", language, {
        slot: requestedSlot
      }),
      res,
      { pending_confirmation: true }
    );
  }

  // Confirm delivery slot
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
        getPrompt("SLOT_SAVED", language, {
          slot: requestedSlot
        }),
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
        getPrompt("SLOT_RETRY", language),
        res
      );
    }

    return sendReply(
      conversation,
      getPrompt("SLOT_YES_NO", language),
      res,
      { pending_confirmation: true }
    );
  }

  // Detect new customer intent
  const result = safetyResult;

  if (result.intent === "ADDRESS_UPDATE") {
    conversation.pendingAction = "ADDRESS_DETAILS";

    return sendReply(
      conversation,
      getPrompt("ADDRESS_DETAILS", language),
      res,
      { intent: result.intent }
    );
  }

  // Reschedule delivery
  if (result.intent === "RESCHEDULE") {
    const requestedSlot = getRequestedSlot(
      customerMessage,
      result
    );

    if (requestedSlot) {
      conversation.pendingReschedule = { requestedSlot };
      conversation.pendingAction = "CONFIRM_RESCHEDULE";

      return sendReply(
        conversation,
        getPrompt("CONFIRM_SLOT", language, {
          slot: requestedSlot
        }),
        res,
        {
          intent: result.intent,
          pending_confirmation: true
        }
      );
    }

    conversation.pendingAction = "RESCHEDULE_SLOT";

    return sendReply(
      conversation,
      getPrompt("RESCHEDULE_DETAILS", language),
      res,
      { intent: result.intent }
    );
  }

  // Customer refuses order
  if (result.intent === "REFUSE_ORDER") {
    setOutcome(
      conversation.id,
      "RTO_REQUESTED",
      "Customer refused the order; RTO requires confirmation"
    );

    closeConversation(conversation.id);
  }

  // Customer requests prepaid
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
      language: result.language,
      outcome: conversation.outcome,
      status: conversation.status
    }
  );
});

// Get conversations requiring human review
router.get("/", (req, res) => {
  const conversations = getHumanReviewConversations();

  return res.json({
    success: true,
    count: conversations.length,
    conversations
  });
});

// Get individual conversation and timeline
router.get("/:id", (req, res) => {
  const conversation = getConversation(req.params.id);

  if (!conversation) {
    return res.status(404).json({
      success: false,
      message: "Conversation not found"
    });
  }

  return res.json({
    success: true,
    conversation
  });
});

// Update human review status
router.patch("/:id/review/status", (req, res) => {
  try {
    const { status } = req.body;

    if (!["IN_REVIEW", "RESOLVED"].includes(status)) {
      return res.status(400).json({
        success: false,
        message: "Invalid review status"
      });
    }

    const conversation = setHumanReviewStatus(
      req.params.id,
      status
    );

    if (!conversation) {
      return res.status(404).json({
        success: false,
        message: "Conversation not found or not eligible for review"
      });
    }

    return res.json({
      success: true,
      message: `Review status updated to ${status}`,
      conversation
    });
  } catch (error) {
    console.error("Review status update error:", error);

    return res.status(500).json({
      success: false,
      message: error.message || "Failed to update review status"
    });
  }
});

// Add human reviewer note
router.post("/:id/review/notes", (req, res) => {
  try {
    const { note } = req.body;

    if (!note || !note.trim()) {
      return res.status(400).json({
        success: false,
        message: "Reviewer note cannot be empty"
      });
    }

    const conversation = addHumanReviewNote(
      req.params.id,
      note.trim()
    );

    if (!conversation) {
      return res.status(404).json({
        success: false,
        message: "Conversation not found or not eligible for review"
      });
    }

    return res.json({
      success: true,
      message: "Reviewer note added successfully",
      conversation
    });
  } catch (error) {
    console.error("Reviewer note error:", error);

    return res.status(500).json({
      success: false,
      message: error.message || "Failed to add reviewer note"
    });
  }
});

module.exports = router;
