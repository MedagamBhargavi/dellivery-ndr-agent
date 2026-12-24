const test = require("node:test");
const assert = require("node:assert/strict");

const {
  detectLanguage,
  extractDeliverySlot,
  detectIntent,
  generateReply,
  processMessage
} = require("../src/services/agentService");

test("Language detection", async (t) => {
  const cases = [
    ["Please deliver tomorrow", "English"],
    ["कल शाम 6 बजे", "Hindi"],
    ["நாளை மாலை 6 மணிக்கு", "Tamil"],
    ["Kal shaam 6 baje delivery kar do", "Hinglish"]
  ];

  for (const [message, expected] of cases) {
    await t.test(message, () => {
      assert.equal(detectLanguage(message), expected);
    });
  }
});

test("Delivery slot extraction", async (t) => {
  const cases = [
    ["Kal shaam 6 baje", "Tomorrow at 6:00 PM"],
    ["Kal subah 10 baje", "Tomorrow at 10:00 AM"],
    ["कल शाम 6 बजे", "Tomorrow at 6:00 PM"],
    ["कल सुबह 10 बजे", "Tomorrow at 10:00 AM"],
    ["நாளை மாலை 6 மணிக்கு", "Tomorrow at 6:00 PM"],
    ["நாளை காலை 10 மணிக்கு", "Tomorrow at 10:00 AM"],
    ["Tomorrow at 6 PM", "Tomorrow at 6:00 PM"],
    ["Tomorrow at 10 AM", "Tomorrow at 10:00 AM"]
  ];

  for (const [message, expected] of cases) {
    await t.test(message, () => {
      const result = extractDeliverySlot(message);
      assert.ok(result);
      assert.equal(result.display, expected);
    });
  }
});

test("Invalid or incomplete delivery slots", async (t) => {
  const cases = [
    "Hello",
    "Tomorrow",
    "Kal shaam",
    "Tomorrow at 13 PM",
    "Tomorrow at 6:75 PM"
  ];

  for (const message of cases) {
    await t.test(message, () => {
      assert.equal(extractDeliverySlot(message), null);
    });
  }
});

test("Intent detection", async (t) => {
  const cases = [
    ["Stop messaging me", "STOP"],
    ["I don't want this order", "REFUSE_ORDER"],
    ["My address is incorrect", "ADDRESS_UPDATE"],
    ["Kal shaam 6 baje delivery kar do", "RESCHEDULE"],
    ["Can I pay online?", "SWITCH_TO_PREPAID"],
    ["Haan", "CONFIRM_DELIVERY"],
    ["Hello", "UNKNOWN"]
  ];

  for (const [message, expected] of cases) {
    await t.test(message, () => {
      assert.equal(detectIntent(message), expected);
    });
  }
});

test("Reply generation", () => {
  for (const language of ["English", "Hindi", "Tamil", "Hinglish"]) {
    assert.ok(generateReply("RESCHEDULE", language).length > 0);
  }
});

test("Complete message processing", () => {
  const result = processMessage("Kal shaam 6 baje delivery kar do");

  assert.equal(result.language, "Hinglish");
  assert.equal(result.intent, "RESCHEDULE");
  assert.equal(result.deliverySlot.display, "Tomorrow at 6:00 PM");
  assert.ok(result.reply.length > 0);
});
