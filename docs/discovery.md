# Dellivery AI NDR Agent — Discovery

## 1. Problem
Dellivery serves 2,000 D2C brands. Approximately 18% of Cash-on-Delivery orders fail on the first delivery attempt. Common reasons include customers being unreachable, incorrect addresses, order refusal, and customers not recognizing the order. Failed deliveries increase Return-to-Origin (RTO) costs by approximately ₹150–₹200 per shipment.

## 2. Users
- Customers receiving failed-delivery notifications.
- Delivery operations teams managing NDR shipments.
- D2C brand operations managers monitoring delivery performance.

## 3. Current Process
Delivery agents report failed delivery attempts. Operations teams manually contact customers, confirm availability or address details, and request reattempts or RTO. This process can be slow and difficult to scale across languages.

## 4. Proposed Solution
An AI-powered NDR resolution agent that:
- Communicates with customers in English, Hindi, Hinglish, and Tamil.
- Identifies the reason for delivery failure.
- Collects corrected address details or a preferred delivery slot.
- Confirms customer decisions.
- Updates the mock TMS.
- Provides an operations dashboard with conversation timelines and human takeover.

## 5. Success Metrics
Proposed pilot metrics:
- Customer contact rate.
- NDR resolution rate.
- Confirmed rescued shipments.
- Reattempt delivery success rate.
- Time to resolve.
- Duplicate TMS write-backs: zero.
- STOP opt-out compliance: 100%.

## 6. Scope
Included: NDR conversations, shipment lookup, rescheduling, address correction, prepaid-switch request, TMS write-back, operations dashboard, safety controls, and evaluation endpoints.

Excluded: Real production delivery execution, guaranteed refunds or discounts, and unrestricted autonomous actions.

## 7. Risks
- TMS outages or lost write-back responses.
- Incorrect address or pincode.
- LLM misunderstanding customer intent.
- PII exposure.
- Duplicate rescheduling.
- Language mismatch.
- Customer refusal or STOP opt-out.

Mitigations include validation, retries with idempotency, human takeover, PII masking, and explicit customer confirmation.