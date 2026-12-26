
# Dellivery – System Architecture

## 1. Overview

Dellivery is a web-based Non-Delivery Report (NDR) resolution platform designed to help logistics operations teams reduce delivery failures and unnecessary Return-to-Origin (RTO) cases.

The system provides multilingual customer conversations, delivery rescheduling workflows, address correction, order refusal handling, and human review through an operations dashboard.

The current implementation uses a rule-based conversational agent, synthetic shipment records, and in-memory storage. It also includes evaluation API endpoints designed to communicate with an external TMS sandbox.

## 2. Architecture Diagram

```mermaid
flowchart TD
    A[Operations Dashboard] --> B[Express Backend API]
    U[Evaluation API] --> B

    B --> C[Shipment Routes]
    B --> D[Conversation Routes]
    B --> E[Evaluation Routes]

    C --> F[Shipment Store]
    D --> G[Agent Service]
    E --> G

    G --> H[Language Detection]
    G --> I[Intent Detection]
    H --> J[Response Generation]
    I --> J

    J --> K[Customer Conversation]
    K --> G

    G --> L[Resolution Processing]
    L --> F
    L --> M[Conversation Store]
    M --> N[Event Timeline]

    F --> A
    M --> A
    A --> O[Human Review Queue]

    E --> P[TMS Client]
    P -. Configured integration .-> Q[External TMS Sandbox]
```

The external TMS connection is implemented through a configurable client. Successful live TMS integration has not yet been verified.

## 3. Main Components

### Frontend

- React and Vite.
- Operations dashboard for shipment monitoring.
- Shipment listing, search, and status filters.
- Customer chat interface.
- Human Review Queue.
- Conversation timeline and reviewer notes.

### Backend

- Node.js and Express.js.
- REST API routes for shipments and conversations.
- Evaluation API routes for automated assessment.
- Agent service for language detection, intent detection, and response generation.
- Shipment and conversation stores.
- Address validation service.
- TMS client for external API communication.
- Idempotency keys and retry handling for supported TMS requests.

### Agent Service

The current conversational agent uses rule-based processing.

Its main responsibilities include:

- Detecting English, Hindi, Tamil, and Hinglish.
- Identifying customer intents.
- Extracting delivery time requests.
- Generating predefined multilingual responses.
- Handling customer confirmations.
- Supporting rescheduling, address correction, refusal, prepaid requests, and opt-out handling.
- Escalating complex cases for human review.

The runtime agent does not currently use an external LLM API.

### Deployment

- Frontend: Vercel.
- Backend: Render.
- Source code: GitHub.

## 4. Data Model

The current application uses in-memory JavaScript records rather than a persistent database.

### Shipment

- AWB / shipment identifier.
- Customer name.
- Customer phone.
- Delivery failure reason.
- Shipment status.
- Delivery address.
- Resolution outcome.

### Conversation

- Conversation identifier.
- Shipment AWB.
- Customer messages.
- Agent messages.
- Conversation status.
- Resolution outcome.
- Pending action.
- Human review status.
- Reviewer notes.
- Event history.

### Human Review

- Associated conversation.
- Review status: PENDING, IN_REVIEW, RESOLVED.
- Reviewer notes.
- Review events.

### Evaluation Session

- Evaluation conversation identifier.
- Associated shipment AWB.
- TMS API key reference held in server memory.
- Pending customer action.
- Conversation processing state.

Evaluation sessions and pending actions are stored in memory and are not persistent across backend restarts.

## 5. Conversation Workflow

1. A shipment with a delivery failure is displayed on the operations dashboard.
2. An operator opens the customer chat or an evaluation request starts a conversation.
3. The customer describes the delivery issue.
4. The agent detects the customer's language and intent using rule-based logic.
5. The agent asks for missing information or confirmation.
6. The customer confirms the requested action.
7. The system processes the selected resolution.
8. The system updates the relevant demo shipment and conversation records.
9. Complex, abusive, or unsupported requests can be transferred to the Human Review Queue.
10. An operator reviews the conversation, adds notes, and resolves the review.

For evaluation API workflows, the system attempts to retrieve shipment information and perform the corresponding TMS action through the TMS client.

Actual external TMS write-back has not been verified.

## 6. API Overview

### General API Endpoints

| Method | Endpoint | Purpose |
|---|---|---|
| GET | `/api/health` | Backend health check |
| GET | `/api/shipments` | List shipments with pagination |
| GET | `/api/shipments/:awb` | Retrieve a shipment by AWB |

Additional shipment and conversation endpoints are implemented in the backend route files.

### Evaluation API Endpoints

Evaluation routes are enabled on the deployed backend using:

`ENABLE_EVAL_ENDPOINTS=true`

#### 1. Start an Evaluation Conversation

**Method:** POST

**Endpoint:**

`/api/eval/conversations`

Request body:

```json
{
  "awb": "SHIPMENT_AWB",
  "tms_api_key": "YOUR_TMS_API_KEY"
}
```

Purpose:

- Accepts a shipment AWB and TMS API key.
- Attempts to retrieve the shipment and NDR information from the TMS sandbox.
- Creates an evaluation conversation.
- Returns the conversation ID and initial agent messages.

#### 2. Send a Customer Message

**Method:** POST

**Endpoint:**

`/api/eval/conversations/:id/messages`

Request body:

```json
{
  "text": "I was unavailable. Please deliver tomorrow at 6 PM."
}
```

Purpose:

- Processes a customer message.
- Detects customer intent and language.
- Requests confirmation when required.
- Attempts the corresponding TMS action after confirmation.
- Returns agent messages after the processing workflow completes.

**Integration status:** The evaluation endpoints are deployed and their request validation has been verified. Actual TMS tenant creation and write-back could not be verified because the TMS sandbox tenant-creation endpoint returned HTTP 500 during development.

## 7. Architecture Trade-offs

### In-memory storage

**Advantage:**
- Simple to implement and demonstrate quickly.
- No database setup required.

**Trade-off:**
- Data resets when the backend restarts.
- Not suitable for production persistence.
- Evaluation sessions and pending actions are not durable.

### Rule-based agent

**Advantage:**
- Predictable behavior.
- Fast responses.
- Easy to test and debug.
- No external LLM API dependency.

**Trade-off:**
- Less flexible than an LLM for complex or unexpected customer messages.
- Requires additional rules for new language patterns and intents.

### Separate frontend and backend deployments

**Advantage:**
- Independent deployment.
- Easier maintenance.
- Clear separation of responsibilities.

**Trade-off:**
- Requires correct API URL and CORS configuration.

### Simulated customer channel

**Advantage:**
- Demonstrates customer conversation workflows without messaging-provider credentials.

**Trade-off:**
- Does not send actual WhatsApp or Telegram messages.

## 8. TMS Reliability and Idempotency

The TMS client is designed to handle external API reliability constraints.

### Rate Limiting

- The TMS sandbox has a limit of 30 requests per minute per API key.
- Requests are spaced to avoid exceeding the configured request rate.

### Retry Handling

- Read requests can retry after network failures, rate limits, and server errors.
- Write requests are retried only when an idempotency key is supplied.
- Retry delays use exponential backoff, with support for the server's Retry-After response header.

### Idempotent Writes

- Write operations use stable idempotency keys associated with the conversation and action.
- This helps prevent duplicate actions when a request succeeds externally but its response is lost.

### Error Handling

- Failed external requests are returned as errors.
- The system does not report an external TMS action as successful without a successful response.
- Failed operations remain available for further handling or retry.

**Implementation limitation:** The TMS tenant-creation endpoint returned HTTP 500 during development. Therefore, successful external TMS operations and write-back have not been verified.

## 9. Security Considerations

- TMS API keys are supplied through request credentials or environment configuration.
- Evaluation API credentials are held in server-side memory rather than exposed in frontend code.
- Actual environment secrets are excluded from the Git repository.
- The `.env.example` file documents configuration variables without containing real credentials.

For production, evaluation credentials and sessions should use secure persistent storage, access controls, and appropriate credential-expiration policies.

## 10. Current Limitations

- Production TMS integration is not verified.
- TMS sandbox tenant creation currently returns HTTP 500.
- No persistent database is configured.
- Evaluation sessions and pending actions are stored in memory.
- Delivery reattempts are not verified as actual courier bookings.
- No live WhatsApp or Telegram integration.
- The agent is rule-based, not LLM-powered.
- Payment gateway integration is not implemented.
- PIN code validation checks format, not actual courier serviceability.
- Synthetic shipment and conversation data may reset when the backend restarts.

## 11. Future Improvements

- Complete and verify TMS integration through webhooks or polling.
- Use PostgreSQL for persistent shipment and conversation storage.
- Persist evaluation sessions and pending actions.
- Introduce an LLM with confirmation and safety controls.
- Add WhatsApp or Telegram messaging integration.
- Implement real courier reattempt scheduling.
- Improve monitoring, audit logging, and error recovery.
- Add analytics for NDR resolution rates and RTO reduction.
