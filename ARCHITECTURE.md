
# Dellivery – System Architecture

## 1. Overview

Dellivery is a web-based NDR (Non-Delivery Report) resolution demo. It helps operations teams handle failed delivery attempts through customer conversations, delivery rescheduling, address correction, and human review.

The current implementation uses a rule-based agent and synthetic in-memory shipment data.

## 2. Architecture Diagram

```mermaid
flowchart TD
    A[Shipment / NDR Events] --> B[Express Backend API]
    B --> C[Shipment Store]
    B --> D[Conversation Routes]
    D --> E[Agent Service]
    E --> F[Language Detection]
    E --> G[Intent Detection]
    F --> H[Customer Chat]
    G --> H
    H --> I[Customer Response]
    I --> E
    E --> J[Resolution Processing]
    J --> C
    J --> K[Conversation Store]
    K --> L[Event Timeline]
    C --> M[Operations Dashboard]
    K --> M
    M --> N[Human Review Queue]
```

## 3. Main Components

### Frontend
- React and Vite.
- Operations dashboard for shipment monitoring.
- Customer chat interface.
- Human Review Queue.
- Shipment event timeline.

### Backend
- Node.js and Express.
- REST API routes for shipments and conversations.
- Agent service for language and intent detection.
- Shipment and conversation stores.
- TMS client module for external TMS communication attempts.

### Deployment
- Frontend: Vercel.
- Backend: Render.
- Source code: GitHub.

## 4. Data Model

The current application uses in-memory JavaScript records rather than a persistent database.

### Shipment
- AWB / shipment identifier
- Customer name
- Customer phone
- Delivery failure reason
- Shipment status
- Delivery address
- Resolution outcome

### Conversation
- Conversation identifier
- Shipment AWB
- Customer messages
- Agent messages
- Conversation status
- Resolution outcome
- Pending action
- Human review status
- Reviewer notes
- Event history

### Human Review
- Review status: PENDING, IN_REVIEW, RESOLVED
- Reviewer notes
- Review events
- Associated conversation

## 5. Conversation Workflow

1. A shipment with a delivery failure is displayed on the operations dashboard.
2. An operator opens the customer chat.
3. The customer describes the delivery issue.
4. The agent detects the language and customer intent using rule-based logic.
5. The agent asks for missing information or confirmation.
6. The system records the selected resolution in demo shipment and conversation records.
7. Difficult requests can be transferred to the Human Review Queue.
8. An operator reviews the conversation, adds notes, and resolves the review.

## 6. API Overview

The backend exposes these verified API routes:

| Method | Endpoint | Purpose |
|---|---|---|
| GET | /api/health | Backend health check |
| GET | /api/shipments | List shipments with pagination |
| GET | /api/shipments/:awb | Retrieve a shipment by AWB |

Additional shipment and conversation routes are implemented in the backend route files. Refer to those files for their exact paths and methods.

## 7. Architecture Trade-offs

### In-memory storage
Advantage: Simple to build and demonstrate quickly.

Trade-off: Data resets when the backend restarts. It is not suitable for production persistence.

### Rule-based agent
Advantage: Predictable behavior, fast responses, and easy testing.

Trade-off: Less flexible than an LLM for complex or unexpected customer messages.

### Separate frontend and backend deployments
Advantage: Independent deployment and easier maintenance.

Trade-off: Requires correct API URL and CORS configuration.

### Simulated customer channel
Advantage: Demonstrates the conversation workflow without requiring messaging-provider credentials.

Trade-off: Does not send actual WhatsApp or Telegram messages.

## 8. Current Limitations

- Production TMS integration is not verified.
- No persistent database is configured.
- Delivery reattempts are recorded as demo outcomes, not actual courier bookings.
- No live WhatsApp integration.
- The agent is rule-based, not LLM-powered.
- Payment gateway integration is not implemented.

## 9. Future Improvements

- Integrate the actual TMS through webhooks or polling.
- Use PostgreSQL for persistent storage.
- Add WhatsApp or Telegram integration.
- Introduce an LLM with confirmation and safety controls.
- Add retry handling, monitoring, and audit logging.
- Support real courier reattempt scheduling.
