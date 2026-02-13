export type QuizOption = {
  id: string;
  text: string;
};

export type QuizQuestion = {
  id: string;
  prompt: string;
  options: QuizOption[];
  correctOptionId: string;
  explanation?: string;
  order?: number;
  isActive?: boolean;

  // optional per-question feedback overrides
  feedbackCorrect?: string;
  feedbackWrong?: string;
  feedbackSkip?: string;
};

export type QuestionsFile = {
  version: string;
  questions: QuizQuestion[];
};

export type AnswerEvent = {
  questionId: string;
  selectedOptionId: string | null;
  skipped: boolean;
  isCorrect: boolean;
  answeredAtIso: string;
};

export type AttemptSummary = {
  correct: number;
  incorrect: number;
  skipped: number;
  total: number;
  scorePct: number; // 0..100
};

export type AttemptRecord = {
  quizVersion: string;
  playerName: string;
  sessionId: string;
  createdAtClientIso: string;
  summary: AttemptSummary;
  answers: AnswerEvent[];
};
