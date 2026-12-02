import React, { useMemo, useState } from 'react';
import { Award, Download, FileCheck2 } from 'lucide-react';
import { assignmentService } from '../../services/assignmentService';
import {
  ApiError,
  Assignment,
  AssignmentSubmission,
  Quiz,
  QuizAttemptResult,
} from '../../types/lms';
import { formatDateTime, formatDurationSeconds } from '../../utils/formatters';
import { FeedbackBanner } from '../common/FeedbackBanner';
import { Modal } from '../common/Modal';

interface AdminSubmissionsAndResultsProps {
  assignments: Assignment[];
  submissions: AssignmentSubmission[];
  quizzes: Quiz[];
  quizResults: QuizAttemptResult[];
  onRefresh: () => Promise<void>;
}

export const AdminSubmissionsAndResults: React.FC<
  AdminSubmissionsAndResultsProps
> = ({ assignments, submissions, quizzes, quizResults, onRefresh }) => {
  const [activeSubTab, setActiveSubTab] = useState<'assignments' | 'quizzes'>(
    'assignments'
  );
  const [assignmentFilter, setAssignmentFilter] = useState<string>('ALL');
  const [quizFilter, setQuizFilter] = useState<string>('ALL');

  const [gradingTarget, setGradingTarget] = useState<AssignmentSubmission | null>(
    null
  );
  const [marksAwarded, setMarksAwarded] = useState('');
  const [feedbackText, setFeedbackText] = useState('');
  const [savingGrade, setSavingGrade] = useState(false);

  const [feedback, setFeedback] = useState<{
    type: 'error' | 'success';
    message: string;
  } | null>(null);

  const filteredSubmissions = useMemo(() => {
    if (assignmentFilter === 'ALL') return submissions;
    return submissions.filter(
      (s) => String(s.assignmentId) === assignmentFilter
    );
  }, [submissions, assignmentFilter]);

  const filteredQuizResults = useMemo(() => {
    if (quizFilter === 'ALL') return quizResults;
    return quizResults.filter((r) => String(r.quizId) === quizFilter);
  }, [quizResults, quizFilter]);

  const handleDownloadSubmission = async (sub: AssignmentSubmission) => {
    try {
      await assignmentService.downloadSubmission(sub);
    } catch (err) {
      setFeedback({
        type: 'error',
        message:
          err instanceof ApiError
            ? err.message
            : 'Unable to download submission file.',
      });
    }
  };

  const openGradeModal = (sub: AssignmentSubmission) => {
    setGradingTarget(sub);
    setMarksAwarded(
      sub.marksAwarded !== undefined ? String(sub.marksAwarded) : ''
    );
    setFeedbackText(sub.feedback || '');
  };

  const handleSaveGrade = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!gradingTarget) return;
    const score = Number(marksAwarded);
    if (!Number.isFinite(score) || score < 0) {
      setFeedback({
        type: 'error',
        message: 'Please enter a valid non-negative score.',
      });
      return;
    }

    setSavingGrade(true);
    try {
      await assignmentService.gradeSubmission(
        gradingTarget.id,
        score,
        feedbackText
      );
      await onRefresh();
      setGradingTarget(null);
      setFeedback({
        type: 'success',
        message: 'Submission grade recorded.',
      });
    } catch (err) {
      setFeedback({
        type: 'error',
        message:
          err instanceof ApiError ? err.message : 'Failed to save grade.',
      });
    } finally {
      setSavingGrade(false);
    }
  };

  return (
    <div className="space-y-6">
      {feedback && (
        <FeedbackBanner
          type={feedback.type}
          message={feedback.message}
          onDismiss={() => setFeedback(null)}
        />
      )}

      {/* Segmented Switch + Filter */}
      <div className="bg-white border border-slate-200 rounded-xl p-4 sm:p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div
          className="inline-flex p-1 bg-slate-100 rounded-lg self-start"
          role="tablist"
        >
          <button
            type="button"
            role="tab"
            aria-selected={activeSubTab === 'assignments'}
            onClick={() => setActiveSubTab('assignments')}
            className={`px-4 py-1.5 text-sm font-medium rounded-md transition-colors cursor-pointer whitespace-nowrap ${
              activeSubTab === 'assignments'
                ? 'bg-white text-blue-700 shadow-sm'
                : 'text-slate-600 hover:text-slate-900'
            }`}
          >
            Assignment Submissions ({submissions.length})
          </button>
          <button
            type="button"
            role="tab"
            aria-selected={activeSubTab === 'quizzes'}
            onClick={() => setActiveSubTab('quizzes')}
            className={`px-4 py-1.5 text-sm font-medium rounded-md transition-colors cursor-pointer whitespace-nowrap ${
              activeSubTab === 'quizzes'
                ? 'bg-white text-blue-700 shadow-sm'
                : 'text-slate-600 hover:text-slate-900'
            }`}
          >
            Quiz Results ({quizResults.length})
          </button>
        </div>

        {activeSubTab === 'assignments' ? (
          <select
            value={assignmentFilter}
            onChange={(e) => setAssignmentFilter(e.target.value)}
            aria-label="Filter by assignment"
            className="px-3 py-2 text-sm bg-white border border-slate-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-600"
          >
            <option value="ALL">All Assignments</option>
            {assignments.map((a) => (
              <option key={a.id} value={String(a.id)}>
                {a.title} ({a.subjectName})
              </option>
            ))}
          </select>
        ) : (
          <select
            value={quizFilter}
            onChange={(e) => setQuizFilter(e.target.value)}
            aria-label="Filter by quiz"
            className="px-3 py-2 text-sm bg-white border border-slate-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-600"
          >
            <option value="ALL">All Quizzes</option>
            {quizzes.map((q) => (
              <option key={q.id} value={String(q.id)}>
                {q.title} ({q.subjectName})
              </option>
            ))}
          </select>
        )}
      </div>

      {/* Table Content */}
      {activeSubTab === 'assignments' ? (
        <div className="bg-white border border-slate-200 rounded-xl overflow-hidden">
          {filteredSubmissions.length === 0 ? (
            <div className="p-12 text-center">
              <FileCheck2 className="w-10 h-10 text-slate-300 mx-auto mb-3" />
              <h3 className="font-display text-base font-semibold text-slate-900">
                No assignment submissions found
              </h3>
              <p className="mt-1 text-sm text-slate-500">
                Student uploads for published assignments will appear here for
                download and grading.
              </p>
            </div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-left text-sm">
                <thead className="bg-slate-50 text-slate-600 text-xs border-b border-slate-200">
                  <tr>
                    <th className="py-3 px-5 font-medium">Student</th>
                    <th className="py-3 px-5 font-medium">Assignment</th>
                    <th className="py-3 px-5 font-medium">Submitted File</th>
                    <th className="py-3 px-5 font-medium">Status</th>
                    <th className="py-3 px-5 font-medium">Marks</th>
                    <th className="py-3 px-5 font-medium text-right">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {filteredSubmissions.map((sub) => (
                    <tr key={sub.id} className="hover:bg-slate-50/70">
                      <td className="py-3.5 px-5">
                        <p className="font-semibold text-slate-900">
                          {sub.studentName}
                        </p>
                        <p className="text-xs font-mono text-slate-500">
                          {sub.studentRollNumber}
                        </p>
                      </td>
                      <td className="py-3.5 px-5">
                        <p className="font-medium text-slate-800">
                          {sub.assignmentTitle}
                        </p>
                        <p className="text-xs text-slate-500">{sub.subjectName}</p>
                      </td>
                      <td className="py-3.5 px-5">
                        <p className="text-slate-700 truncate max-w-[180px]">
                          {sub.fileName}
                        </p>
                        <p className="text-xs text-slate-400 tabular-nums">
                          {formatDateTime(sub.submittedAt)}
                        </p>
                      </td>
                      <td className="py-3.5 px-5 whitespace-nowrap">
                        <span
                          className={`text-xs font-medium ${
                            sub.status === 'LATE'
                              ? 'text-amber-700'
                              : sub.status === 'GRADED'
                              ? 'text-emerald-700'
                              : 'text-blue-700'
                          }`}
                        >
                          {sub.status === 'LATE'
                            ? 'Late Submission'
                            : sub.status === 'GRADED'
                            ? 'Graded'
                            : 'On Time'}
                        </span>
                      </td>
                      <td className="py-3.5 px-5 font-mono tabular-nums text-slate-800">
                        {sub.marksAwarded !== undefined ? sub.marksAwarded : '—'}
                      </td>
                      <td className="py-3.5 px-5 text-right whitespace-nowrap">
                        <div className="inline-flex items-center gap-2">
                          <button
                            type="button"
                            onClick={() => handleDownloadSubmission(sub)}
                            className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium text-blue-700 bg-blue-50 hover:bg-blue-100 rounded-md cursor-pointer"
                          >
                            <Download className="w-3.5 h-3.5" />
                            <span>Download</span>
                          </button>
                          <button
                            type="button"
                            onClick={() => openGradeModal(sub)}
                            className="px-3 py-1.5 text-xs font-medium text-slate-700 bg-white border border-slate-200 hover:bg-slate-50 rounded-md cursor-pointer"
                          >
                            Grade
                          </button>
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>
      ) : (
        <div className="bg-white border border-slate-200 rounded-xl overflow-hidden">
          {filteredQuizResults.length === 0 ? (
            <div className="p-12 text-center">
              <Award className="w-10 h-10 text-slate-300 mx-auto mb-3" />
              <h3 className="font-display text-base font-semibold text-slate-900">
                No quiz results recorded yet
              </h3>
              <p className="mt-1 text-sm text-slate-500">
                Completed student MCQ quiz attempts and automatic scores will appear
                here.
              </p>
            </div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-left text-sm">
                <thead className="bg-slate-50 text-slate-600 text-xs border-b border-slate-200">
                  <tr>
                    <th className="py-3 px-5 font-medium">Student</th>
                    <th className="py-3 px-5 font-medium">Quiz</th>
                    <th className="py-3 px-5 font-medium">Correct</th>
                    <th className="py-3 px-5 font-medium">Time Taken</th>
                    <th className="py-3 px-5 font-medium">Submitted</th>
                    <th className="py-3 px-5 font-medium text-right">Score</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {filteredQuizResults.map((res) => (
                    <tr key={res.id} className="hover:bg-slate-50/70">
                      <td className="py-3.5 px-5">
                        <p className="font-semibold text-slate-900">
                          {res.studentName}
                        </p>
                        <p className="text-xs font-mono text-slate-500">
                          {res.studentRollNumber}
                        </p>
                      </td>
                      <td className="py-3.5 px-5">
                        <p className="font-medium text-slate-800">
                          {res.quizTitle}
                        </p>
                        <p className="text-xs text-slate-500">{res.subjectName}</p>
                      </td>
                      <td className="py-3.5 px-5 font-mono tabular-nums text-slate-700">
                        {res.correctCount} / {res.totalQuestions}
                      </td>
                      <td className="py-3.5 px-5 font-mono tabular-nums text-slate-600">
                        {formatDurationSeconds(res.timeSpentSeconds)}
                      </td>
                      <td className="py-3.5 px-5 text-xs text-slate-500 tabular-nums whitespace-nowrap">
                        {formatDateTime(res.submittedAt)}
                      </td>
                      <td className="py-3.5 px-5 text-right font-mono tabular-nums whitespace-nowrap">
                        <span className="font-semibold text-slate-900">
                          {res.marksObtained} / {res.totalMarks}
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
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>
      )}

      {/* Grade Submission Modal */}
      <Modal
        isOpen={Boolean(gradingTarget)}
        onClose={() => setGradingTarget(null)}
        title="Grade Student Submission"
        subtitle={
          gradingTarget
            ? `${gradingTarget.studentName} (${gradingTarget.studentRollNumber}) · ${gradingTarget.assignmentTitle}`
            : undefined
        }
        maxWidthClass="max-w-md"
      >
        <form onSubmit={handleSaveGrade} className="space-y-4">
          <div>
            <label
              htmlFor="grade-marks"
              className="block text-sm font-medium text-slate-700 mb-1"
            >
              Marks Awarded
            </label>
            <input
              id="grade-marks"
              type="number"
              min={0}
              step="0.5"
              required
              value={marksAwarded}
              onChange={(e) => setMarksAwarded(e.target.value)}
              className="w-full px-3.5 py-2 text-sm font-mono border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-600"
            />
          </div>

          <div>
            <label
              htmlFor="grade-feedback"
              className="block text-sm font-medium text-slate-700 mb-1"
            >
              Instructor Feedback (Optional)
            </label>
            <textarea
              id="grade-feedback"
              rows={3}
              value={feedbackText}
              onChange={(e) => setFeedbackText(e.target.value)}
              placeholder="Provide constructive remarks for the student..."
              className="w-full px-3.5 py-2 text-sm border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-600"
            />
          </div>

          <div className="flex items-center justify-end gap-3 pt-3 border-t border-slate-100">
            <button
              type="button"
              onClick={() => setGradingTarget(null)}
              className="px-4 py-2 text-sm font-medium text-slate-700 bg-white border border-slate-200 hover:bg-slate-50 rounded-lg cursor-pointer"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={savingGrade}
              className="px-4 py-2 text-sm font-semibold text-white bg-blue-700 hover:bg-blue-800 rounded-lg cursor-pointer disabled:opacity-60"
            >
              {savingGrade ? 'Saving...' : 'Save Grade'}
            </button>
          </div>
        </form>
      </Modal>
    </div>
  );
};
