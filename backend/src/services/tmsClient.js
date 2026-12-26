
const axios = require("axios");

const TMS_BASE_URL =
  process.env.TMS_BASE_URL ||
  "https://d2fx6o52qv8n2b.cloudfront.net";

const TMS_API_KEY = process.env.TMS_API_KEY;

// TMS sandbox limit: 30 requests per minute.
// Keep requests at least 2 seconds apart.
let lastRequestTime = 0;
let requestQueue = Promise.resolve();

async function waitForRateLimit() {
  const scheduledRequest = requestQueue.then(async () => {
    const elapsed = Date.now() - lastRequestTime;
    const waitTime = Math.max(0, 2000 - elapsed);

    if (waitTime > 0) {
      await new Promise((resolve) =>
        setTimeout(resolve, waitTime)
      );
    }

    lastRequestTime = Date.now();
  });

  requestQueue = scheduledRequest.catch(() => {});
  await scheduledRequest;
}

async function request(config, retries = 3) {
  const {
    apiKey,
    idempotencyKey,
    retries: customRetries,
    baseURL,
    ...axiosConfig
  } = config;

  const method = (axiosConfig.method || "get").toLowerCase();

  const isRead = ["get", "head", "options"].includes(method);

  const token = apiKey || TMS_API_KEY;

  if (!token) {
    throw new Error("TMS API key is missing");
  }

  const headers = {
    ...(axiosConfig.headers || {}),
    Authorization: `Bearer ${token}`
  };

  if (idempotencyKey) {
    headers["Idempotency-Key"] = idempotencyKey;
  }

  const canRetry = isRead || Boolean(idempotencyKey);
  const maxRetries = customRetries ?? retries;

  for (let attempt = 0; attempt <= maxRetries; attempt++) {
    await waitForRateLimit();

    try {
      const response = await axios.request({
        ...axiosConfig,
        baseURL: baseURL || TMS_BASE_URL,
        timeout: 15000,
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
        attempt === maxRetries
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
        `TMS retry ${attempt + 1}/${maxRetries} after ${delay}ms`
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
