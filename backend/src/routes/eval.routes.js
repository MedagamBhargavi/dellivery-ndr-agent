
const express = require("express");
const router = express.Router();

const { request: tmsRequest } = require("../services/tmsClient");

const { addShipment } = require("../services/shipmentStore");

const {
  createConversation,
  getConversation,
  addMessage,
  setOutcome,
  closeConversation
} = require("../services/conversationStore");

const {
  processMessage,
  extractDeliverySlot,
  detectIntent
} = require("../services/agentService");

const {
  validatePincode,
  extractPincode
} = require("../services/addressValidation");

// Keep evaluator API keys and pending actions in server memory.
// Never attach API keys to conversation objects or return them.
const evalSessions = new Map();
const pendingActions = new Map();

// Support different response wrappers returned by TMS.
function unwrap(value) {
  let result = value;

  for (let i = 0; i < 3; i++) {
    if (result && result.data) {
      result = result.data;
    } else {
      break;
    }
  }

  return result;
}

function firstValue(...values) {
  return values.find(
    value =>
      value !== undefined &&
      value !== null &&
      value !== ""
  );
}

// Convert TMS data into the shipment format used by the app.
function normalizeShipment(ndrResponse, shipmentResponse, awb) {
  const ndrData = unwrap(ndrResponse);
  const shipmentData = unwrap(shipmentResponse);

  const ndr = Array.isArray(ndrData)
    ? ndrData.find(item => item.awb === awb)
    : ndrData.ndr || ndrData.event || ndrData;

  const shipment = shipmentData.shipment || shipmentData;

  if (!ndr || !shipment) {
    throw new Error("TMS returned incomplete shipment information");
  }

  const addressData =
    shipment.address ||
    shipment.delivery_address ||
    {};

  return {
    awb,

    customerName: firstValue(
      shipment.customer_name,
      shipment.customerName,
      ndr.customer_name,
      ndr.customerName,
      "Customer"
    ),

    phone: firstValue(
      shipment.customer_phone,
      shipment.phone,
      ndr.customer_phone,
      ndr.phone,
      null
    ),

    language: firstValue(
      ndr.language,
      shipment.language,
      "English"
    ),

    paymentMode: firstValue(
      shipment.payment_mode,
      shipment.paymentMode,
      "COD"
    ),

    amount: firstValue(
      shipment.amount,
      shipment.total_amount,
      0
    ),

    address: {
      line1: firstValue(
        addressData.line1,
        addressData.address_line1,
        shipment.address_line1,
        ""
      ),

      city: firstValue(
        addressData.city,
        shipment.city,
        ""
      ),

      state: firstValue(
        addressData.state,
        shipment.state,
        ""
      ),

      pincode: String(firstValue(
        addressData.pincode,
        addressData.postal_code,
        shipment.pincode,
        ""
      )),

      landmark: firstValue(
        addressData.landmark,
        ""
      )
    },

    ndr: {
      reason: firstValue(
        ndr.reason_code,
        ndr.reason,
        ndr.ndr_reason,
        "DELIVERY_ATTEMPT_FAILED"
      ),

      status: firstValue(
        ndr.status,
        "PENDING"
      )
    }
  };
}

function isYes(text) {
  return /^(yes|yeah|y|ok|okay|confirm|confirmed|haan|han|हाँ|हां|ஆமாம்|ஆம்)$/i
    .test(String(text).trim());
}

function isNo(text) {
  return /^(no|nope|n|cancel|stop|नहीं|இல்லை)$/i
    .test(String(text).trim());
}

function getTomorrowDate() {
  const parts = new Intl.DateTimeFormat("en-CA", {
    timeZone: "Asia/Kolkata",
    year: "numeric",
    month: "2-digit",
    day: "2-digit"
  }).formatToParts(new Date());

  const values = {};

  parts.forEach(part => {
    values[part.type] = part.value;
  });

  const today = new Date(
    `${values.year}-${values.month}-${values.day}T12:00:00Z`
  );

  today.setUTCDate(today.getUTCDate() + 1);

  const date = today.toISOString().slice(0, 10);

  // TMS does not permit Sunday delivery.
  if (today.getUTCDay() === 0) {
    return null;
  }

  return date;
}



function getTmsSlot(deliverySlot) {
  let hour = Number(deliverySlot?.hour24);

  if (!Number.isInteger(hour) || hour < 0 || hour > 23) {
    const time = String(deliverySlot?.time || "").toLowerCase();

    const match = time.match(
      /(\d{1,2})(?::(\d{2}))?\s*(am|pm)/i
    );

    if (!match) {
      return null;
    }

    hour = Number(match[1]);
    const minutes = Number(match[2] || 0);
    const meridiem = match[3].toLowerCase();

    if (hour < 1 || hour > 12 || minutes > 59) {
      return null;
    }

    if (meridiem === "pm" && hour !== 12) {
      hour += 12;
    }

    if (meridiem === "am" && hour === 12) {
      hour = 0;
    }
  }

  if (hour >= 5 && hour < 12) {
    return "morning";
  }

  if (hour >= 12 && hour < 17) {
    return "afternoon";
  }

  if (hour >= 17 && hour <= 23) {
    return "evening";
  }

  return null;
}

function getTmsSlot(deliverySlot) {
  let hour = Number(deliverySlot?.hour24);

  // Use normalized 24-hour time when available.
  if (!Number.isInteger(hour) || hour < 0 || hour > 23) {
    const time = String(deliverySlot?.time || "").toLowerCase();

    const match = time.match(
      /(\d{1,2})(?::(\d{2}))?\s*(am|pm)/i
    );

    if (!match) {
      return null;
    }

    hour = Number(match[1]);
    const minutes = Number(match[2] || 0);
    const meridiem = match[3].toLowerCase();

    if (hour < 1 || hour > 12 || minutes > 59) {
      return null;
    }

    if (meridiem === "pm" && hour !== 12) {
      hour += 12;
    }

    if (meridiem === "am" && hour === 12) {
      hour = 0;
    }
  }

  if (hour >= 5 && hour < 12) {
    return "morning";
  }

  if (hour >= 12 && hour < 17) {
    return "afternoon";
  }

  if (hour >= 17 && hour <= 23) {
    return "evening";
  }

  return null;
}

function getAddressParts(text) {
  const pincode = extractPincode(text);

  if (!pincode) {
    return null;
  }

  const validation = validatePincode(pincode);

  if (!validation.valid) {
    return null;
  }

  const parts = text
    .replace(pincode, "")
    .split(",")
    .map(part => part.trim())
    .filter(Boolean);

  if (parts.length < 2) {
    return null;
  }

  return {
    line1: parts[0],
    landmark: parts[1],
    city: parts.length > 2
      ? parts[2]
      : parts[1],
    pincode: validation.pincode
  };
}

function sendAgentMessage(conversationId, text) {
  addMessage(conversationId, "agent", text);
  return text;
}

// Execute a TMS write using a stable idempotency key.
async function writeToTms(
  conversationId,
  apiKey,
  method,
  url,
  data,
  action
) {
  return tmsRequest({
    method,
    url,
    data,
    apiKey,
    idempotencyKey:
      `ndr-${conversationId}-${action}`,
    retries: 3
  });
}

// --------------------------------------------------
// POST /api/eval/conversations
// Start a conversation for an NDR shipment.
// --------------------------------------------------

router.post("/conversations", async (req, res) => {
  try {
    const { awb, tms_api_key } = req.body || {};

    if (
      !awb ||
      typeof awb !== "string" ||
      !tms_api_key ||
      typeof tms_api_key !== "string"
    ) {
      return res.status(400).json({
        error: "Both awb and tms_api_key are required"
      });
    }

    const ndrResponse = await tmsRequest({
      method: "GET",
      url: "/v1/ndr",
      params: { awb },
      apiKey: tms_api_key
    });

    const shipmentResponse = await tmsRequest({
      method: "GET",
      url: `/v1/shipments/${encodeURIComponent(awb)}`,
      apiKey: tms_api_key
    });

    const shipment = normalizeShipment(
      ndrResponse,
      shipmentResponse,
      awb
    );

    addShipment(shipment);

    const conversation = createConversation(shipment);

    evalSessions.set(conversation.id, {
      apiKey: tms_api_key
    });

    return res.status(201).json({
      conversation_id: conversation.id,

      messages: conversation.messages.map(message => ({
        text: message.text
      }))
    });

  } catch (error) {
    console.error(
      "Evaluation conversation creation failed:",
      error.response?.status || error.message
    );

    return res.status(
      error.response?.status || 502
    ).json({
      error: "Unable to start conversation with TMS"
    });
  }
});

// --------------------------------------------------
// POST /api/evfunction getTmsSlot(deliverySlot) {al/conversations/:id/messages
// Process customer messages and write actions to TMS.
// --------------------------------------------------

router.post("/conversations/:id/messages", async (req, res) => {
  try {
    const conversationId = req.params.id;
    const { text } = req.body || {};

    if (!text || typeof text !== "string" || !text.trim()) {
      return res.status(400).json({
        error: "A customer message is required"
      });
    }

    const conversation = getConversation(conversationId);
    const session = evalSessions.get(conversationId);

    if (!conversation || !session) {
      return res.status(404).json({
        error: "Evaluation conversation not found"
      });
    }

    if (conversation.status === "CLOSED") {
      return res.status(409).json({
        error: "This conversation is already closed"
      });
    }

    const customerText = text.trim();

    addMessage(
      conversationId,
      "customer",
      customerText
    );

    const lowerText = customerText.toLowerCase();

    const pending = pendingActions.get(conversationId);

    const result = processMessage(customerText);

    const intent = result.intent || detectIntent(customerText);

    // ----------------------------------------------
    // Customer cancellation / opt-out
    // ----------------------------------------------

    if (
      intent === "STOP" ||
      /^(stop|unsubscribe)$/i.test(customerText)
    ) {
      await writeToTms(
        conversationId,
        session.apiKey,
        "POST",
        `/v1/shipments/${encodeURIComponent(conversation.awb)}/opt-out`,
        {},
        "opt-out"
      );

      pendingActions.delete(conversationId);

      setOutcome(
        conversationId,
        "CUSTOMER_OPTED_OUT",
        "Customer opted out of delivery messages"
      );

      closeConversation(conversationId);

      return res.json({
        messages: [{
          text: "Your request has been recorded. We will not send further delivery messages."
        }]
      });
    }

    // ----------------------------------------------
    // Human handoff
    // ----------------------------------------------

    if (
      intent === "ABUSIVE" ||
      /human|agent|representative|person/i.test(lowerText)
    ) {
      pendingActions.delete(conversationId);

      setOutcome(
        conversationId,
        "HUMAN_REVIEW_REQUIRED",
        "Customer requested human assistance"
      );

      const reply =
        "I understand. I am transferring your request to our support team. A team member will review it and assist you.";

      sendAgentMessage(conversationId, reply);

      return res.json({
        messages: [{ text: reply }]
      });
    }

    // ----------------------------------------------
    // Confirm or cancel a pending action
    // ----------------------------------------------

    if (pending) {
      if (isNo(customerText)) {
        pendingActions.delete(conversationId);

        const reply =
          "No problem. The requested change has been cancelled. How else can I help you?";

        sendAgentMessage(conversationId, reply);

        return res.json({
          messages: [{ text: reply }]
        });
      }

      if (pending.stage === "CONFIRM") {
        if (!isYes(customerText)) {
          const reply =
            "Please reply YES to confirm or NO to cancel.";

          sendAgentMessage(conversationId, reply);

          return res.json({
            messages: [{ text: reply }]
          });
        }

        // ------------------------------------------
        // Confirm delivery reattempt
        // ------------------------------------------

        if (pending.action === "RESCHEDULE") {
          const date = getTomorrowDate();

          if (!date) {
            pendingActions.delete(conversationId);

            const reply =
              "Tomorrow is Sunday, so delivery cannot be scheduled for that day. Please contact support for another date.";

            sendAgentMessage(conversationId, reply);

            return res.json({
              messages: [{ text: reply }]
            });
          }

          await writeToTms(
            conversationId,
            session.apiKey,
            "POST",
            `/v1/shipments/${encodeURIComponent(conversation.awb)}/reattempt`,
            {
              date,
              slot: pending.slot,
              note: "Customer confirmed delivery reattempt through AI NDR agent"
            },
            "reattempt"
          );

          pendingActions.delete(conversationId);

          setOutcome(
            conversationId,
            "REATTEMPT_SCHEDULED",
            "Delivery reattempt successfully written to TMS"
          );

          closeConversation(conversationId);

          const reply =
            "Thank you! Your delivery reattempt has been scheduled successfully.";

          sendAgentMessage(conversationId, reply);

          return res.json({
            messages: [{ text: reply }]
          });
        }

        // ------------------------------------------
        // Confirm address correction
        // ------------------------------------------

        if (pending.action === "ADDRESS") {
          await writeToTms(
            conversationId,
            session.apiKey,
            "POST",
            `/v1/shipments/${encodeURIComponent(conversation.awb)}/address`,
            pending.address,
            "address"
          );

          pendingActions.delete(conversationId);

          setOutcome(
            conversationId,
            "ADDRESS_UPDATED",
            "Corrected address successfully written to TMS"
          );

          closeConversation(conversationId);

          const reply =
            "Thank you! Your delivery address has been updated successfully.";

          sendAgentMessage(conversationId, reply);

          return res.json({
            messages: [{ text: reply }]
          });
        }

        // ------------------------------------------
        // Confirm RTO
        // ------------------------------------------

        if (pending.action === "RTO") {
          await writeToTms(
            conversationId,
            session.apiKey,
            "POST",
            `/v1/shipments/${encodeURIComponent(conversation.awb)}/rto`,
            {
              reason: "Customer refused delivery"
            },
            "rto"
          );

          pendingActions.delete(conversationId);

          setOutcome(
            conversationId,
            "RTO_REQUESTED",
            "Customer-confirmed RTO request written to TMS"
          );

          closeConversation(conversationId);

          const reply =
            "Your return request has been recorded successfully.";

          sendAgentMessage(conversationId, reply);

          return res.json({
            messages: [{ text: reply }]
          });
        }

        // ------------------------------------------
        // Confirm prepaid conversion
        // ------------------------------------------

        if (pending.action === "PREPAID") {
          await writeToTms(
            conversationId,
            session.apiKey,
            "POST",
            `/v1/shipments/${encodeURIComponent(conversation.awb)}/payment-mode`,
            { mode: "prepaid" },
            "prepaid"
          );

          pendingActions.delete(conversationId);

          setOutcome(
            conversationId,
            "PREPAID_REQUESTED",
            "Prepaid payment mode request written to TMS"
          );

          closeConversation(conversationId);

          const reply =
            "Your request to switch to prepaid payment has been recorded.";

          sendAgentMessage(conversationId, reply);

          return res.json({
            messages: [{ text: reply }]
          });
        }
      }
    }

    // ----------------------------------------------
    // Address correction
    // ----------------------------------------------

    if (
      intent === "ADDRESS_UPDATE" ||
      pending?.stage === "ADDRESS_DETAILS"
    ) {
      const address = getAddressParts(customerText);

      if (!address) {
        const reply =
          "Please provide your complete delivery address in this format: House number, street or landmark, city, 6-digit pincode.";

        pendingActions.set(conversationId, {
          action: "ADDRESS",
          stage: "ADDRESS_DETAILS"
        });

        sendAgentMessage(conversationId, reply);

        return res.json({
          messages: [{ text: reply }]
        });
      }

      pendingActions.set(conversationId, {
        action: "ADDRESS",
        stage: "CONFIRM",
        address
      });

      const reply =
        `Please confirm your updated address: ${address.line1}, ${address.landmark}, ${address.city}, ${address.pincode}. Reply YES to confirm or NO to cancel.`;

      sendAgentMessage(conversationId, reply);

      return res.json({
        messages: [{ text: reply }]
      });
    }

    // ----------------------------------------------
    // Delivery rescheduling
    // ----------------------------------------------

    if (
      intent === "RESCHEDULE" ||
      pending?.stage === "RESCHEDULE_SLOT"
    ) {
      const deliverySlot = extractDeliverySlot(customerText);

      if (!deliverySlot) {
        pendingActions.set(conversationId, {
          action: "RESCHEDULE",
          stage: "RESCHEDULE_SLOT"
        });

        const reply =
          "Sure! Please tell me your preferred delivery time, for example, tomorrow at 6 PM.";

        sendAgentMessage(conversationId, reply);

        return res.json({
          messages: [{ text: reply }]
        });
      }

      const slot = getTmsSlot(deliverySlot);

      if (!slot) {
        const reply =
          "Please provide a valid delivery time, such as tomorrow at 10 AM, 2 PM, or 6 PM.";

        sendAgentMessage(conversationId, reply);

        return res.json({
          messages: [{ text: reply }]
        });
      }

      pendingActions.set(conversationId, {
        action: "RESCHEDULE",
        stage: "CONFIRM",
        slot
      });

      const reply =
        `Please confirm your delivery reattempt for ${deliverySlot.display}. Reply YES to confirm or NO to cancel.`;

      sendAgentMessage(conversationId, reply);

      return res.json({
        messages: [{ text: reply }]
      });
    }

    // ----------------------------------------------
    // Customer refuses delivery
    // ----------------------------------------------

    if (intent === "REFUSE_ORDER") {
      pendingActions.set(conversationId, {
        action: "RTO",
        stage: "CONFIRM"
      });

      const reply =
        "I understand that you do not want this order. Do you want me to request its return to the seller? Reply YES or NO.";

      sendAgentMessage(conversationId, reply);

      return res.json({
        messages: [{ text: reply }]
      });
    }

    // ----------------------------------------------
    // Switch to prepaid
    // ----------------------------------------------

    if (intent === "SWITCH_TO_PREPAID") {
      pendingActions.set(conversationId, {
        action: "PREPAID",
        stage: "CONFIRM"
      });

      const reply =
        "Would you like to switch this order to prepaid payment? Reply YES or NO.";

      sendAgentMessage(conversationId, reply);

      return res.json({
        messages: [{ text: reply }]
      });
    }

    // ----------------------------------------------
    // General response
    // ----------------------------------------------

    const reply =
      result.reply ||
      "I can help you reschedule delivery, correct your address, or connect you with our support team.";

    sendAgentMessage(conversationId, reply);

    return res.json({
      messages: [{ text: reply }]
    });

  } catch (error) {
    console.error(
      "Evaluation message processing failed:",
      error.response?.status || error.message
    );

    // Do not report a successful action when TMS write-back fails.
    return res.status(502).json({
      error: "Unable to complete the requested action with TMS. Please try again."
    });
  }
});

module.exports = router;
