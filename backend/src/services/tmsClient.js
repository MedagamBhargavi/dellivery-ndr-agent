
const axios = require("axios");

const TMS_BASE_URL = process.env.TMS_BASE_URL;
const TMS_API_KEY = process.env.TMS_API_KEY;

// At most 30 requests per minute: one request every 2 seconds.
let lastRequestTime = 0;

const tms = axios.create({
  baseURL: TMS_BASE_URL,
  timeout: 15000
});

async function waitForRateLimit() {
  const now = Date.now();
  const waitTime = Math.max(0, 2000 - (now - lastRequestTime));

  if (waitTime > 0) {
    await new Promise((resolve) => setTimeout(resolve, waitTime));
  }

  lastRequestTime = Date.now();
}

async function request(config, retries = 3) {
  if (!TMS_BASE_URL) {
    throw new Error("TMS_BASE_URL is not configured");
  }

  for (let attempt = 0; attempt <= retries; attempt++) {
    await waitForRateLimit();

    try {
      const headers = { ...(config.headers || {}) };

      // Authentication header name must be confirmed from TMS docs.
      if (TMS_API_KEY && process.env.TMS_API_KEY_HEADER) {
        headers[process.env.TMS_API_KEY_HEADER] = TMS_API_KEY;
      }

      const response = await tms.request({
        ...config,
        headers
      });

      return response.data;
    } catch (error) {
      const status = error.response?.status;
      const retryable =
        !status || status === 429 || status >= 500;

      if (!retryable || attempt === retries) {
        throw error;
      }

      const retryAfter = Number(error.response?.headers?.["retry-after"]);
      const delay = retryAfter > 0
        ? retryAfter * 1000
        : 1000 * Math.pow(2, attempt);

      console.log(`TMS retry ${attempt + 1}/${retries} after ${delay}ms`);
      await new Promise((resolve) => setTimeout(resolve, delay));
    }
  }
}

module.exports = {
  request
};
TMS_API_KEY_HEADER=