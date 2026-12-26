# Dellivery – AI-Powered NDR Resolution Agent

Dellivery is an AI-assisted delivery exception management system that helps reduce Return-to-Origin (RTO) failures through multilingual customer conversations and an operations dashboard.

## Live Demo

- **Frontend:** https://dellivery-ndr-agent-nine.vercel.app/
- **Backend Health:** https://dellivery-ndr-agent-87e8.onrender.com/api/health
- **GitHub Repository:** https://github.com/MedagamBhargavi/dellivery-ndr-agent

## Problem Statement

In e-commerce logistics, many Cash on Delivery (COD) orders fail during the first delivery attempt because customers are unavailable, addresses are incorrect, or customers refuse delivery.

Repeated delivery failures increase operational costs and cause unnecessary returns.

Dellivery helps automate customer communication and resolve Non-Delivery Reports (NDRs).

## Key Features

- **Operations Dashboard:** View shipments and their NDR statuses.
- **Customer Chat Interface:** Simulate customer-agent conversations.
- **Multilingual Support:** English, Hindi, Tamil, and Hinglish.
- **Delivery Rescheduling:** Extract requested dates and time slots and ask customers to confirm.
- **Address Correction:** Collect and validate corrected addresses and PIN codes.
- **Order Refusal Handling:** Record customer refusal for operational review.
- **Prepaid Payment Requests:** Handle requests to switch from COD to online payment.
- **Opt-Out Handling:** Recognize STOP requests.
- **Conversation Timeline:** Track customer messages, agent responses, and resolution events.
- **Human Review:** Escalate complex cases, add reviewer notes, and resolve reviews.
- **Automated Tests:** Verify language detection, intent detection, delivery-slot extraction, and message processing.

## System Architecture

```mermaid
flowchart TD
    A[NDR Shipment Events] --> B[Express Backend API]
    B --> C[Shipment Store]
    B --> D[Agent Service]
    D --> E[Language and Intent Detection]
    E --> F[Customer Chat Interface]
    F --> D
    D --> G[Resolution Processing]
    G --> C
    B --> H[Human Review Queue]
    B --> I[Conversation Timeline]
    C --> J[React Operations Dashboard]
    H --> J
    I --> J
```

See [ARCHITECTURE.md](./ARCHITECTURE.md) for detailed architecture, data models, workflow, and design trade-offs.

## Technology Stack

### Frontend
- React
- Vite
- JavaScript
- CSS

### Backend
- Node.js
- Express.js
- Axios
- REST APIs

### Testing
- Node.js Test Runner
- Node.js Assert

### Deployment
- Vercel (Frontend)
- Render (Backend)
- GitHub (Source Code)

## Project Structure

```text
dellivery-ndr-agent/
├── backend/
│   ├── src/
│   │   ├── routes/
│   │   ├── services/
│   │   └── server.js
│   ├── tests/
│   ├── .env.example
│   └── package.json
├── frontend/
│   └── src/
├── docs/
├── ARCHITECTURE.md
├── README.md
└── .gitignore
```

## Installation and Setup

### Prerequisites

- Node.js and npm
- Git

### 1. Clone the Repository

```bash
git clone https://github.com/MedagamBhargavi/dellivery-ndr-agent.git
cd dellivery-ndr-agent
```

### 2. Configure and Start the Backend

```bash
cd backend
npm install
```

Create a `.env` file using `.env.example` as a reference.

```bash
npm run dev
```

Backend runs at:

`http://localhost:5000`

### 3. Start the Frontend

Open another terminal:

```bash
cd frontend
npm install
npm run dev
```

Frontend runs at:

`http://localhost:5173`

For deployment, configure the frontend environment variable `VITE_API_URL` with the backend API URL.

### 4. Run Automated Tests

From the backend directory:

```bash
npm test
```

## Environment Variables
ENABLE_EVAL_ENDPOINTS | Enables evaluation API routes when set to true

Backend configuration is documented in `backend/.env.example`.

| Variable | Purpose |
|---|---|
| PORT | Backend server port |
| TMS_BASE_URL | Optional TMS API base URL |
| TMS_API_KEY | Optional TMS API key |
| TMS_API_KEY_HEADER | Optional API key header name |

Frontend configuration:

| Variable | Purpose |
|---|---|
| VITE_API_URL | Backend API base URL |

**Security:** Never commit real API keys, passwords, or secrets. Keep actual credentials in your local `.env` file.
## Evaluation API Endpoints

The evaluation endpoints are enabled on the deployed backend using `ENABLE_EVAL_ENDPOINTS=true`.

### 1. Start an Evaluation Conversation

**Endpoint:** `POST /api/eval/conversations`

Request body:

```json
{
  "awb": "SHIPMENT_AWB",
  "tms_api_key": "YOUR_TMS_API_KEY"
}
```

Starts a conversation for an NDR shipment using the supplied TMS API key.

### 2. Send a Customer Message

**Endpoint:** `POST /api/eval/conversations/{id}/messages`

Request body:

```json
{
  "text": "I was unavailable. Please deliver tomorrow at 6 PM."
}
```

Processes the customer message and returns agent messages after the action and TMS write-back workflow completes.

**Integration status:** The evaluation routes are deployed and verified. Actual TMS tenant creation and write-back could not be verified because the TMS sandbox tenant-creation endpoint returned HTTP 500 during development.

## Demo Access and Test Logins

- No separate username or password is required for the current demo dashboard.
- Open the live frontend URL to access the operations dashboard.
- Use the synthetic shipment records to test customer conversations.
- Test human review using the operations dashboard.
- No real customer accounts or payment credentials are provided.

## Feature Status

| Feature | Status |
|---|---|
| Operations Dashboard | Implemented |
| Shipment Listing and Search | Implemented |
| Multilingual Conversations | Implemented |
| Delivery Rescheduling | Demo workflow |
| Address Correction | Demo workflow |
| Order Refusal Handling | Demo workflow |
| Prepaid Payment Requests | Demo workflow |
| STOP / Opt-Out Handling | Implemented |
| Conversation Timeline | Implemented |
| Human Review Queue | Implemented |
| Reviewer Notes and Resolution | Implemented |
| Automated Backend Tests | 30 tests passing |
| Production TMS Integration | Not implemented |
| Persistent Database | Not implemented |
| Live WhatsApp Integration | Not implemented |
| LLM-Powered Agent | Not implemented |

## Testing Results

The backend automated test suite has 30 passing tests.

| Test Area | Result |
|---|---|
| Language Detection | Passed |
| Delivery Slot Extraction | Passed |
| Invalid Time Validation | Passed |
| Intent Detection | Passed |
| Reply Generation | Passed |
| Complete Message Processing | Passed |

**Latest recorded test result: 30 passed, 0 failed.**

## AI Usage Log

AI assistance was used during development for:

- Planning application architecture and workflows.
- Generating and improving code suggestions.
- Debugging frontend and backend errors.
- Improving multilingual conversation handling.
- Preparing test scenarios and documentation.
- Reviewing implementation ideas and resolving development issues.

AI-generated suggestions were reviewed and tested during development.

**Agent implementation:** The current runtime agent uses rule-based language detection, intent detection, and predefined response logic. It does not call an external LLM API to generate customer responses.

## Demo Scope and Limitations

- The application uses synthetic shipment and in-memory conversation records.
- Data may reset when the backend restarts.
- Shipment updates and delivery scheduling are recorded in demo records.
- The current agent is rule-based, not LLM-powered.
- Production TMS integration has not been verified.
- Live courier booking, persistent database storage, and payment gateway integration are not implemented.
- PIN code validation checks format, not actual courier serviceability.
- Customer messaging is demonstrated through a web interface, not live WhatsApp or Telegram.

## Future Improvements

- Integrate a production TMS using webhooks or polling.
- Add PostgreSQL for persistent storage.
- Integrate an LLM with appropriate guardrails.
- Add WhatsApp or Telegram messaging.
- Implement real courier rescheduling and tracking.
- Add analytics for NDR resolution and RTO reduction.

## Author

**Bhargavi Medagam**

GitHub: https://github.com/MedagamBhargavi