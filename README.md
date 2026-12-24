# Dellivery – AI-Powered NDR Resolution Agent

An AI-assisted delivery exception management system that helps reduce Return-to-Origin (RTO) failures by communicating with customers and collecting delivery instructions through a multilingual chat interface.

## Problem Statement

In e-commerce logistics, many Cash on Delivery (COD) orders fail during the first delivery attempt because customers are unavailable, addresses are incorrect, or customers refuse the order.

Repeated delivery failures increase operational costs and cause unnecessary returns.

Dellivery aims to automate customer communication and help resolve Non-Delivery Reports (NDRs).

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
- **Automated Tests:** Verify language detection, intent detection, delivery-slot extraction, and message processing.

## System Architecture

```text
Shipment / NDR Events
        |
        v
   Backend API
        |
        v
  Agent Orchestrator
        |
        v
 Language and Intent Detection
        |
        v
 Customer Chat Interface
        |
        v
 Customer Response
        |
        v
 Resolution Processing
        |
        v
 Demo Shipment Records
        |
        v
 Operations Dashboard
```

## Technology Stack

**Frontend**
- React
- Vite
- JavaScript
- CSS

**Backend**
- Node.js
- Express.js
- Axios

**Testing**
- Node.js Test Runner
- Node.js Assert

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
├── README.md
└── .gitignore
```

## Installation and Setup

### Prerequisites
- Node.js and npm
- Git

### 1. Clone the repository

```bash
git clone https://github.com/MedagamBhargavi/dellivery-ndr-agent.git
cd dellivery-ndr-agent
```

### 2. Start the backend

```bash
cd backend
npm install
```

Configure the backend environment variables using the provided `.env.example` file, if required.

Start the backend:

```bash
npm run dev
```

Backend runs at:

`http://localhost:5000`

### 3. Start the frontend

Open another terminal:

```bash
cd frontend
npm install
npm run dev
```

Frontend runs at:

`http://localhost:5173`

### 4. Run automated tests

From the backend directory:

```bash
npm test
```

## Testing Results

The backend automated test suite currently contains 30 passing tests.

| Test Area | Result |
|---|---|
| Language Detection | Passed |
| Delivery Slot Extraction | Passed |
| Invalid Time Validation | Passed |
| Intent Detection | Passed |
| Reply Generation | Passed |
| Complete Message Processing | Passed |

**Latest test result: 30 passed, 0 failed.**

## Demo Scope and Limitations

- The application currently uses synthetic in-memory shipment and conversation records.
- Shipment updates and delivery scheduling are recorded in demo records.
- The current agent uses rule-based language and intent detection; it is not an LLM-powered agent.
- Live courier booking, production TMS integration, persistent database storage, and payment gateway integration are not implemented.
- PIN code validation checks format, not actual courier serviceability.

## Future Improvements

- Integrate a live TMS through webhooks or polling.
- Add persistent database storage.
- Integrate WhatsApp or Telegram for real customer communication.
- Add an LLM-based multilingual agent.
- Implement real courier rescheduling and tracking.
- Add analytics for NDR resolution and RTO reduction.

## Author

**Bhargavi Medagam**

GitHub: https://github.com/MedagamBhargavi
