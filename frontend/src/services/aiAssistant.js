import { HOSPITAL_CLIENT_ID } from "./hospitalClient";
import { answerHospitalQuestion } from "./hospitalKnowledgeService";

const API_BASE_URL = import.meta.env.VITE_API_BASE_URL || "http://localhost:3004";

export async function sendAssistantMessage(messages, { signal } = {}) {
  const response = await fetch(`${API_BASE_URL}/api/ai/chat`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ messages }),
    signal,
  });

  let result;
  try {
    result = await response.json();
  } catch {
    throw new Error("The HMS assistant returned an unreadable response. Please try again.");
  }

  if (!response.ok) {
    throw new Error(result?.message || "The HMS assistant is temporarily unavailable. Please try again.");
  }
  if (typeof result?.answer !== "string" || !["demo", "live"].includes(result?.mode)) {
    throw new Error("The HMS assistant returned an invalid response. Please try again.");
  }

  return result;
}

export async function getAssistantResponse(message, messages, { signal } = {}) {
  const hospitalAnswer = answerHospitalQuestion(message, messages, HOSPITAL_CLIENT_ID);
  if (hospitalAnswer) return hospitalAnswer;

  return sendAssistantMessage(messages, { signal });
}
