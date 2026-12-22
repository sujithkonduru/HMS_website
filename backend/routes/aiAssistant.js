const express = require("express");

const router = express.Router();

const DATA_REQUEST_PATTERN =
  /\b(how many|count|number of|show me|list|what are|who is|give me|find me)\b.{0,100}\b(patients?|appointments?|payments?|balances?|invoices?|admissions?|beds?|doctors?|inventory|stock|records?|visits?|billing|reports?)\b/i;

const helpResponses = [
  {
    match: /\b(appointment|schedule|book|booking|queue)\b/i,
    answer:
      "To book an appointment, open the Appointments or OPD module, choose the patient and department, select an available doctor and time, then confirm the booking. Availability depends on your hospital's schedule.",
  },
  {
    match: /\b(register|add|new patient|patient registration)\b/i,
    answer:
      "Open Patient Management or Reception and choose Register Patient. Enter the required demographic and contact details, check for an existing record to avoid duplicates, then save. Your role may determine which fields and actions are available.",
  },
  {
    match: /\b(dashboard|overview|today'?s dashboard)\b/i,
    answer:
      "The Dashboard provides a high-level view of hospital activity. Use its module links to open patient, appointment, admission, inventory and reporting workflows. Any figures shown should be verified in the corresponding HMS module.",
  },
  {
    match: /\b(billing|invoice|payment|pending dues|finance)\b/i,
    answer:
      "Open Billing or Finance to review invoices and payment status. Use the reports area to generate a billing report for the permitted date range. I cannot see live balances or patient billing records.",
  },
  {
    match: /\b(inventory|stock|pharmacy|medicine|supplies)\b/i,
    answer:
      "Open Pharmacy or Inventory to review products, stock levels and stock movements. Use the module's receiving and adjustment workflows to keep quantities current; access may depend on your role.",
  },
  {
    match: /\b(admission|admit|ward|discharge|bed)\b/i,
    answer:
      "For an admission, open IPD or Admissions, select the patient, record the admission details and assign an available bed according to your hospital's process. Ward staff can update care and transfer details, and the discharge workflow records the completion. I cannot view live bed availability.",
  },
  {
    match: /\b(doctor|physician|clinician)\b/i,
    answer:
      "Open the Doctors or Staff directory to find clinician profiles, departments and schedules that your account is allowed to view.",
  },
  {
    match: /\b(report|analytics|export)\b/i,
    answer:
      "Open Reports or Analytics, choose the relevant module and date range, then review the results before exporting. Available reports depend on your role and the data configured for your hospital.",
  },
  {
    match: /\b(navigate|where|help|module|hms|feature|menu)\b/i,
    answer:
      "Use the HMS navigation to open the relevant module: Patient Management or Reception for registration, Appointments or OPD for scheduling, Doctors for clinician details, IPD for admissions, Pharmacy or Inventory for stock, and Billing or Reports for finance. Only the modules enabled for your role will be available.",
  },
];

function isLiveDataRequest(messages) {
  const latestQuestion = [...messages].reverse().find((message) => message.role === "user")?.content ?? "";
  return DATA_REQUEST_PATTERN.test(latestQuestion);
}

function getDemoAnswer(messages) {
  const latestQuestion = [...messages].reverse().find((message) => message.role === "user")?.content ?? "";
  if (DATA_REQUEST_PATTERN.test(latestQuestion)) {
    return "I don't have access to live HMS records in this assistant, so I can't provide patient, appointment, payment, inventory or other hospital figures. Please check the relevant HMS module; no hospital data was queried.";
  }

  const response = helpResponses.find(({ match }) => match.test(latestQuestion));
  if (response) return response.answer;

  if (/^(hi|hello|hey|good morning|good afternoon)\b/i.test(latestQuestion.trim())) {
    return "Hello! I can guide you through patient registration, appointments, admissions, inventory, billing and reports. I can't access live hospital records.";
  }

  return "I can help with HMS navigation and general workflows for patients, appointments, doctors, admissions, inventory, billing and reports. Tell me which module or task you need help with. Live hospital records are not available to this assistant.";
}

function getValidMessages(input) {
  if (!Array.isArray(input) || input.length === 0 || input.length > 24) return null;
  const messages = input.map((message) => {
    if (
      !message ||
      !["user", "assistant"].includes(message.role) ||
      typeof message.content !== "string" ||
      !message.content.trim() ||
      message.content.length > 2000
    ) {
      return null;
    }
    return { role: message.role, content: message.content.trim() };
  });

  if (messages.some((message) => !message) || messages[messages.length - 1].role !== "user") return null;
  return messages;
}

async function getLiveAnswer(messages) {
  if (typeof fetch !== "function") {
    throw new Error("This Node.js runtime does not provide fetch; use Node.js 18 or newer.");
  }

  const controller = new AbortController();
  const timeout = setTimeout(() => controller.abort(), 30000);
  try {
    const response = await fetch(
      process.env.AI_API_URL || "https://api.openai.com/v1/chat/completions",
      {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${process.env.AI_API_KEY.trim()}`,
        },
        body: JSON.stringify({
          model: process.env.AI_MODEL || "gpt-4o-mini",
          messages: [
            {
              role: "system",
              content:
                "You are the HMS help assistant. Explain general hospital management software workflows and navigation clearly. You have no connection to the hospital database and receive no verified patient, appointment, billing, inventory, or other live HMS records. Never invent or infer hospital facts, patient data, counts, availability, or financial information. For requests for live records, clearly say they are unavailable and direct the user to the appropriate HMS module. Do not claim access to user permissions or private records.",
            },
            ...messages,
          ],
          temperature: 0.3,
        }),
        signal: controller.signal,
      }
    );

    if (!response.ok) {
      console.error("HMS AI provider returned HTTP", response.status);
      throw new Error("The configured AI provider could not complete the request.");
    }

    const result = await response.json();
    const answer = result?.choices?.[0]?.message?.content;
    if (typeof answer !== "string" || !answer.trim()) {
      throw new Error("The configured AI provider returned an empty response.");
    }
    return answer.trim();
  } finally {
    clearTimeout(timeout);
  }
}

router.post("/chat", async (req, res) => {
  const messages = getValidMessages(req.body?.messages);
  if (!messages) {
    return res.status(400).json({ message: "Provide a valid conversation with a latest user message." });
  }

  if (isLiveDataRequest(messages)) {
    return res.status(200).json({
      mode: "demo",
      answer: "I don't have access to live HMS records in this assistant, so I can't provide patient, appointment, payment, inventory or other hospital figures. Please check the relevant HMS module; no hospital data was queried.",
    });
  }

  if (!process.env.AI_API_KEY?.trim()) {
    return res.status(200).json({ mode: "demo", answer: getDemoAnswer(messages) });
  }

  try {
    const answer = await getLiveAnswer(messages);
    return res.status(200).json({ mode: "live", answer });
  } catch (error) {
    console.error("HMS AI request failed:", error.message);
    return res.status(502).json({
      message: "The configured AI assistant is temporarily unavailable. Please retry or contact your administrator.",
    });
  }
});

module.exports = router;
