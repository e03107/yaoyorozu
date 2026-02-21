export interface CharacterCard {
  name: string;
  tags: string[];
  persona: string;
  strengths: string[];
  taboo: string[];
  lore: string;
  imageUrl?: string;
}

export type Verdict = 'great_success' | 'success' | 'partial' | 'fail';

export interface JudgeScore {
  character_fit: number;   // 0–2
  challenge_fit: number;   // 0–2
  local_specificity: number; // 0–3
  total_score: number;
  verdict: Verdict;
  comment: string;
}

export interface JudgeResult {
  judges: {
    tradition: JudgeScore;
    festival: JudgeScore;
    guardian: JudgeScore;
  };
  majority_verdict: Verdict;
}

export interface RoundResult {
  roundNumber: number;
  eventId: string;
  eventTitle?: string;
  eventText: string;
  eventImageUrl?: string;
  userAnswer: string;
  judgeResult: JudgeResult;
}

export interface SessionState {
  sessionId: string | null;
  placeName: string;
  localInfo: string;
  character: CharacterCard | null;
  localTraits: string | null;
  roundResults: (RoundResult | null)[];
}
