
const { randomUUID } = require("crypto");

const conversations = new Map();

function createConversation(shipment) {
  const conversationId = `conv_${randomUUID()}`;
  const now = new Date();

  const conversation = {
    id: conversationId,
    awb: shipment.awb,
    customerName: shipment.customerName,
    phone: shipment.phone || null,
    language: shipment.language || "English",

    status: "ACTIVE",
    outcome: null,

    events: [
      {
        id: randomUUID(),
        type: "CONVERSATION_STARTED",
        description: "Customer conversation started",
        timestamp: now
      }
    ],

    messages: [
      {
        sender: "agent",
        text: `Hello ${shipment.customerName}! We attempted to deliver your order ${shipment.awb}, but you were unavailable. Would you like to schedule another delivery attempt?`,
        timestamp: now
      }
    ],

    createdAt: now,
    updatedAt: now
  };

  conversations.set(conversationId, conversation);

  return conversation;
}

function getConversation(conversationId) {
  return conversations.get(conversationId) || null;
}

// Add message and record timeline event
function addMessage(conversationId, sender, text) {
  const conversation = getConversation(conversationId);

  if (!conversation) {
    return null;
  }

  const now = new Date();

  conversation.messages.push({
    sender,
    text,
    timestamp: now
  });

  conversation.events.push({
    id: randomUUID(),
    type: sender === "customer"
      ? "CUSTOMER_MESSAGE"
      : "AGENT_MESSAGE",
    description: `${sender === "customer" ? "Customer" : "AI Agent"}: ${text}`,
    timestamp: now
  });

  conversation.updatedAt = now;

  return conversation;
}

// Record business outcome
function setOutcome(conversationId, outcome, description) {
  const conversation = getConversation(conversationId);

  if (!conversation) {
    return null;
  }

  conversation.outcome = outcome;

  conversation.events.push({
    id: randomUUID(),
    type: outcome,
    description,
    timestamp: new Date()
  });

  conversation.updatedAt = new Date();

  return conversation;
}

// Close conversation
function closeConversation(conversationId) {
  const conversation = getConversation(conversationId);

  if (!conversation) {
    return null;
  }

  if (conversation.status === "CLOSED") {
    return conversation;
  }

  conversation.status = "CLOSED";

  conversation.events.push({
    id: randomUUID(),
    type: "CONVERSATION_CLOSED",
    description: "Conversation closed",
    timestamp: new Date()
  });

  conversation.updatedAt = new Date();

  return conversation;
}

// Return conversation timeline
function getConversationTimeline(conversationId) {
  const conversation = getConversation(conversationId);

  if (!conversation) {
    return null;
  }

  return conversation.events;
}

module.exports = {
  createConversation,
  getConversation,
  addMessage,
  setOutcome,
  closeConversation,
  getConversationTimeline
};
