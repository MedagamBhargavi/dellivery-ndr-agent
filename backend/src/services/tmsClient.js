
const axios = require("axios");

const TMS_BASE_URL = process.env.TMS_BASE_URL;
const TMS_API_KEY = process.env.TMS_API_KEY;
const TMS_API_KEY_HEADER = process.env.TMS_API_KEY_HEADER;

// Global request spacing: one request every 2 seconds.
let lastRequestTime = 0;
let requestQueue = Promise.resolve();

const tms = axios.create({
  baseURL: TMS_BASE_URL,
  timeout: 15000
});

// Schedule requests safely, including concurrent requests.
async function waitForRateLimit() {
  const scheduledRequest = requestQueue.then(async () => {
    const elapsed = Date.now() - lastRequestTime;
    const waitTime = Math.max(0, 2000 - elapsed);

    if (waitTime > 0) {
      await new Promise((resolve) => setTimeout(resolve, waitTime));
    }

    lastRequestTime = Date.now();
  });

  requestQueue = scheduledRequest.catch(() => {});
  await scheduledRequest;
}

async function request(config, retries = 3) {
  if (!TMS_BASE_URL) {
    throw new Error("TMS_BASE_URL is not configured");
  }

  const method = (config.method || "get").toLowerCase();

  // Automatically retry reads. Retry writes only when an
  // idempotency key is provided and supported by the TMS.
  const isRead = ["get", "head", "options"].includes(method);
  const idempotencyKey = config.idempotencyKey;

  const headers = { ...(config.headers || {}) };

  if (TMS_API_KEY && TMS_API_KEY_HEADER) {
    headers[TMS_API_KEY_HEADER] = TMS_API_KEY;
  }

  if (idempotencyKey) {
    headers["Idempotency-Key"] = idempotencyKey;
  }

  const canRetry = isRead || Boolean(idempotencyKey);

  for (let attempt = 0; attempt <= retries; attempt++) {
    await waitForRateLimit();

    try {
      const response = await tms.request({
        ...config,
        headers
      });

      return response.data;
    } catch (error) {
      const status = error.response?.status;

      const retryable =
        !status || status === 429 || status >= 500;

      if (
        !canRetry ||
        !retryable ||
        attempt === retries
      ) {
        throw error;
      }

      const retryAfter = Number(
        error.response?.headers?.["retry-after"]
      );

      const delay = retryAfter > 0
        ? retryAfter * 1000
        : 1000 * Math.pow(2, attempt);

      console.log(
        `TMS retry ${attempt + 1}/${retries} after ${delay}ms`
      );

      await new Promise((resolve) =>
        setTimeout(resolve, delay)
      );
    }
  }
}

module.exports = {
  request
};
