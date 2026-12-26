
import { useEffect, useState } from "react";
import "./App.css";

const API_BASE_URL = (
  import.meta.env.VITE_API_URL ||
  "http://localhost:5000"
).replace(/\/$/, "") + "/api";
function App() {
  const [shipments, setShipments] = useState([]);
  const [search, setSearch] = useState("");
  const [statusFilter, setStatusFilter] = useState("ALL");

  const [selectedShipment, setSelectedShipment] = useState(null);
  const [conversationId, setConversationId] = useState("");
  const [messages, setMessages] = useState([]);
  const [events, setEvents] = useState([]);
  const [customerMessage, setCustomerMessage] = useState("");

  const [humanReviews, setHumanReviews] = useState([]);
  const [reviewLoading, setReviewLoading] = useState(false);
  const [reviewNotes, setReviewNotes] = useState({});
  const [reviewActionLoading, setReviewActionLoading] = useState("");

  const [loading, setLoading] = useState(true);
  const [sending, setSending] = useState(false);
  const [error, setError] = useState("");

  const [page, setPage] = useState(1);
  const [pagination, setPagination] = useState({
    currentPage: 1,
    pageSize: 10,
    totalShipments: 0,
    totalPages: 0,
    hasNextPage: false,
    hasPreviousPage: false,
  });

  // Load shipments with pagination
  async function loadShipments(pageToLoad = page) {
    try {
      setLoading(true);
      setError("");

      const response = await fetch(
        `${API_BASE_URL}/shipments?page=${pageToLoad}&limit=10`
      );

      if (!response.ok) {
        throw new Error("Unable to load shipments");
      }

      const data = await response.json();

      setShipments(data.shipments || []);
      setPagination(data.pagination);
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  }

  // Load conversations requiring human review
  async function loadHumanReviews() {
    try {
      setReviewLoading(true);

      const response = await fetch(`${API_BASE_URL}/conversations`);

      const data = await response.json();

      if (!response.ok) {
        throw new Error(
          data.message || "Unable to load human review conversations"
        );
      }

      setHumanReviews(data.conversations || []);
    } catch (err) {
      setError(err.message);
    } finally {
      setReviewLoading(false);
    }
  }

  // Update human review status
  async function updateReviewStatus(id, status) {
    const actionKey = `${id}:${status}`;
    setReviewActionLoading(actionKey);
    setError("");

    try {
      const response = await fetch(
        `${API_BASE_URL}/conversations/${id}/review/status`,
        {
          method: "PATCH",
          headers: {
            "Content-Type": "application/json",
          },
          body: JSON.stringify({ status }),
        }
      );

      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.message || "Unable to update review status");
      }

      await loadHumanReviews();

      if (conversationId === id) {
        await loadConversationTimeline(id);
      }
    } catch (err) {
      setError(err.message);
    } finally {
      setReviewActionLoading("");
    }
  }

  // Add a note from the operations reviewer
  async function addReviewerNote(id) {
    const note = (reviewNotes[id] || "").trim();

    if (!note) {
      setError("Please enter a reviewer note before saving.");
      return;
    }

    const actionKey = `${id}:NOTE`;
    setReviewActionLoading(actionKey);
    setError("");

    try {
      const response = await fetch(
        `${API_BASE_URL}/conversations/${id}/review/notes`,
        {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
          },
          body: JSON.stringify({ note }),
        }
      );

      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.message || "Unable to save reviewer note");
      }

      setReviewNotes((previous) => ({
        ...previous,
        [id]: "",
      }));

      await loadHumanReviews();

      if (conversationId === id) {
        await loadConversationTimeline(id);
      }
    } catch (err) {
      setError(err.message);
    } finally {
      setReviewActionLoading("");
    }
  }

  useEffect(() => {
    loadShipments(page);
  }, [page]);

  // Load human review queue when dashboard opens
  useEffect(() => {
    loadHumanReviews();
  }, []);

  // Refresh dashboard data
  async function refreshDashboard() {
    await Promise.all([
      loadShipments(page),
      loadHumanReviews(),
    ]);
  }

  // Load conversation and timeline
  async function loadConversationTimeline(id) {
    if (!id) return;

    try {
      const response = await fetch(
        `${API_BASE_URL}/conversations/${id}`
      );

      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.message || "Unable to load timeline");
      }

      setEvents(data.conversation.events || []);
      setMessages(data.conversation.messages || []);
    } catch (err) {
      setError(err.message);
    }
  }

  // Start customer conversation
  async function startConversation(shipment) {
    try {
      setError("");
      setSelectedShipment(shipment);
      setConversationId("");
      setMessages([]);
      setEvents([]);
      setCustomerMessage("");

      const response = await fetch(`${API_BASE_URL}/conversations`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          awb: shipment.awb,
        }),
      });

      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.message || "Could not start conversation");
      }

      setConversationId(data.conversation_id);

      await loadConversationTimeline(data.conversation_id);
    } catch (err) {
      setError(err.message);
    }
  }

  // Send customer message
  async function sendMessage(event) {
    event.preventDefault();

    if (!customerMessage.trim() || !conversationId || sending) return;

    const message = customerMessage.trim();

    setCustomerMessage("");
    setSending(true);
    setError("");

    try {
      const response = await fetch(
        `${API_BASE_URL}/conversations/${conversationId}/messages`,
        {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
          },
          body: JSON.stringify({
            text: message,
          }),
        }
      );

      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.message || "Message could not be sent");
      }

      await loadConversationTimeline(conversationId);
      await loadShipments(page);
      await loadHumanReviews();
    } catch (err) {
      setError(err.message);
    } finally {
      setSending(false);
    }
  }

  // Refresh timeline
  async function refreshTimeline() {
    if (conversationId) {
      await loadConversationTimeline(conversationId);
    }
  }

  // Format timestamp
  function formatTimestamp(timestamp) {
    return new Date(timestamp).toLocaleString();
  }

  // Normalize shipment status
  function getStatus(shipment) {
    return (shipment.ndr?.status || "UNKNOWN").toUpperCase();
  }

  // Search and filter shipments on current page
  const filteredShipments = shipments.filter((shipment) => {
    const query = search.toLowerCase();

    const matchesSearch =
      shipment.awb.toLowerCase().includes(query) ||
      shipment.customerName.toLowerCase().includes(query);

    const status = getStatus(shipment);

    const matchesStatus =
      statusFilter === "ALL" || status === statusFilter;

    return matchesSearch && matchesStatus;
  });

  // Metrics based on shipments loaded on the current page
  const pendingCount = shipments.filter(
    (shipment) => getStatus(shipment) === "PENDING"
  ).length;

  const resolvedCount = shipments.filter((shipment) =>
    ["REATTEMPT_SCHEDULED", "ADDRESS_UPDATED"].includes(
      getStatus(shipment)
    )
  ).length;

  const rtoCount = shipments.filter(
    (shipment) => getStatus(shipment) === "RTO_REQUESTED"
  ).length;

  return (
    <div className="dashboard">
      {/* Sidebar */}
      <aside className="sidebar">
        <div className="brand">
          <span className="brand-icon">D</span>
          <span>Dellivery</span>
        </div>

        <p className="sidebar-label">WORKSPACE</p>

        <div className="nav-item active">▦ Overview</div>
        <div className="nav-item">□ Shipments</div>
        <div className="nav-item">◷ Conversations</div>
        <div className="nav-item">▤ Analytics</div>

        <div className="sidebar-bottom">
          <span>AI NDR Agent</span>
          <small>Development environment</small>
        </div>
      </aside>

      {/* Main dashboard */}
      <main className="main-content">
        {/* Header */}
        <header className="topbar">
          <div>
            <h1>Operations Dashboard</h1>
            <p>Monitor shipments and resolve delivery failures.</p>
          </div>

          <div className="admin-profile">
            <span className="avatar">O</span>
            <span>Operations Team</span>
          </div>
        </header>

        {/* Welcome section */}
        <section className="welcome-section">
          <div>
            <h2>Delivery operations</h2>
            <p>Track NDR shipments and customer resolutions.</p>
          </div>

          <button
            className="refresh-button"
            onClick={refreshDashboard}
            disabled={loading || reviewLoading}
          >
            {loading || reviewLoading ? "Loading..." : "↻ Refresh"}
          </button>
        </section>

        {/* Error message */}
        {error && <div className="error-message">{error}</div>}

        {/* Metrics */}
        <section className="metrics-grid">
          <div className="metric-card">
            <span>Total shipments</span>
            <h2>{pagination.totalShipments}</h2>
            <small>All demo shipments</small>
          </div>

          <div className="metric-card">
            <span>Pending NDR</span>
            <h2>{pendingCount}</h2>
            <small>On current page</small>
          </div>

          <div className="metric-card">
            <span>Resolved</span>
            <h2>{resolvedCount}</h2>
            <small>On current page</small>
          </div>

          <div className="metric-card">
            <span>RTO Requested</span>
            <h2>{rtoCount}</h2>
            <small>On current page</small>
          </div>
        </section>

        {/* Human Review Section */}
        <section className="panel human-review-panel">
          <div className="panel-header">
            <div>
              <h3>Human Review Queue</h3>
              <p>
                Conversations flagged for operations team attention.
              </p>
            </div>

            <button
              className="refresh-button"
              onClick={loadHumanReviews}
              disabled={reviewLoading}
            >
              {reviewLoading ? "Loading..." : "↻ Refresh"}
            </button>
          </div>

          <div className="review-summary">
            <div>
              <span>Awaiting human review</span>
              <h2>{humanReviews.length}</h2>
            </div>
          </div>

          {reviewLoading ? (
            <p className="empty-state">
              Loading human review conversations...
            </p>
          ) : humanReviews.length === 0 ? (
            <p className="empty-state">
              No conversations currently require human review.
            </p>
          ) : (
            <div className="human-review-list">
              {humanReviews.map((conversation) => (
                <div
                  className="human-review-card"
                  key={conversation.id}
                >
                  <div className="review-card-header">
                    <div>
                      <strong>{conversation.customerName}</strong>
                      <p>{conversation.awb}</p>
                      <small>{conversation.phone}</small>
                    </div>

                    <div className="review-status-group">
                      <span className="review-status-badge">
                        Human Review Required
                      </span>
                      <span className={`review-status-badge ${
                        conversation.reviewStatus === "IN_REVIEW"
                          ? "in-review"
                          : "pending"
                      }`}>
                        {(conversation.reviewStatus || "PENDING").replaceAll("_", " ")}
                      </span>
                    </div>
                  </div>

                  <div className="review-details">
                    <p>
                      <strong>Language:</strong>{" "}
                      {conversation.language}
                    </p>

                    <p>
                      <strong>Conversation status:</strong>{" "}
                      {conversation.status}
                    </p>

                    <p>
                      <strong>Outcome:</strong>{" "}
                      {conversation.outcome}
                    </p>

                    <p>
                      <strong>Pending action:</strong>{" "}
                      {conversation.pendingAction || "N/A"}
                    </p>
                  </div>

                  <div className="review-messages">
                    <strong>Conversation messages</strong>

                    {(conversation.messages || []).map(
                      (message, index) => (
                        <div
                          className={`review-message ${message.sender}`}
                          key={message.id || index}
                        >
                          <span>
                            {message.sender === "agent"
                              ? "AI Agent"
                              : "Customer"}
                          </span>

                          <p>{message.text}</p>

                          <small>
                            {formatTimestamp(message.timestamp)}
                          </small>
                        </div>
                      )
                    )}
                  </div>

                  <div className="review-events">
                    <strong>Event history</strong>

                    {(conversation.events || []).map(
                      (item, index) => (
                        <div
                          className="review-event"
                          key={item.id || index}
                        >
                          <span>
                            {item.type.replaceAll("_", " ")}
                          </span>

                          <p>{item.description}</p>

                          <small>
                            {formatTimestamp(item.timestamp)}
                          </small>
                        </div>
                      )
                    )}
                  </div>

                  {/* Reviewer notes */}
                  <div className="reviewer-notes">
                    <strong>Reviewer notes</strong>

                    {(conversation.reviewerNotes || []).length === 0 ? (
                      <p className="empty-state">No reviewer notes yet.</p>
                    ) : (
                      (conversation.reviewerNotes || []).map((item) => (
                        <div className="review-event" key={item.id}>
                          <p>{item.note}</p>
                          <small>{formatTimestamp(item.timestamp)}</small>
                        </div>
                      ))
                    )}
                  </div>

                  {/* Reviewer actions */}
                  <div className="reviewer-actions">
                    <label htmlFor={`review-note-${conversation.id}`}>
                      Add a reviewer note
                    </label>
                    <textarea
                      id={`review-note-${conversation.id}`}
                      rows="3"
                      placeholder="Enter actions taken or the resolution details..."
                      value={reviewNotes[conversation.id] || ""}
                      onChange={(event) =>
                        setReviewNotes((previous) => ({
                          ...previous,
                          [conversation.id]: event.target.value,
                        }))
                      }
                      disabled={reviewActionLoading !== ""}
                    />

                    <div className="reviewer-action-buttons">
                      <button
                        type="button"
                        className="primary-button"
                        onClick={() => addReviewerNote(conversation.id)}
                        disabled={
                          reviewActionLoading !== "" ||
                          !(reviewNotes[conversation.id] || "").trim()
                        }
                      >
                        {reviewActionLoading === `${conversation.id}:NOTE`
                          ? "Saving..."
                          : "Save Note"}
                      </button>

                      {(conversation.reviewStatus || "PENDING") === "PENDING" && (
                        <button
                          type="button"
                          className="primary-button"
                          onClick={() =>
                            updateReviewStatus(conversation.id, "IN_REVIEW")
                          }
                          disabled={reviewActionLoading !== ""}
                        >
                          {reviewActionLoading === `${conversation.id}:IN_REVIEW`
                            ? "Starting..."
                            : "Start Review"}
                        </button>
                      )}

                      {conversation.reviewStatus === "IN_REVIEW" && (
                        <button
                          type="button"
                          className="primary-button"
                          onClick={() =>
                            updateReviewStatus(conversation.id, "RESOLVED")
                          }
                          disabled={reviewActionLoading !== ""}
                        >
                          {reviewActionLoading === `${conversation.id}:RESOLVED`
                            ? "Resolving..."
                            : "Resolve Review"}
                        </button>
                      )}
                    </div>
                  </div>
                </div>
              ))}
            </div>
          )}
        </section>

        {/* Shipment and chat panels */}
        <section className="content-grid">
          {/* Shipment panel */}
          <div className="panel shipments-panel">
            <div className="panel-header">
              <div>
                <h3>NDR Shipments</h3>
                <p>Review shipments requiring attention.</p>
              </div>
            </div>

            {/* Search and status filter */}
            <div className="shipment-filters">
              <input
                type="text"
                placeholder="Search AWB or customer..."
                value={search}
                onChange={(event) => setSearch(event.target.value)}
              />

              <select
                value={statusFilter}
                onChange={(event) => setStatusFilter(event.target.value)}
              >
                <option value="ALL">All statuses</option>
                <option value="PENDING">Pending</option>
                <option value="REATTEMPT_SCHEDULED">
                  Resolved - Reattempt Scheduled
                </option>
                <option value="ADDRESS_UPDATED">Address Updated</option>
                <option value="RTO_REQUESTED">RTO Requested</option>
              </select>
            </div>

            {loading ? (
              <p className="empty-state">Loading shipments...</p>
            ) : filteredShipments.length === 0 ? (
              <p className="empty-state">
                No shipments match your search or filter.
              </p>
            ) : (
              <div className="shipment-list">
                {filteredShipments.map((shipment) => (
                  <div className="shipment-row" key={shipment.awb}>
                    <div>
                      <strong>{shipment.awb}</strong>
                      <p>{shipment.customerName}</p>
                      <small>
                        {shipment.ndr?.reason || "NDR pending"}
                      </small>
                    </div>

                    <div className="shipment-actions">
                      <span className="status-badge">
                        {getStatus(shipment).replaceAll("_", " ")}
                      </span>

                      <button
                        className="primary-button"
                        onClick={() => startConversation(shipment)}
                      >
                        Open chat
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            )}

            {/* Pagination */}
            <div className="pagination-controls">
              <button
                className="refresh-button"
                disabled={!pagination.hasPreviousPage || loading}
                onClick={() => setPage((previous) => previous - 1)}
              >
                Previous
              </button>

              <span>
                Page {pagination.currentPage} of {pagination.totalPages}
              </span>

              <button
                className="refresh-button"
                disabled={!pagination.hasNextPage || loading}
                onClick={() => setPage((previous) => previous + 1)}
              >
                Next
              </button>
            </div>
          </div>

          {/* Customer chat panel */}
          <div className="panel chat-panel">
            <div className="panel-header">
              <div>
                <h3>Customer Conversation</h3>
                <p>
                  {selectedShipment
                    ? `Shipment ${selectedShipment.awb}`
                    : "Select a shipment to begin"}
                </p>
              </div>
            </div>

            <div className="chat-messages">
              {messages.length === 0 ? (
                <div className="empty-state">
                  Select a shipment and click Open chat.
                </div>
              ) : (
                messages.map((message, index) => (
                  <div
                    key={message.id || index}
                    className={`message ${message.sender}`}
                  >
                    <span>
                      {message.sender === "agent" ? "AI Agent" : "Customer"}
                    </span>

                    <p>{message.text}</p>
                  </div>
                ))
              )}
            </div>

            <form className="chat-input" onSubmit={sendMessage}>
              <input
                type="text"
                placeholder="Type customer message..."
                value={customerMessage}
                onChange={(event) =>
                  setCustomerMessage(event.target.value)
                }
                disabled={!conversationId || sending}
              />

              <button
                type="submit"
                className="primary-button"
                disabled={!conversationId || sending}
              >
                {sending ? "Sending..." : "Send"}
              </button>
            </form>
          </div>
        </section>

        {/* Shipment Event Timeline */}
        <section className="panel timeline-panel">
          <div className="panel-header">
            <div>
              <h3>Shipment Event Timeline</h3>
              <p>
                Track every customer interaction and resolution event.
              </p>
            </div>

            {conversationId && (
              <button
                className="refresh-button"
                onClick={refreshTimeline}
              >
                ↻ Refresh timeline
              </button>
            )}
          </div>

          {!conversationId ? (
            <p className="empty-state">
              Open a shipment conversation to view its event timeline.
            </p>
          ) : events.length === 0 ? (
            <p className="empty-state">No events recorded yet.</p>
          ) : (
            <div className="timeline-list">
              {events.map((item, index) => (
                <div
                  className="timeline-event"
                  key={item.id || index}
                >
                  <div className="timeline-marker"></div>

                  <div className="timeline-event-content">
                    <strong>
                      {item.type.replaceAll("_", " ")}
                    </strong>

                    <p>{item.description}</p>

                    <small>{formatTimestamp(item.timestamp)}</small>
                  </div>
                </div>
              ))}
            </div>
          )}
        </section>

        {/* Footer */}
        <footer className="footer">
          Dellivery AI NDR Agent · Local development demo
        </footer>
      </main>
    </div>
  );
}

export default App;
