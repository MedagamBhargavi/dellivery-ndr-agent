
function detectLanguage(message) {
  const text = message.toLowerCase();

  if (/[\u0B80-\u0BFF]/.test(text)) {
    return "Tamil";
  }

  if (/[\u0900-\u097F]/.test(text)) {
    return "Hindi";
  }

  const hinglishWords = [
    "hai", "hain", "nahi", "nahin", "chahiye",
    "kal", "bhejo", "bhejna", "baje", "shaam",
    "subah", "dopahar", "raat", "kar do",
    "theek hai", "haan"
  ];

  if (hinglishWords.some(word => text.includes(word))) {
    return "Hinglish";
  }

  return "English";
}


// Extract requested delivery date and time
function extractDeliverySlot(message) {
  const text = message.toLowerCase().trim();

  let match;
  let period = "";
  let hour;
  let minutes;
  let explicitMeridiem = "";

  // Hinglish: Kal shaam 6 baje
  match = text.match(
    /kal\s*(subah|savera|shaam|dopahar|raat)?\s*(\d{1,2})(?::(\d{2}))?\s*(?:baje)?/
  );

  if (match) {
    period = match[1] || "";
    hour = Number(match[2]);
    minutes = match[3] || "00";
  }

  // Hindi: कल शाम 6 बजे
  if (!match) {
    match = text.match(
      /कल\s*(सुबह|सवेरे|दोपहर|शाम|रात)?\s*(\d{1,2})(?::(\d{2}))?\s*(?:बजे)?/
    );

    if (match) {
      period = match[1] || "";
      hour = Number(match[2]);
      minutes = match[3] || "00";
    }
  }

  // English: Tomorrow at 6 PM
  if (!match) {
    match = text.match(
      /tomorrow(?:\s+(morning|afternoon|evening|night))?\s*(?:at)?\s*(\d{1,2})(?::(\d{2}))?\s*(am|pm)?/
    );

    if (match) {
      period = match[1] || "";
      hour = Number(match[2]);
      minutes = match[3] || "00";
      explicitMeridiem = match[4] || "";
    }
  }

  // Tamil: நாளை மாலை 6 மணிக்கு
  if (!match) {
    match = text.match(
      /நாளை\s*(காலை|மதியம்|மாலை|இரவு)?\s*(\d{1,2})(?::(\d{2}))?\s*மணிக்கு/
    );

    if (match) {
      period = match[1] || "";
      hour = Number(match[2]);
      minutes = match[3] || "00";
    }
  }

  if (!match) return null;

  const minuteValue = Number(minutes);

  if (minuteValue < 0 || minuteValue > 59) {
    return null;
  }

  let meridiem = explicitMeridiem.toUpperCase();

  if (!meridiem) {
    if (
      ["shaam", "raat", "evening", "night", "शाम", "रात", "மாலை", "இரவு"].includes(period)
    ) {
      meridiem = "PM";
    } else if (
      ["subah", "savera", "morning", "सुबह", "सवेरे", "காலை"].includes(period)
    ) {
      meridiem = "AM";
    } else if (
      ["dopahar", "afternoon", "दोपहर", "மதியம்"].includes(period)
    ) {
      meridiem = "PM";
    }
  }

  if (meridiem) {
    if (hour < 1 || hour > 12) return null;

    if (meridiem === "PM" && hour < 12) {
      hour += 12;
    }

    if (meridiem === "AM" && hour === 12) {
      hour = 0;
    }
  } else {
    if (hour < 0 || hour > 23) return null;
  }

  const hour24 = hour;
  const displayHour = hour24 % 12 || 12;
  const finalMeridiem = hour24 >= 12 ? "PM" : "AM";

  const time =
    `${displayHour}:${String(minuteValue).padStart(2, "0")} ${finalMeridiem}`;

  return {
    date: "Tomorrow",
    hour24,
    time,
    display: `Tomorrow at ${time}`
  };
}


// Detect customer intent
function detectIntent(message) {
  const text = message.toLowerCase().trim();

  // 1. STOP / unsubscribe
  if (
    [
      "stop", "unsubscribe", "opt out", "opt-out",
      "don't message me", "do not message me",
      "no more messages"
    ].includes(text) ||
    text.includes("stop messaging") ||
    text.includes("messages band karo") ||
    text.includes("message mat bhejo") ||
    text.includes("मैसेज बंद करो") ||
    text.includes("संदेश बंद करो") ||
    text.includes("செய்தி அனுப்பாதீர்கள்") ||
    text.includes("நிறுத்துங்கள்")
  ) {
    return "STOP";
  }

  // 2. Human assistance / human handoff
  const humanKeywords = [
    "human",
    "human agent",
    "real person",
    "customer support",
    "customer care",
    "customer service",
    "live agent",
    "representative",
    "talk to agent",
    "speak to agent",
    "talk to human",
    "speak to human",
    "talk with human",
    "speak with human",
    "connect me to an agent",
    "connect me with an agent",
    "connect me to a human",
    "connect me with a human",
    "need a human",
    "want a human",
    "human assistance",
    "human support",
    "person please",
    "talk to a person",
    "speak to a person",
    "talk to a real person",
    "speak to a real person",
    "i want to speak",
    "i need to speak",
    "मुझे इंसान से बात करनी है",
    "मुझे एजेंट से बात करनी है",
    "மனிதரிடம் பேச வேண்டும்",
    "ஆதரவு குழுவுடன் பேச வேண்டும்"
  ];

  if (
    humanKeywords.some(keyword => text.includes(keyword)) ||
    ["human", "agent", "support", "representative"].includes(text)
  ) {
    return "HUMAN_HANDOFF";
  }

  // 3. Abusive language
  const abusiveWords = [
    "idiot", "stupid", "fool", "moron",
    "shut up", "bloody", "bastard",
    "madarchod", "bhenchod", "chutiya",
    "गाली", "बेवकूफ", "मूर्ख", "முட்டாள்"
  ];

  if (abusiveWords.some(word => text.includes(word))) {
    return "ABUSIVE";
  }

  // 4. Refuse or cancel order
  if (
    text.includes("don't want") ||
    text.includes("do not want") ||
    text.includes("cancel") ||
    text.includes("not ordered") ||
    text.includes("did not order") ||
    text.includes("never ordered") ||
    text.includes("refuse") ||
    text.includes("nahi chahiye") ||
    text.includes("nahi lena") ||
    text.includes("order nahi kiya") ||
    text.includes("maine order nahi kiya") ||
    text.includes("cancel karo") ||
    text.includes("नहीं चाहिए") ||
    text.includes("ऑर्डर नहीं किया") ||
    text.includes("रद्द") ||
    text.includes("வேண்டாம்") ||
    text.includes("ஆர்டர் செய்யவில்லை")
  ) {
    return "REFUSE_ORDER";
  }

  // 5. Address update
  if (
    text.includes("wrong address") ||
    text.includes("address is wrong") ||
    text.includes("address wrong") ||
    text.includes("delivery address is wrong") ||
    text.includes("my address is incorrect") ||
    text.includes("address is incorrect") ||
    text.includes("change address") ||
    text.includes("change my address") ||
    text.includes("update address") ||
    text.includes("correct address") ||
    text.includes("address galat") ||
    text.includes("pata badlo") ||
    text.includes("address sahi") ||
    text.includes("முகவரி மாற்ற") ||
    text.includes("தவறான முகவரி") ||
    text.includes("முகவரி தவறு") ||
    text.includes("गलत पता") ||
    text.includes("पता बदल") ||
    text.includes("पता सही")
  ) {
    return "ADDRESS_UPDATE";
  }

  // 6. Rescheduling
  if (
    // English
    text.includes("tomorrow") ||
    text.includes("reschedule") ||
    text.includes("another day") ||
    text.includes("deliver later") ||
    text.includes("evening") ||
    text.includes("morning") ||

    // Hinglish
    text.includes("kal") ||
    text.includes("shaam") ||
    text.includes("subah") ||
    text.includes("savera") ||
    text.includes("dopahar") ||
    text.includes("raat") ||
    text.includes("baje") ||
    text.includes("delivery kar do") ||
    text.includes("delivery karna") ||
    text.includes("delivery kar dena") ||
    text.includes("deliver kar do") ||
    text.includes("bhej do") ||
    text.includes("bhej dena") ||
    text.includes("kal deliver") ||
    text.includes("kal bhejo") ||
    text.includes("kal bhejna") ||

    // Hindi
    text.includes("कल") ||
    text.includes("शाम") ||
    text.includes("सुबह") ||
    text.includes("सवेरे") ||
    text.includes("दोपहर") ||
    text.includes("रात") ||
    text.includes("बजे") ||
    text.includes("डिलीवरी") ||
    text.includes("डिलीवर") ||
    text.includes("कर दीजिए") ||
    text.includes("भेज दीजिए") ||
    text.includes("पहुँचा दीजिए") ||

    // Tamil
    text.includes("நாளை") ||
    text.includes("மீண்டும் டெலிவரி") ||
    text.includes("மாலை") ||
    text.includes("காலை") ||
    text.includes("மதியம்") ||
    text.includes("இரவு") ||
    text.includes("டெலிவரி செய்யுங்கள்") ||
    text.includes("டெலிவரி செய்யவும்")
  ) {
    return "RESCHEDULE";
  }

  // 7. Prepaid payment
  if (
    text.includes("prepaid") ||
    text.includes("pay online") ||
    text.includes("online payment") ||
    text.includes("online pay") ||
    text.includes("online paisa") ||
    text.includes("ऑनलाइन पेमेंट") ||
    text.includes("ऑनलाइन भुगतान") ||
    text.includes("முன்பணம்")
  ) {
    return "SWITCH_TO_PREPAID";
  }

  // 8. Confirmation
  if (
    [
      "yes", "okay", "ok", "available", "haan",
      "theek hai", "ஆம்", "சரி", "हाँ", "हां",
      "ठीक है"
    ].includes(text) ||
    text.includes("deliver today") ||
    text.includes("आज उपलब्ध") ||
    text.includes("இன்று கிடைக்கும்")
  ) {
    return "CONFIRM_DELIVERY";
  }

  return "UNKNOWN";
}


// Generate agent reply
function generateReply(intent, language) {
  const replies = {
    English: {
      STOP: "You have been unsubscribed from delivery messages.",
      HUMAN_HANDOFF: "We understand. Your conversation has been forwarded to our human support team. An operations representative will assist you.",
      ABUSIVE: "We understand your frustration. Our support team will review this conversation.",
      REFUSE_ORDER: "We have recorded your cancellation request for review.",
      ADDRESS_UPDATE: "Please share your complete corrected address and six-digit PIN code.",
      RESCHEDULE: "Please confirm your preferred delivery date and time.",
      SWITCH_TO_PREPAID: "Online payment may be available if supported. Would you like to proceed?",
      CONFIRM_DELIVERY: "Thank you! Your availability has been noted.",
      UNKNOWN: "Sorry, I didn't understand. Would you like to reschedule delivery, update your address, choose online payment, or refuse the order?"
    },

    Hindi: {
      STOP: "आपके लिए डिलीवरी संदेश बंद कर दिए गए हैं।",
      HUMAN_HANDOFF: "हम समझते हैं। आपकी बातचीत हमारी सहायता टीम को भेज दी गई है। हमारी टीम का सदस्य आपकी मदद करेगा।",
      ABUSIVE: "हम आपकी परेशानी समझते हैं। हमारी सहायता टीम इस बातचीत की समीक्षा करेगी।",
      REFUSE_ORDER: "आपका ऑर्डर रद्द करने का अनुरोध समीक्षा के लिए दर्ज कर लिया गया है।",
      ADDRESS_UPDATE: "कृपया अपना पूरा सही पता और छह अंकों का पिन कोड भेजें।",
      RESCHEDULE: "कृपया अपनी पसंद की डिलीवरी तारीख और समय बताएं।",
      SWITCH_TO_PREPAID: "यदि ऑनलाइन भुगतान उपलब्ध है, तो आप उसका विकल्प चुन सकते हैं।",
      CONFIRM_DELIVERY: "धन्यवाद! आपकी उपलब्धता दर्ज कर ली गई है।",
      UNKNOWN: "माफ़ कीजिए, मैं समझ नहीं पाया। क्या आप डिलीवरी का समय बदलना, पता अपडेट करना, ऑनलाइन भुगतान चुनना या ऑर्डर मना करना चाहते हैं?"
    },

    Hinglish: {
      STOP: "Aapke liye delivery messages band kar diye gaye hain.",
      HUMAN_HANDOFF: "Samajh gaye. Aapki conversation hamari human support team ko bhej di gayi hai. Operations team ka member aapki madad karega.",
      ABUSIVE: "Hum aapki pareshani samajhte hain. Hamari support team is conversation ko review karegi.",
      REFUSE_ORDER: "Aapka order cancel karne ka request review ke liye record kar liya gaya hai.",
      ADDRESS_UPDATE: "Please apna complete correct address aur six-digit PIN code bhejiye.",
      RESCHEDULE: "Please apna preferred delivery date aur time batayein.",
      SWITCH_TO_PREPAID: "Agar online payment available hai, toh aap uska option choose kar sakte hain.",
      CONFIRM_DELIVERY: "Thank you! Aapki availability record kar li gayi hai.",
      UNKNOWN: "Sorry, mujhe samajh nahi aaya. Kya aap delivery reschedule, address update, online payment ya order refuse karna chahte hain?"
    },

    Tamil: {
      STOP: "உங்களுக்கு டெலிவரி செய்திகள் அனுப்புவது நிறுத்தப்பட்டுள்ளது.",
      HUMAN_HANDOFF: "புரிந்துகொண்டோம். உங்கள் உரையாடல் எங்கள் மனித ஆதரவு குழுவிற்கு அனுப்பப்பட்டுள்ளது. எங்கள் குழு உறுப்பினர் உங்களுக்கு உதவுவார்.",
      ABUSIVE: "உங்கள் பிரச்சினையை நாங்கள் புரிந்துகொள்கிறோம். எங்கள் ஆதரவு குழு இதை ஆய்வு செய்யும்.",
      REFUSE_ORDER: "உங்கள் ஆர்டர் ரத்து கோரிக்கை மதிப்பாய்வுக்காக பதிவு செய்யப்பட்டுள்ளது.",
      ADDRESS_UPDATE: "உங்கள் முழு சரியான முகவரி மற்றும் ஆறு இலக்க PIN குறியீட்டை அனுப்பவும்.",
      RESCHEDULE: "உங்களுக்கு ஏற்ற டெலிவரி தேதி மற்றும் நேரத்தை தெரிவிக்கவும்.",
      SWITCH_TO_PREPAID: "ஆன்லைன் கட்டணம் கிடைத்தால் அதைத் தேர்வு செய்யலாம்.",
      CONFIRM_DELIVERY: "நன்றி! உங்கள் கிடைக்கும் நேரம் பதிவு செய்யப்பட்டது.",
      UNKNOWN: "மன்னிக்கவும், புரியவில்லை. டெலிவரி நேரத்தை மாற்றவா, முகவரியை புதுப்பிக்கவா அல்லது ஆர்டரை மறுக்கவா விரும்புகிறீர்கள்?"
    }
  };

  const selectedLanguage = replies[language] || replies.English;

  return selectedLanguage[intent] || selectedLanguage.UNKNOWN;
}


// Main function used by conversation routes
function processMessage(message) {
  const language = detectLanguage(message);
  const intent = detectIntent(message);
  const deliverySlot = extractDeliverySlot(message);
  const reply = generateReply(intent, language);

  return {
    intent,
    language,
    deliverySlot,
    reply
  };
}


module.exports = {
  detectLanguage,
  extractDeliverySlot,
  detectIntent,
  generateReply,
  processMessage
};
