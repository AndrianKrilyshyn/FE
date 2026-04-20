// --- Content Schema (canonical shape for test questions) ---

export interface QuestionOption {
  id: string;
  text: string;
}

export interface SingleChoiceQuestion {
  id: string;
  type: 'single_choice';
  text: string;
  options: QuestionOption[];
  correctOptionId: string;
}

export interface MultiChoiceQuestion {
  id: string;
  type: 'multi_choice';
  text: string;
  options: QuestionOption[];
  correctOptionIds: string[];
}

export interface TextQuestion {
  id: string;
  type: 'text';
  text: string;
}

export type Question = SingleChoiceQuestion | MultiChoiceQuestion | TextQuestion;

export interface ContentSchema {
  questions: Question[];
}

// --- Test entities ---

export interface TestTemplate {
  id: string;
  title?: string;
  contentSchema: ContentSchema;
  createdAt?: string;  // ISO 8601
}

export interface Test {
  id: string;
  templateId: string;
  title: string;
  accessCode: string;
  status: 'ACTIVE' | 'CLOSED';
  startTime: string;        // ISO 8601
  durationMinutes: number;
  attemptsCount?: number;
  contentSchema?: ContentSchema; // populated on GET /api/tests/{id}
}
