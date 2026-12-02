import {
  Quiz,
  QuizAttemptResult,
  QuizAttemptSubmission,
  QuizQuestionInput,
  QuizStartResponse,
} from '../types/lms';
import { apiRequest } from './httpClient';

export interface QuizPayload {
  subjectName: string;
  title: string;
  description: string;
  durationMinutes: number;
  totalMarks: number;
  published: boolean;
  allowRetake: boolean;
  questions: QuizQuestionInput[];
}

export const quizService = {
  listQuizzes(): Promise<Quiz[]> {
    return apiRequest<Quiz[]>('/quizzes');
  },

  createQuiz(payload: QuizPayload): Promise<Quiz> {
    return apiRequest<Quiz>('/quizzes', {
      method: 'POST',
      body: JSON.stringify(payload),
    });
  },

  updateQuiz(quizId: number, payload: QuizPayload): Promise<Quiz> {
    return apiRequest<Quiz>(`/quizzes/${quizId}`, {
      method: 'PUT',
      body: JSON.stringify(payload),
    });
  },

  togglePublish(quizId: number): Promise<Quiz> {
    return apiRequest<Quiz>(`/quizzes/${quizId}/toggle-publish`, {
      method: 'PATCH',
    });
  },

  toggleRetake(quizId: number): Promise<Quiz> {
    return apiRequest<Quiz>(`/quizzes/${quizId}/toggle-retake`, {
      method: 'PATCH',
    });
  },

  deleteQuiz(quizId: number): Promise<void> {
    return apiRequest<void>(`/quizzes/${quizId}`, { method: 'DELETE' });
  },

  startQuiz(quizId: number): Promise<QuizStartResponse> {
    return apiRequest<QuizStartResponse>(`/quizzes/${quizId}/start`, {
      method: 'POST',
    });
  },

  submitQuiz(
    quizId: number,
    submission: QuizAttemptSubmission
  ): Promise<QuizAttemptResult> {
    return apiRequest<QuizAttemptResult>(`/quizzes/${quizId}/submit`, {
      method: 'POST',
      body: JSON.stringify(submission),
    });
  },

  listAllResults(): Promise<QuizAttemptResult[]> {
    return apiRequest<QuizAttemptResult[]>('/quizzes/results');
  },

  listMyResults(): Promise<QuizAttemptResult[]> {
    return apiRequest<QuizAttemptResult[]>('/quizzes/my-results');
  },
};
