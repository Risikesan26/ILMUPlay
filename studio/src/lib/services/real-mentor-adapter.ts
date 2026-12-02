import type { MentorAdapter, MentorRequest, MentorResponse } from "../types";
import { serviceConfig } from "./index";

// ---------------------------------------------------------------------------
// ILMU Mentor adapter — the real backend.
//
// Talks to the FastAPI service implementing the INTEGRATION_CONTRACTS.md
// mentor contract: POST {mentorBaseUrl}/api/mentor/sendMessage and
// /api/mentor/requestHint. Optional extensions the backend understands:
// ageGroup, language, hintLevel, conversationHistory.
// ---------------------------------------------------------------------------

const STUDENT_AGE_GROUP = "12-15";
const STUDENT_LANGUAGE = "en";

interface ContractResponse {
  message: string;
  hintLevel: number;
  isAnswerRevealed: boolean;
}

async function post<T>(path: string, body: MentorRequest | Omit<MentorRequest, "studentQuestion">): Promise<T> {
  const res = await fetch(`${serviceConfig.mentorBaseUrl}${path}`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(body),
  });
  if (!res.ok) {
    throw new Error(`ILMU Mentor API error ${res.status}`);
  }
  return (await res.json()) as T;
}

function withExtensions(request: MentorRequest | Omit<MentorRequest, "studentQuestion">) {
  return {
    ...request,
    ageGroup: STUDENT_AGE_GROUP,
    language: STUDENT_LANGUAGE,
  };
}

export const realMentorAdapter: MentorAdapter = {
  async sendMessage(request: MentorRequest): Promise<MentorResponse> {
    const data = await post<ContractResponse>("/api/mentor/sendMessage", withExtensions(request));
    return {
      message: data.message,
      hintLevel: data.hintLevel,
      isAnswerRevealed: data.isAnswerRevealed,
    };
  },

  async requestHint(request: Omit<MentorRequest, "studentQuestion">): Promise<MentorResponse> {
    const data = await post<ContractResponse>("/api/mentor/requestHint", withExtensions(request));
    return {
      message: data.message,
      hintLevel: data.hintLevel,
      isAnswerRevealed: data.isAnswerRevealed,
    };
  },
};
