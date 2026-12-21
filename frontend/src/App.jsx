
import { useEffect, useState } from "react";
import "./App.css";

const API_BASE_URL = "http://localhost:5000/api";

function App() {
  const [shipments, setShipments] = useState([]);
  const [search, setSearch] = useState("");
  const [selectedShipment, setSelectedShipment] = useState(null);
  const [conversationId, setConversationId] = useState("");
  const [messages, setMessages] = useState([]);
  const [events, setEvents] = useState([]);
  const [customerMessage, setCustomerMessage] = useState("");
  const [loading, setLoading] = useState(true);
  const [sending, setSending] = useState(false);
  const [error, setError] = useState("");

  async function loadShipments() {
    try {
      setLoading(true);
      setError("");

      const response = await fetch(`${API_BASE_URL}/shipments`);
      if (!response.ok) throw new Error("Unable to load shipments");

      const data = await response.json();
      setShipments(data.shipments || []);
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    loadShipments();
  }, []);

  // Retrieve conversation and its event timeline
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
      console.log("Timeline events:", data.conversation.events);
    } catch (err) {
      setError(err.message);
    }
  }

  async function startConversation(shipment) {
    try {
      setError("");
      setSelectedShipment(shipment);
      setConversationId("");
      setMessages([]);
      setEvents([]);

      const response = await fetch(`${API_BASE_URL}/conversations`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ awb: shipment.awb })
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
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ text: message })
        }
      );

      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.message || "Message could not be sent");
      }

      // Reload complete conversation and timeline
      await loadConversationTimeline(conversationId);
      await loadShipments();
    } catch (err) {
      setError(err.message);
    } finally {
      setSending(false);
    }
  }

  function formatTimestamp(timestamp) {
    return new Date(timestamp).toLocaleString();
  }

  const filteredShipments = shipments.filter(shipment => {
    const query = search.toLowerCase();

    return (
      shipment.awb.toLowerCase().includes(query) ||
      shipment.customerName.toLowerCase().includes(query)
    );
  });

  const activeCount = shipments.filter(
    shipment => shipment.ndr?.status === "PENDING"
  ).length;

  return (
    <div className="dashboard">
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

      <main className="main-content">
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

        <section className="welcome-section">
          <div>
            <h2>Delivery operations</h2>
            <p>Track NDR shipments and customer resolutions.</p>
          </div>

          <button className="refresh-button" onClick={loadShipments}>
            ↻ Refresh
          </button>
        </section>

        {error && <div className="error-message">{error}</div>}

        <section className="metrics-grid">
          <div className="metric-card">
            <span>Total shipments</span>
            <h2>{shipments.length}</h2>
            <small>Available in demo store</small>
          </div>

          <div className="metric-card">
            <span>Pending NDR</span>
            <h2>{activeCount}</h2>
            <small>Awaiting resolution</small>
          </div>

          <div className="metric-card">
            <span>Conversations</span>
            <h2>—</h2>
            <small>Session-based tracking</small>
          </div>

          <div className="metric-card">
            <span>Rescue rate</span>
            <h2>—</h2>
            <small>Requires outcome aggregation</small>
          </div>
        </section>

        <section className="content-grid">
          <div className="panel shipments-panel">
            <div className="panel-header">
              <div>
                <h3>NDR Shipments</h3>
                <p>Review shipments requiring attention.</p>
              </div>

              <input
                type="text"
                placeholder="Search AWB or customer..."
                value={search}
                onChange={event => setSearch(event.target.value)}
              />
            </div>

            {loading ? (
              <p className="empty-state">Loading shipments...</p>
            ) : filteredShipments.length === 0 ? (
              <p className="empty-state">No shipments found.</p>
            ) : (
              <div className="shipment-list">
                {filteredShipments.map(shipment => (
                  <div className="shipment-row" key={shipment.awb}>
                    <div>
                      <strong>{shipment.awb}</strong>
                      <p>{shipment.customerName}</p>
                      <small>{shipment.ndr?.reason || "NDR pending"}</small>
                    </div>

                    <div className="shipment-actions">
                      <span className="status-badge">
                        {shipment.ndr?.status || "UNKNOWN"}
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
          </div>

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
                    key={index}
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
                onChange={event => setCustomerMessage(event.target.value)}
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
                onClick={() => loadConversationTimeline(conversationId)}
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
                <div className="timeline-event" key={item.id || index}>
                  <div className="timeline-marker"></div>

                  <div className="timeline-event-content">
                    <strong>{item.type.replaceAll("_", " ")}</strong>
                    <p>{item.description}</p>
                    <small>{formatTimestamp(item.timestamp)}</small>
                  </div>
                </div>
              ))}
            </div>
          )}
        </section>

        <footer className="footer">
          Dellivery AI NDR Agent · Local development demo
        </footer>
      </main>
    </div>
  );
}

export default App;
