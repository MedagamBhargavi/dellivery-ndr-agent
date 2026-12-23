
function detectLanguage(message) {
  const text = message.toLowerCase();

  if (/[\u0B80-\u0BFF]/.test(text)) return "Tamil";
  if (/[\u0900-\u097F]/.test(text)) return "Hindi";

  const hinglishWords = [
    "hai", "hain", "nahi", "nahin", "chahiye",
    "kal", "bhejo", "bhejna", "karna", "karo",
    "mera", "meri", "pata", "galat", "sahi",
    "haan", "theek", "kripya", "mat"
  ];

  if (hinglishWords.some(word =>
    new RegExp(`\\b${word}\\b`).test(text)
  )) {
    return "Hinglish";
  }

  return "English";
}

function detectIntent(message) {
  const text = message.toLowerCase().trim();

  // 1. STOP / unsubscribe request
  if (
    ["stop", "unsubscribe", "opt out", "opt-out",
     "don't message me", "do not message me",
     "no more messages"].includes(text) ||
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

  // 2. Abusive language (basic keyword detection)
  const abusiveWords = [
    "idiot", "stupid", "fool", "moron",
    "shut up", "bloody", "bastard",
    "madarchod", "bhenchod", "chutiya",
    "गाली", "बेवकूफ", "मूर्ख",
    "முட்டாள்"
  ];

  if (abusiveWords.some(word => text.includes(word))) {
    return "ABUSIVE";
  }

  // 3. Customer refuses or cancels the order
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

  // 4. Customer wants to update address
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

  // 5. Customer wants another delivery date
  if (
    text.includes("tomorrow") ||
    text.includes("reschedule") ||
    text.includes("another day") ||
    text.includes("deliver later") ||
    text.includes("evening") ||
    text.includes("kal deliver") ||
    text.includes("kal bhejo") ||
    text.includes("kal bhejna") ||
    text.includes("நாளை") ||
    text.includes("மீண்டும் டெலிவரி") ||
    text.includes("कल डिलीवर") ||
    text.includes("कल भेज") ||
    text.includes("कल देना")
  ) {
    return "RESCHEDULE";
  }

  // 6. Customer wants prepaid payment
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

  // 7. Customer confirms availability
  if (
    ["yes", "okay", "ok", "available", "haan",
     "theek hai", "ஆம்", "சரி", "हाँ", "ठीक है"].includes(text) ||
    text.includes("deliver today") ||
    text.includes("आज उपलब्ध") ||
    text.includes("இன்று கிடைக்கும்")
  ) {
    return "CONFIRM_DELIVERY";
  }

  return "UNKNOWN";
}

function generateReply(intent, language = "English") {
  const replies = {
    English: {
      STOP: "We have recorded your request to stop delivery-related messages. You will not receive further messages in this conversation.",
      ABUSIVE: "We understand you may be frustrated. We are here to help. Please communicate respectfully, or we can refer this conversation to our support team.",
      REFUSE_ORDER: "We understand your decision. We will record your refusal request for review.",
      ADDRESS_UPDATE: "Sure! Please share your complete corrected address, including street, area, city, state and 6-digit pincode.",
      RESCHEDULE: "Certainly! Please tell us your preferred delivery date and time slot.",
      CONFIRM_DELIVERY: "Thank you! We have noted your availability. Please confirm that you will be present to receive the order.",
      SWITCH_TO_PREPAID: "You can choose online payment if it is supported for your order. Would you like to proceed?",
      UNKNOWN: "Sorry, I didn't understand. Would you like to reschedule delivery, update your address, switch to online payment, or refuse the order?"
    },

    Hindi: {
      STOP: "आपका संदेश बंद करने का अनुरोध दर्ज कर लिया गया है। इस बातचीत में आपको आगे संदेश नहीं भेजे जाएंगे।",
      ABUSIVE: "हम समझते हैं कि आप परेशान हो सकते हैं। हम आपकी सहायता के लिए हैं। कृपया सम्मानपूर्वक बात करें। जरूरत पड़ने पर हम आपकी बातचीत सहायता टीम को भेज सकते हैं।",
      REFUSE_ORDER: "हम आपकी बात समझते हैं। आपके ऑर्डर को मना करने के अनुरोध को दर्ज किया जाएगा।",
      ADDRESS_UPDATE: "कृपया अपना पूरा सही पता, शहर, राज्य और 6 अंकों का पिनकोड भेजें।",
      RESCHEDULE: "ज़रूर! कृपया अपनी पसंद की डिलीवरी तारीख और समय बताएं।",
      CONFIRM_DELIVERY: "धन्यवाद! आपकी उपलब्धता दर्ज कर ली गई है। कृपया पुष्टि करें कि आप पार्सल लेने के लिए उपलब्ध रहेंगे।",
      SWITCH_TO_PREPAID: "यदि आपके ऑर्डर के लिए सुविधा उपलब्ध है, तो आप ऑनलाइन भुगतान चुन सकते हैं। क्या आप आगे बढ़ना चाहते हैं?",
      UNKNOWN: "माफ़ कीजिए, मैं समझ नहीं पाया। क्या आप डिलीवरी का समय बदलना, पता अपडेट करना, ऑनलाइन भुगतान चुनना या ऑर्डर मना करना चाहते हैं?"
    },

    Hinglish: {
      STOP: "Aapka messages band karne ka request record kar liya gaya hai. Is conversation mein aapko further messages nahi bheje jayenge.",
      ABUSIVE: "Hum samajhte hain ki aap pareshan ho sakte hain. Hum help karne ke liye hain. Please respectfully baat kijiye. Zaroorat padne par hum support team ko refer kar sakte hain.",
      REFUSE_ORDER: "Hum aapki baat samajhte hain. Aapka order refuse karne ka request record kar liya jayega.",
      ADDRESS_UPDATE: "Zaroor! Apna complete correct address, city, state aur 6-digit pincode share kijiye.",
      RESCHEDULE: "Bilkul! Aap apni preferred delivery date aur time slot bata dijiye.",
      CONFIRM_DELIVERY: "Thank you! Aapki availability note kar li gayi hai. Please confirm kijiye ki aap parcel receive karne ke liye available rahenge.",
      SWITCH_TO_PREPAID: "Agar aapke order ke liye available hai, toh aap online payment choose kar sakte hain. Kya aap proceed karna chahenge?",
      UNKNOWN: "Sorry, mujhe samajh nahi aaya. Kya aap delivery reschedule, address update, online payment ya order refuse karna chahte hain?"
    },

    Tamil: {
      STOP: "செய்திகளை நிறுத்துவதற்கான உங்கள் கோரிக்கை பதிவு செய்யப்பட்டது. இந்த உரையாடலில் இனி உங்களுக்கு செய்திகள் அனுப்பப்படாது.",
      ABUSIVE: "நீங்கள் வருத்தமாக இருப்பதை நாங்கள் புரிந்துகொள்கிறோம். உதவ நாங்கள் தயாராக இருக்கிறோம். தயவுசெய்து மரியாதையுடன் பேசுங்கள். தேவைப்பட்டால் ஆதரவு குழுவிற்கு அனுப்பலாம்.",
      REFUSE_ORDER: "உங்கள் முடிவை நாங்கள் புரிந்துகொள்கிறோம். உங்கள் ஆர்டர் மறுப்பு கோரிக்கை பதிவு செய்யப்படும்.",
      ADDRESS_UPDATE: "தயவுசெய்து உங்கள் முழுமையான சரியான முகவரி, நகரம், மாநிலம் மற்றும் 6 இலக்க அஞ்சல் குறியீட்டை அனுப்புங்கள்.",
      RESCHEDULE: "நிச்சயமாக! உங்களுக்கு விருப்பமான டெலிவரி தேதி மற்றும் நேரத்தைத் தெரிவிக்கவும்.",
      CONFIRM_DELIVERY: "நன்றி! உங்கள் இருப்பு பதிவு செய்யப்பட்டுள்ளது. பார்சலைப் பெற நீங்கள் இருப்பீர்கள் என்பதை உறுதிப்படுத்தவும்.",
      SWITCH_TO_PREPAID: "உங்கள் ஆர்டருக்கு வசதி இருந்தால் ஆன்லைனில் பணம் செலுத்தலாம். தொடர விரும்புகிறீர்களா?",
      UNKNOWN: "மன்னிக்கவும், எனக்குப் புரியவில்லை. டெலிவரி நேரத்தை மாற்றவா, முகவரியைப் புதுப்பிக்கவா, ஆன்லைனில் பணம் செலுத்தவா அல்லது ஆர்டரை மறுக்கவா விரும்புகிறீர்கள்?"
    }
  };

  const selectedReplies = replies[language] || replies.English;
  return selectedReplies[intent] || selectedReplies.UNKNOWN;
}

function processMessage(message) {
  const language = detectLanguage(message);
  const intent = detectIntent(message);

  return {
    intent,
    language,
    reply: generateReply(intent, language)
  };
}

module.exports = {
  detectLanguage,
  detectIntent,
  generateReply,
  processMessage
};
