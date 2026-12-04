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

export const gameEngineService: GameEngineAdapter = mockGameEngine;
export const validationService: ValidationAdapter = mockValidationAdapter;
export const mentorService: MentorAdapter = mockMentorAdapter;
export { mockGameEngine };
