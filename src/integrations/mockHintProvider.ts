/**
 * MOCK AI TUTOR HINT PROVIDER — TEMPORARY
 * ========================================
 * This is a placeholder with predefined educational hints for standalone
 * testing only. It is NOT an AI system and does not call any API.
 * Kirthiggan's RAG-powered tutor will implement HintProvider and replace
 * the mock wiring in the app bootstrap.
 */

import { MISSIONS } from '../missions/missions';
import type { MissionContext } from './gameEngine';

export type HintLevel = 1 | 2 | 3;

export type HintRequest = {
  missionContext: MissionContext;
  level: HintLevel;
};

export type HintResponse = {
  level: HintLevel;
  text: string;
  /** Marks responses from the temporary mock provider. */
  source: 'mock' | 'ai';
};

export interface HintProvider {
  getHint(request: HintRequest): Promise<HintResponse>;
}

/** Mock provider: predefined per-mission, per-level hints. */
export class MockHintProvider implements HintProvider {
  async getHint(request: HintRequest): Promise<HintResponse> {
    const mission = MISSIONS.find(
      (m) => m.missionId === request.missionContext.currentMission,
    );
    if (!mission) {
      return {
        level: request.level,
        text: 'I could not find this mission. Try restarting the game.',
        source: 'mock',
      };
    }
    const hint = mission.hints.find((h) => h.level === request.level);
    return {
      level: request.level,
      text: hint?.text ?? mission.hints[0]!.text,
      source: 'mock',
    };
  }
}
