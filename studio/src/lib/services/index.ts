import type {
  GameEngineAdapter,
  ValidationAdapter,
  MentorAdapter,
} from "../types";
import {
  mockGameEngine,
  mockValidationAdapter,
  mockMentorAdapter,
} from "./mock-adapters";
import { realMentorAdapter } from "./real-mentor-adapter";
// ---------------------------------------------------------------------------
// Service registry.
//
// All UI code depends on these interfaces only. Today every adapter is a
// clearly-labelled development mock; when the production endpoints from the
// game-engine and mentor teams arrive, implement RealGameEngineAdapter etc.
// and flip the factory below — nothing else in the app changes.
//
// Endpoint configuration lives here so no URL is hardcoded in components.
// ---------------------------------------------------------------------------

export const serviceConfig = {
  gameEngineBaseUrl: process.env.NEXT_PUBLIC_GAME_ENGINE_URL ?? null,
  validationBaseUrl: process.env.NEXT_PUBLIC_VALIDATION_URL ?? null,
  mentorBaseUrl: process.env.NEXT_PUBLIC_MENTOR_URL ?? null,
};

/** True when real endpoints are configured; false means mock mode. */
export const usingMockServices =
  !serviceConfig.gameEngineBaseUrl ||
  !serviceConfig.validationBaseUrl ||
  !serviceConfig.mentorBaseUrl;

/** True when the real ILMU Mentor backend is wired in. */
export const usingRealMentor = Boolean(serviceConfig.mentorBaseUrl);

export const gameEngineService: GameEngineAdapter = mockGameEngine;
export const validationService: ValidationAdapter = mockValidationAdapter;
// ILMU Mentor: real RAG backend when NEXT_PUBLIC_MENTOR_URL is configured,
// mock otherwise (engine and validator are still mock-only today).
export const mentorService: MentorAdapter = serviceConfig.mentorBaseUrl
  ? realMentorAdapter
  : mockMentorAdapter;
export { mockGameEngine, realMentorAdapter };
