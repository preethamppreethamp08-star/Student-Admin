import React, { useMemo, useState } from 'react';
import { Award, CheckCircle2, Clock, Eye, FileText, XCircle } from 'lucide-react';
import {
  Assignment,
  AssignmentSubmission,
  Quiz,
  QuizAttemptResult,
} from '../../types/lms';
import { formatDateTime, formatDurationSeconds } from '../../utils/formatters';
import { Modal } from '../common/Modal';

interface StudentQuizHistoryProps {
  results: QuizAttemptResult[];
  assignments: Assignment[];
  mySubmissions: AssignmentSubmission[];
  quizzes: Quiz[];
}

const OPTION_LABELS = ['A', 'B', 'C', 'D'] as const;

export const StudentQuizHistory: React.FC<StudentQuizHistoryProps> = ({
  results,
  assignments,
  mySubmissions,
  quizzes,
}) => {
  const [reviewTarget, setReviewTarget] = useState<QuizAttemptResult | null>(
    null
  );

  const submittedMap = useMemo(() => {
    const map = new Map<number, AssignmentSubmission>();
    mySubmissions.forEach((s) => map.set(s.assignmentId, s));
    return map;
  }, [mySubmissions]);

  const pendingAssignments = useMemo(
    () => assignments.filter((a) => !submittedMap.has(a.id)),
    [assignments, submittedMap]
  );

  const completedQuizIds = useMemo(
    () => new Set(results.map((r) => r.quizId)),
    [results]
  );

  const availableQuizzes = useMemo(
    () => quizzes.filter((q) => !completedQuizIds.has(q.id) || q.allowRetake),
    [quizzes, completedQuizIds]
  );

  const completedQuizzes = useMemo(
    () => quizzes.filter((q) => completedQuizIds.has(q.id)),
    [quizzes, completedQuizIds]
  );

  return (
    <div className="space-y-8">
      {/* Performance Summary Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5">
        <div className="p-5 bg-white border border-slate-200 rounded-xl">
          <p className="text-xs text-slate-500">Submitted Assignments</p>
          <p className="mt-1.5 font-display text-2xl font-bold text-slate-900 tabular-nums">
            {mySubmissions.length} / {assignments.length}
          </p>
        </div>
        <div className="p-5 bg-white border border-slate-200 rounded-xl">
          <p className="text-xs text-slate-500">Pending Assignments</p>
          <p className="mt-1.5 font-display text-2xl font-bold text-amber-700 tabular-nums">
            {pendingAssignments.length}
          </p>
        </div>
        <div className="p-5 bg-white border border-slate-200 rounded-xl">
          <p className="text-xs text-slate-500">Completed Quizzes</p>
          <p className="mt-1.5 font-display text-2xl font-bold text-emerald-700 tabular-nums">
            {completedQuizzes.length}
          </p>
        </div>
        <div className="p-5 bg-white border border-slate-200 rounded-xl">
          <p className="text-xs text-slate-500">Available Quizzes</p>
          <p className="mt-1.5 font-display text-2xl font-bold text-blue-700 tabular-nums">
            {availableQuizzes.length}
          </p>
        </div>
      </div>

      {/* Previous Quiz Scores */}
      <div className="bg-white border border-slate-200 rounded-xl overflow-hidden">
        <div className="px-6 py-4 border-b border-slate-200">
          <h3 className="font-display text-base font-semibold text-slate-900">
            Previous Quiz Scores
          </h3>
        </div>
        {results.length === 0 ? (
          <div className="p-10 text-center">
            <Award className="w-9 h-9 text-slate-300 mx-auto mb-2.5" />
            <p className="text-sm font-medium text-slate-900">
              No previous quiz scores yet
            </p>
            <p className="mt-1 text-xs text-slate-500">
              Complete an MCQ quiz to view your calculated score, percentage, and
              answer review history.
            </p>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead className="bg-slate-50 text-slate-600 text-xs border-b border-slate-200">
                <tr>
                  <th className="py-3 px-5 font-medium">Quiz</th>
                  <th className="py-3 px-5 font-medium">Subject</th>
                  <th className="py-3 px-5 font-medium">Correct</th>
                  <th className="py-3 px-5 font-medium">Duration</th>
                  <th className="py-3 px-5 font-medium">Score</th>
                  <th className="py-3 px-5 font-medium">Attempted</th>
                  <th className="py-3 px-5 font-medium text-right">Review</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {results.map((res) => (
                  <tr key={res.id} className="hover:bg-slate-50/70">
                    <td className="py-3.5 px-5 font-semibold text-slate-900">
                      {res.quizTitle}
                    </td>
                    <td className="py-3.5 px-5 text-slate-700 whitespace-nowrap">
                      {res.subjectName}
                    </td>
                    <td className="py-3.5 px-5 font-mono tabular-nums text-slate-700">
                      {res.correctCount} / {res.totalQuestions}
                    </td>
                    <td className="py-3.5 px-5 font-mono tabular-nums text-slate-600">
                      {formatDurationSeconds(res.timeSpentSeconds)}
                    </td>
                    <td className="py-3.5 px-5 font-mono tabular-nums whitespace-nowrap">
                      <span className="font-semibold text-slate-900">
                        {res.marksObtained}/{res.totalMarks}
                      </span>
                      <span
                        className={`ml-2 text-xs font-medium ${
                          res.percentage >= 50
                            ? 'text-emerald-700'
                            : 'text-red-700'
                        }`}
                      >
                        {res.percentage}%
                      </span>
                    </td>
                    <td className="py-3.5 px-5 text-xs text-slate-500 tabular-nums whitespace-nowrap">
                      {formatDateTime(res.submittedAt)}
                    </td>
                    <td className="py-3.5 px-5 text-right whitespace-nowrap">
                      {res.reviews && res.reviews.length > 0 ? (
                        <button
                          type="button"
                          onClick={() => setReviewTarget(res)}
                          className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium text-blue-700 bg-blue-50 hover:bg-blue-100 rounded-md cursor-pointer"
                        >
                          <Eye className="w-3.5 h-3.5" />
                          <span>Answers</span>
                        </button>
                      ) : (
                        <span className="text-xs text-slate-400">Recorded</span>
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {/* Assignment History (Pending + Submitted) */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <div className="bg-white border border-slate-200 rounded-xl overflow-hidden">
          <div className="px-6 py-4 border-b border-slate-200">
            <h3 className="font-display text-base font-semibold text-slate-900">
              Pending Assignments ({pendingAssignments.length})
            </h3>
          </div>
          {pendingAssignments.length === 0 ? (
            <div className="p-8 text-center text-sm text-slate-500">
              No pending assignments remaining.
            </div>
          ) : (
            <div className="divide-y divide-slate-100">
              {pendingAssignments.map((asg) => (
                <div
                  key={asg.id}
                  className="px-6 py-3.5 flex items-center justify-between gap-4"
                >
                  <div className="min-w-0">
                    <p className="text-sm font-medium text-slate-900 truncate">
                      {asg.title}
                    </p>
                    <p className="text-xs text-slate-500">{asg.subjectName}</p>
                  </div>
                  <span className="inline-flex items-center gap-1 text-xs font-mono text-amber-700 whitespace-nowrap">
                    <Clock className="w-3.5 h-3.5" />
                    {formatDateTime(asg.deadline)}
                  </span>
                </div>
              ))}
            </div>
          )}
        </div>

        <div className="bg-white border border-slate-200 rounded-xl overflow-hidden">
          <div className="px-6 py-4 border-b border-slate-200">
            <h3 className="font-display text-base font-semibold text-slate-900">
              Submitted Assignment History ({mySubmissions.length})
            </h3>
          </div>
          {mySubmissions.length === 0 ? (
            <div className="p-8 text-center text-sm text-slate-500">
              <FileText className="w-8 h-8 text-slate-300 mx-auto mb-2" />
              No submitted assignments yet.
            </div>
          ) : (
            <div className="divide-y divide-slate-100">
              {mySubmissions.map((sub) => (
                <div
                  key={sub.id}
                  className="px-6 py-3.5 flex items-center justify-between gap-4"
                >
                  <div className="min-w-0">
                    <p className="text-sm font-medium text-slate-900 truncate">
                      {sub.assignmentTitle}
                    </p>
                    <p className="text-xs text-slate-500">
                      {sub.subjectName} · {formatDateTime(sub.submittedAt)}
                    </p>
                  </div>
                  <div className="text-right shrink-0">
                    <span
                      className={`text-xs font-semibold ${
                        sub.status === 'GRADED'
                          ? 'text-emerald-700'
                          : sub.status === 'LATE'
                          ? 'text-amber-700'
                          : 'text-blue-700'
                      }`}
                    >
                      {sub.status === 'GRADED'
                        ? `${sub.marksAwarded ?? 0} marks`
                        : sub.status === 'LATE'
                        ? 'Submitted Late'
                        : 'On Time'}
                    </span>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>

      {/* Review Modal */}
      <Modal
        isOpen={Boolean(reviewTarget)}
        onClose={() => setReviewTarget(null)}
        title={reviewTarget?.quizTitle || 'Quiz Review'}
        subtitle={
          reviewTarget
            ? `Score: ${reviewTarget.marksObtained}/${reviewTarget.totalMarks} (${reviewTarget.percentage}%)`
            : undefined
        }
        maxWidthClass="max-w-2xl"
      >
        <div className="space-y-4">
          {reviewTarget?.reviews?.map((rev, idx) => {
            const options = [rev.optionA, rev.optionB, rev.optionC, rev.optionD];
            return (
              <div
                key={rev.id}
                className="p-4 border border-slate-200 rounded-xl space-y-2.5"
              >
                <div className="flex items-start justify-between gap-2">
                  <p className="text-sm font-semibold text-slate-900">
                    {idx + 1}. {rev.questionText}
                  </p>
                  <span
                    className={`inline-flex items-center gap-1 text-xs font-semibold shrink-0 ${
                      rev.isCorrect ? 'text-emerald-700' : 'text-red-700'
                    }`}
                  >
                    {rev.isCorrect ? (
                      <CheckCircle2 className="w-4 h-4" />
                    ) : (
                      <XCircle className="w-4 h-4" />
                    )}
                    {rev.marksEarned}/{rev.marks}
                  </span>
                </div>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 text-xs">
                  {options.map((opt, optIdx) => {
                    const isCorrect = optIdx === rev.correctOptionIndex;
                    const isSelected = optIdx === rev.selectedOptionIndex;
                    return (
                      <div
                        key={optIdx}
                        className={`px-3 py-2 rounded-lg border ${
                          isCorrect
                            ? 'bg-emerald-50 border-emerald-300 text-emerald-900 font-medium'
                            : isSelected
                            ? 'bg-red-50 border-red-300 text-red-900 font-medium'
                            : 'bg-slate-50 border-slate-200 text-slate-700'
                        }`}
                      >
                        <span className="font-mono mr-1.5">
                          {OPTION_LABELS[optIdx]}.
                        </span>
                        {opt}
                      </div>
                    );
                  })}
                </div>
              </div>
            );
          })}
        </div>
      </Modal>
    </div>
  );
};
