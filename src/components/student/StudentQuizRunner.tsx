import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  ArrowLeft,
  ArrowRight,
  Award,
  CheckCircle2,
  CheckSquare,
  Clock,
  Play,
  XCircle,
} from 'lucide-react';
import { quizService } from '../../services/quizService';
import {
  ApiError,
  Quiz,
  QuizAttemptResult,
  QuizStartResponse,
} from '../../types/lms';
import { formatDurationSeconds } from '../../utils/formatters';
import { ConfirmDialog } from '../common/ConfirmDialog';
import { FeedbackBanner } from '../common/FeedbackBanner';

interface StudentQuizRunnerProps {
  quizzes: Quiz[];
  myResults: QuizAttemptResult[];
  onQuizCompleted: () => Promise<void>;
}

const OPTION_LABELS = ['A', 'B', 'C', 'D'] as const;

export const StudentQuizRunner: React.FC<StudentQuizRunnerProps> = ({
  quizzes,
  myResults,
  onQuizCompleted,
}) => {
  const [activeSession, setActiveSession] = useState<QuizStartResponse | null>(
    null
  );
  const [currentIndex, setCurrentIndex] = useState(0);
  const [answers, setAnswers] = useState<Record<number, number>>({});
  const [secondsLeft, setSecondsLeft] = useState(0);
  const [totalDurationSeconds, setTotalDurationSeconds] = useState(0);
  const [confirmSubmitOpen, setConfirmSubmitOpen] = useState(false);

  const [latestResult, setLatestResult] = useState<QuizAttemptResult | null>(
    null
  );
  const [startingQuizId, setStartingQuizId] = useState<number | null>(null);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const answersRef = useRef(answers);
  answersRef.current = answers;
  const secondsLeftRef = useRef(secondsLeft);
  secondsLeftRef.current = secondsLeft;
  const activeSessionRef = useRef(activeSession);
  activeSessionRef.current = activeSession;
  const submittingRef = useRef(false);

  const bestScoreByQuiz = useMemo(() => {
    const map = new Map<number, QuizAttemptResult>();
    myResults.forEach((r) => {
      const prev = map.get(r.quizId);
      if (!prev || r.marksObtained > prev.marksObtained) {
        map.set(r.quizId, r);
      }
    });
    return map;
  }, [myResults]);

  const submitCurrentQuiz = useCallback(async () => {
    const session = activeSessionRef.current;
    if (!session || submittingRef.current) return;

    submittingRef.current = true;
    setSubmitting(true);
    setConfirmSubmitOpen(false);
    setError(null);

    const elapsed = Math.max(
      1,
      totalDurationSeconds - secondsLeftRef.current
    );

    try {
      const result = await quizService.submitQuiz(session.quiz.id, {
        answers: answersRef.current,
        timeSpentSeconds: elapsed,
      });
      setActiveSession(null);
      setLatestResult(result);
      await onQuizCompleted();
    } catch (err) {
      setError(
        err instanceof ApiError ? err.message : 'Failed to submit quiz.'
      );
    } finally {
      submittingRef.current = false;
      setSubmitting(false);
    }
  }, [onQuizCompleted, totalDurationSeconds]);

  // Countdown timer
  useEffect(() => {
    if (!activeSession) return;
    const timer = window.setInterval(() => {
      setSecondsLeft((prev) => {
        if (prev <= 1) {
          window.clearInterval(timer);
          void submitCurrentQuiz();
          return 0;
        }
        return prev - 1;
      });
    }, 1000);
    return () => window.clearInterval(timer);
  }, [activeSession, submitCurrentQuiz]);

  const handleStartQuiz = async (quizId: number) => {
    setError(null);
    setLatestResult(null);
    setStartingQuizId(quizId);
    try {
      const started = await quizService.startQuiz(quizId);
      if (!started.questions.length) {
        setError('This quiz currently has no questions.');
        return;
      }
      const totalSecs = started.quiz.durationMinutes * 60;
      const initialRemaining =
        typeof started.remainingSeconds === 'number' && started.remainingSeconds > 0
          ? Math.min(totalSecs, started.remainingSeconds)
          : totalSecs;
      setActiveSession(started);
      setCurrentIndex(0);
      setAnswers({});
      setTotalDurationSeconds(totalSecs);
      setSecondsLeft(initialRemaining);
    } catch (err) {
      setError(
        err instanceof ApiError ? err.message : 'Unable to start quiz.'
      );
    } finally {
      setStartingQuizId(null);
    }
  };

  // 1. Result Review View (immediately after submission)
  if (latestResult) {
    return (
      <div className="space-y-6">
        <div className="bg-white border border-slate-200 rounded-xl p-6 sm:p-8">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-6 border-b border-slate-200">
            <div>
              <p className="text-xs font-medium text-blue-700">
                Quiz Completed · {latestResult.subjectName}
              </p>
              <h2 className="mt-1 font-display text-2xl font-bold text-slate-900">
                {latestResult.quizTitle}
              </h2>
            </div>

            <button
              type="button"
              onClick={() => setLatestResult(null)}
              className="inline-flex items-center gap-2 px-4 py-2 text-sm font-medium text-slate-700 bg-white border border-slate-200 hover:bg-slate-50 rounded-lg cursor-pointer self-start"
            >
              <ArrowLeft className="w-4 h-4" />
              <span>Back to Quizzes</span>
            </button>
          </div>

          <div className="mt-6 grid grid-cols-2 sm:grid-cols-4 gap-4">
            <div className="p-4 bg-slate-50 border border-slate-200 rounded-xl">
              <p className="text-xs text-slate-500">Marks Obtained</p>
              <p className="mt-1 font-display text-2xl font-bold text-slate-900 font-mono tabular-nums">
                {latestResult.marksObtained} / {latestResult.totalMarks}
              </p>
            </div>
            <div className="p-4 bg-slate-50 border border-slate-200 rounded-xl">
              <p className="text-xs text-slate-500">Percentage</p>
              <p
                className={`mt-1 font-display text-2xl font-bold font-mono tabular-nums ${
                  latestResult.percentage >= 50
                    ? 'text-emerald-700'
                    : 'text-red-700'
                }`}
              >
                {latestResult.percentage}%
              </p>
            </div>
            <div className="p-4 bg-slate-50 border border-slate-200 rounded-xl">
              <p className="text-xs text-slate-500">Correct Answers</p>
              <p className="mt-1 font-display text-2xl font-bold text-slate-900 font-mono tabular-nums">
                {latestResult.correctCount} / {latestResult.totalQuestions}
              </p>
            </div>
            <div className="p-4 bg-slate-50 border border-slate-200 rounded-xl">
              <p className="text-xs text-slate-500">Time Taken</p>
              <p className="mt-1 font-display text-2xl font-bold text-slate-900 font-mono tabular-nums">
                {formatDurationSeconds(latestResult.timeSpentSeconds)}
              </p>
            </div>
          </div>
        </div>

        {/* Question-by-Question Review */}
        {latestResult.reviews && latestResult.reviews.length > 0 && (
          <div className="bg-white border border-slate-200 rounded-xl p-6 space-y-5">
            <h3 className="font-display text-lg font-semibold text-slate-900">
              Answer Key &amp; Review
            </h3>
            <div className="space-y-4">
              {latestResult.reviews.map((rev, idx) => {
                const options = [rev.optionA, rev.optionB, rev.optionC, rev.optionD];
                return (
                  <div
                    key={rev.id}
                    className="p-4 border border-slate-200 rounded-xl space-y-3"
                  >
                    <div className="flex items-start justify-between gap-4">
                      <p className="text-sm font-semibold text-slate-900">
                        {idx + 1}. {rev.questionText}
                      </p>
                      <span
                        className={`inline-flex items-center gap-1 text-xs font-semibold shrink-0 ${
                          rev.isCorrect ? 'text-emerald-700' : 'text-red-700'
                        }`}
                      >
                        {rev.isCorrect ? (
                          <>
                            <CheckCircle2 className="w-4 h-4" />
                            <span>
                              +{rev.marksEarned} / {rev.marks}
                            </span>
                          </>
                        ) : (
                          <>
                            <XCircle className="w-4 h-4" />
                            <span>
                              0 / {rev.marks}
                            </span>
                          </>
                        )}
                      </span>
                    </div>

                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 text-xs">
                      {options.map((optText, optIdx) => {
                        const isCorrectOpt = optIdx === rev.correctOptionIndex;
                        const isSelectedOpt = optIdx === rev.selectedOptionIndex;
                        let style = 'bg-slate-50 border-slate-200 text-slate-700';
                        if (isCorrectOpt) {
                          style =
                            'bg-emerald-50 border-emerald-300 text-emerald-900 font-medium';
                        } else if (isSelectedOpt && !isCorrectOpt) {
                          style =
                            'bg-red-50 border-red-300 text-red-900 font-medium';
                        }

                        return (
                          <div
                            key={optIdx}
                            className={`px-3 py-2 rounded-lg border ${style}`}
                          >
                            <span className="font-mono mr-1.5">
                              {OPTION_LABELS[optIdx]}.
                            </span>
                            {optText}
                            {isCorrectOpt && ' (Correct)'}
                            {isSelectedOpt && !isCorrectOpt && ' (Your Answer)'}
                          </div>
                        );
                      })}
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        )}
      </div>
    );
  }

  // 2. Active Timed Quiz Arena
  if (activeSession) {
    const question = activeSession.questions[currentIndex];
    const options = [
      question.optionA,
      question.optionB,
      question.optionC,
      question.optionD,
    ];
    const answeredCount = Object.keys(answers).length;
    const totalCount = activeSession.questions.length;
    const isLowTime = secondsLeft <= 60;

    return (
      <div className="space-y-6">
        {error && (
          <FeedbackBanner
            type="error"
            message={error}
            onDismiss={() => setError(null)}
          />
        )}

        {/* Quiz Header with Countdown Timer */}
        <div className="bg-white border border-slate-200 rounded-xl p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div>
            <p className="text-xs font-medium text-blue-700">
              {activeSession.quiz.subjectName}
            </p>
            <h2 className="font-display text-lg font-bold text-slate-900">
              {activeSession.quiz.title}
            </h2>
          </div>

          <div className="flex items-center gap-4">
            <div
              className={`inline-flex items-center gap-2 px-4 py-2 rounded-lg border font-mono text-base font-semibold tabular-nums ${
                isLowTime
                  ? 'bg-red-50 border-red-200 text-red-700'
                  : 'bg-blue-50 border-blue-200 text-blue-800'
              }`}
              aria-live="polite"
            >
              <Clock className="w-4 h-4" />
              <span>{formatDurationSeconds(secondsLeft)}</span>
            </div>

            <button
              type="button"
              onClick={() => setConfirmSubmitOpen(true)}
              disabled={submitting}
              className="px-4 py-2 text-sm font-semibold text-white bg-blue-700 hover:bg-blue-800 rounded-lg cursor-pointer disabled:opacity-60 whitespace-nowrap"
            >
              {submitting ? 'Submitting...' : 'Submit Quiz'}
            </button>
          </div>
        </div>

        {/* Question Workspace */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
          {/* Active Question Card */}
          <div className="lg:col-span-8 bg-white border border-slate-200 rounded-xl p-6 flex flex-col justify-between space-y-6">
            <div>
              <div className="flex items-center justify-between text-xs text-slate-500 pb-4 border-b border-slate-100">
                <span className="font-medium text-slate-700 tabular-nums">
                  Question {currentIndex + 1} of {totalCount}
                </span>
                <span className="font-mono tabular-nums">
                  {question.marks} {question.marks === 1 ? 'mark' : 'marks'}
                </span>
              </div>

              <h3 className="mt-5 font-display text-lg font-semibold text-slate-900 leading-snug">
                {question.questionText}
              </h3>

              <div className="mt-5 space-y-3">
                {options.map((optText, optIdx) => {
                  const isSelected = answers[question.id] === optIdx;
                  return (
                    <button
                      key={optIdx}
                      type="button"
                      onClick={() =>
                        setAnswers((prev) => ({
                          ...prev,
                          [question.id]: optIdx,
                        }))
                      }
                      className={`w-full text-left px-4 py-3.5 rounded-xl border transition-colors flex items-center gap-3 cursor-pointer ${
                        isSelected
                          ? 'bg-blue-50 border-blue-600 text-blue-900 ring-1 ring-blue-600'
                          : 'bg-white border-slate-200 text-slate-800 hover:bg-slate-50'
                      }`}
                    >
                      <span
                        className={`w-7 h-7 rounded-md flex items-center justify-center font-mono text-xs font-semibold shrink-0 ${
                          isSelected
                            ? 'bg-blue-700 text-white'
                            : 'bg-slate-100 text-slate-600'
                        }`}
                      >
                        {OPTION_LABELS[optIdx]}
                      </span>
                      <span className="text-sm leading-snug">{optText}</span>
                    </button>
                  );
                })}
              </div>
            </div>

            <div className="pt-4 border-t border-slate-100 flex items-center justify-between">
              <button
                type="button"
                disabled={currentIndex === 0}
                onClick={() => setCurrentIndex((i) => Math.max(0, i - 1))}
                className="inline-flex items-center gap-1.5 px-4 py-2 text-sm font-medium text-slate-700 bg-white border border-slate-200 hover:bg-slate-50 rounded-lg cursor-pointer disabled:opacity-40"
              >
                <ArrowLeft className="w-4 h-4" />
                <span>Previous</span>
              </button>

              {currentIndex < totalCount - 1 ? (
                <button
                  type="button"
                  onClick={() =>
                    setCurrentIndex((i) => Math.min(totalCount - 1, i + 1))
                  }
                  className="inline-flex items-center gap-1.5 px-4 py-2 text-sm font-semibold text-white bg-blue-700 hover:bg-blue-800 rounded-lg cursor-pointer"
                >
                  <span>Next Question</span>
                  <ArrowRight className="w-4 h-4" />
                </button>
              ) : (
                <button
                  type="button"
                  onClick={() => setConfirmSubmitOpen(true)}
                  className="px-4 py-2 text-sm font-semibold text-white bg-emerald-700 hover:bg-emerald-800 rounded-lg cursor-pointer"
                >
                  Finish &amp; Submit
                </button>
              )}
            </div>
          </div>

          {/* Question Navigator */}
          <div className="lg:col-span-4 bg-white border border-slate-200 rounded-xl p-5 self-start space-y-4">
            <div className="flex items-center justify-between text-sm">
              <h4 className="font-display font-semibold text-slate-900">
                Question Palette
              </h4>
              <span className="text-xs font-mono text-slate-500 tabular-nums">
                {answeredCount}/{totalCount} answered
              </span>
            </div>

            <div className="grid grid-cols-5 gap-2">
              {activeSession.questions.map((q, idx) => {
                const isAnswered = answers[q.id] !== undefined;
                const isCurrent = idx === currentIndex;
                return (
                  <button
                    key={q.id}
                    type="button"
                    onClick={() => setCurrentIndex(idx)}
                    className={`h-10 rounded-lg font-mono text-xs font-semibold transition-colors cursor-pointer ${
                      isCurrent
                        ? 'bg-blue-700 text-white ring-2 ring-blue-300'
                        : isAnswered
                        ? 'bg-blue-50 text-blue-800 border border-blue-200'
                        : 'bg-slate-50 text-slate-600 border border-slate-200 hover:bg-slate-100'
                    }`}
                  >
                    {idx + 1}
                  </button>
                );
              })}
            </div>

            <p className="text-xs text-slate-500 leading-relaxed pt-2 border-t border-slate-100">
              Your answers are automatically graded as soon as you submit or when
              the countdown timer expires.
            </p>
          </div>
        </div>

        <ConfirmDialog
          isOpen={confirmSubmitOpen}
          onClose={() => setConfirmSubmitOpen(false)}
          onConfirm={() => void submitCurrentQuiz()}
          title="Submit Quiz Answers"
          description={`You have answered ${answeredCount} out of ${totalCount} questions. Once submitted, your score will be calculated immediately.`}
          confirmLabel="Submit Quiz"
          isDanger={false}
          isBusy={submitting}
        />
      </div>
    );
  }

  // 3. Available Quizzes List
  return (
    <div className="space-y-6">
      {error && (
        <FeedbackBanner
          type="error"
          message={error}
          onDismiss={() => setError(null)}
        />
      )}

      {quizzes.length === 0 ? (
        <div className="bg-white border border-slate-200 rounded-xl p-12 text-center">
          <CheckSquare className="w-10 h-10 text-slate-300 mx-auto mb-3" />
          <h3 className="font-display text-base font-semibold text-slate-900">
            No quizzes published yet
          </h3>
          <p className="mt-1 text-sm text-slate-500">
            Published MCQ quizzes from your faculty will appear here when ready.
          </p>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
          {quizzes.map((quiz) => {
            const bestAttempt = bestScoreByQuiz.get(quiz.id);
            const isLockedCompleted = Boolean(bestAttempt && !quiz.allowRetake);

            return (
              <div
                key={quiz.id}
                className="bg-white border border-slate-200 rounded-xl p-6 flex flex-col justify-between gap-5"
              >
                <div>
                  <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-xs text-slate-500">
                    <span className="font-semibold text-blue-700">
                      {quiz.subjectName}
                    </span>
                    <span aria-hidden="true">·</span>
                    <span className="font-mono tabular-nums">
                      {quiz.questionCount} Questions
                    </span>
                    <span aria-hidden="true">·</span>
                    <span className="font-mono tabular-nums">
                      {quiz.durationMinutes} min
                    </span>
                    <span aria-hidden="true">·</span>
                    <span className="font-mono tabular-nums">
                      {quiz.totalMarks} Marks
                    </span>
                  </div>

                  <h3 className="mt-2 font-display text-lg font-semibold text-slate-900">
                    {quiz.title}
                  </h3>
                  <p className="mt-1.5 text-sm text-slate-600 leading-relaxed">
                    {quiz.description}
                  </p>
                </div>

                <div className="pt-4 border-t border-slate-100 flex items-center justify-between gap-3">
                  {bestAttempt ? (
                    <span className="inline-flex items-center gap-1.5 text-xs font-medium text-emerald-700 font-mono tabular-nums">
                      <Award className="w-4 h-4" />
                      {quiz.allowRetake ? 'Best: ' : 'Score: '}
                      {bestAttempt.marksObtained}/{bestAttempt.totalMarks} (
                      {bestAttempt.percentage}%)
                    </span>
                  ) : (
                    <span className="text-xs text-slate-500">Not attempted yet</span>
                  )}

                  {isLockedCompleted ? (
                    <span className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-semibold text-emerald-700 bg-emerald-50 border border-emerald-200 rounded-lg whitespace-nowrap">
                      <CheckCircle2 className="w-3.5 h-3.5" />
                      <span>Completed</span>
                    </span>
                  ) : (
                    <button
                      type="button"
                      disabled={startingQuizId === quiz.id}
                      onClick={() => handleStartQuiz(quiz.id)}
                      className="inline-flex items-center gap-1.5 px-4 py-2 text-xs font-semibold text-white bg-blue-700 hover:bg-blue-800 rounded-lg transition-colors cursor-pointer disabled:opacity-60 whitespace-nowrap"
                    >
                      <Play className="w-3.5 h-3.5" />
                      <span>
                        {startingQuizId === quiz.id
                          ? 'Loading...'
                          : bestAttempt
                          ? 'Retake Quiz'
                          : 'Start Quiz'}
                      </span>
                    </button>
                  )}
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
};
