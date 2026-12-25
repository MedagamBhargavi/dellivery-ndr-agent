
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

    // Human review fields
    reviewStatus: null,
    reviewerNotes: [],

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

// Return all conversations
function getAllConversations() {
  return Array.from(conversations.values());
}

// Return conversations requiring human review
function getHumanReviewConversations() {
  return getAllConversations()
    .filter(conversation =>
      conversation.outcome === "HUMAN_REVIEW_REQUIRED" &&
      conversation.reviewStatus !== "RESOLVED"
    )
    .sort((a, b) =>
      new Date(b.updatedAt) - new Date(a.updatedAt)
    );
}

// Add message and record timeline event
function addMessage(conversationId, sender, text) {
  const conversation = getConversation(conversationId);

  if (!conversation) {
    return null;
  }

  const now = new Date();

  conversation.messages.push({
    id: randomUUID(),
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

  // Initialize human review status when flagged
  if (
    outcome === "HUMAN_REVIEW_REQUIRED" &&
    !conversation.reviewStatus
  ) {
    conversation.reviewStatus = "PENDING";
  }

  const now = new Date();

  conversation.events.push({
    id: randomUUID(),
    type: outcome,
    description,
    timestamp: now
  });

  conversation.updatedAt = now;

  return conversation;
}

// Update human review status
function setHumanReviewStatus(conversationId, reviewStatus) {
  const conversation = getConversation(conversationId);

  if (!conversation) {
    return null;
  }

  const allowedStatuses = [
    "PENDING",
    "IN_REVIEW",
    "RESOLVED"
  ];

  if (!allowedStatuses.includes(reviewStatus)) {
    throw new Error("Invalid human review status");
  }

  if (conversation.outcome !== "HUMAN_REVIEW_REQUIRED") {
    throw new Error(
      "Conversation does not require human review"
    );
  }

  const previousStatus = conversation.reviewStatus || "PENDING";

  conversation.reviewStatus = reviewStatus;

  const now = new Date();

  conversation.events.push({
    id: randomUUID(),
    type: "HUMAN_REVIEW_STATUS_UPDATED",
    description: `Human review status changed from ${previousStatus} to ${reviewStatus}`,
    timestamp: now
  });

  conversation.updatedAt = now;

  return conversation;
}

// Add reviewer note
function addHumanReviewNote(conversationId, note) {
  const conversation = getConversation(conversationId);

  if (!conversation) {
    return null;
  }

  if (conversation.outcome !== "HUMAN_REVIEW_REQUIRED") {
    throw new Error(
      "Conversation does not require human review"
    );
  }

  if (!note || !note.trim()) {
    throw new Error("Reviewer note cannot be empty");
  }

  const now = new Date();

  const reviewerNote = {
    id: randomUUID(),
    note: note.trim(),
    timestamp: now
  };

  conversation.reviewerNotes.push(reviewerNote);

  conversation.events.push({
    id: randomUUID(),
    type: "REVIEWER_NOTE_ADDED",
    description: `Reviewer note added: ${note.trim()}`,
    timestamp: now
  });

  conversation.updatedAt = now;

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

  const now = new Date();

  conversation.events.push({
    id: randomUUID(),
    type: "CONVERSATION_CLOSED",
    description: "Conversation closed",
    timestamp: now
  });

  conversation.updatedAt = now;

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
  getAllConversations,
  getHumanReviewConversations,
  addMessage,
  setOutcome,
  setHumanReviewStatus,
  addHumanReviewNote,
  closeConversation,
  getConversationTimeline
};
