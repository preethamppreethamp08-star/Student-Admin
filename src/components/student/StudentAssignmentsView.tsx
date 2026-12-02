import React, { useMemo, useRef, useState } from 'react';
import {
  Calendar,
  CheckCircle2,
  Clock,
  Download,
  FileText,
  Upload,
} from 'lucide-react';
import { assignmentService } from '../../services/assignmentService';
import { ApiError, Assignment, AssignmentSubmission } from '../../types/lms';
import { formatDateTime, formatFileSize } from '../../utils/formatters';
import { FeedbackBanner } from '../common/FeedbackBanner';
import { Modal } from '../common/Modal';

interface StudentAssignmentsViewProps {
  assignments: Assignment[];
  mySubmissions: AssignmentSubmission[];
  onRefresh: () => Promise<void>;
}

export const StudentAssignmentsView: React.FC<StudentAssignmentsViewProps> = ({
  assignments,
  mySubmissions,
  onRefresh,
}) => {
  const [statusFilter, setStatusFilter] = useState<'ALL' | 'PENDING' | 'SUBMITTED'>('ALL');
  const [submitTarget, setSubmitTarget] = useState<Assignment | null>(null);
  const [file, setFile] = useState<File | null>(null);
  const [notes, setNotes] = useState('');
  const fileInputRef = useRef<HTMLInputElement | null>(null);

  const [submitting, setSubmitting] = useState(false);
  const [modalError, setModalError] = useState<string | null>(null);
  const [feedback, setFeedback] = useState<{
    type: 'error' | 'success';
    message: string;
  } | null>(null);

  const submissionByAssignmentId = useMemo(() => {
    const map = new Map<number, AssignmentSubmission>();
    mySubmissions.forEach((s) => map.set(s.assignmentId, s));
    return map;
  }, [mySubmissions]);

  const filtered = useMemo(() => {
    return assignments.filter((a) => {
      const hasSub = submissionByAssignmentId.has(a.id);
      if (statusFilter === 'PENDING') return !hasSub;
      if (statusFilter === 'SUBMITTED') return hasSub;
      return true;
    });
  }, [assignments, statusFilter, submissionByAssignmentId]);

  const openSubmitModal = (assignment: Assignment) => {
    setSubmitTarget(assignment);
    setFile(null);
    setNotes('');
    setModalError(null);
    if (fileInputRef.current) fileInputRef.current.value = '';
  };

  const handleSubmitFile = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!submitTarget) return;
    setModalError(null);

    if (!file) {
      setModalError('Please select your completed assignment file to upload.');
      return;
    }

    setSubmitting(true);
    try {
      await assignmentService.submitAssignment(submitTarget.id, file, notes);
      await onRefresh();
      setSubmitTarget(null);
      setFeedback({
        type: 'success',
        message: `Assignment "${submitTarget.title}" submitted successfully.`,
      });
    } catch (err) {
      setModalError(
        err instanceof ApiError ? err.message : 'Failed to upload assignment.'
      );
    } finally {
      setSubmitting(false);
    }
  };

  const handleDownloadAttachment = async (assignment: Assignment) => {
    try {
      await assignmentService.downloadAttachment(assignment);
    } catch (err) {
      setFeedback({
        type: 'error',
        message:
          err instanceof ApiError
            ? err.message
            : 'Unable to download assignment attachment.',
      });
    }
  };

  const handleDownloadOwnSubmission = async (sub: AssignmentSubmission) => {
    try {
      await assignmentService.downloadSubmission(sub);
    } catch (err) {
      setFeedback({
        type: 'error',
        message:
          err instanceof ApiError
            ? err.message
            : 'Unable to download your submitted file.',
      });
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

      {/* Filter Tabs */}
      <div className="bg-white border border-slate-200 rounded-xl p-4 sm:p-5 flex flex-wrap items-center justify-between gap-4">
        <div className="inline-flex p-1 bg-slate-100 rounded-lg">
          {(['ALL', 'PENDING', 'SUBMITTED'] as const).map((tab) => (
            <button
              key={tab}
              type="button"
              onClick={() => setStatusFilter(tab)}
              className={`px-3.5 py-1.5 text-xs font-medium rounded-md transition-colors cursor-pointer whitespace-nowrap ${
                statusFilter === tab
                  ? 'bg-white text-blue-700 shadow-sm'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              {tab === 'ALL'
                ? `All (${assignments.length})`
                : tab === 'PENDING'
                ? 'Pending'
                : 'Submitted'}
            </button>
          ))}
        </div>
      </div>

      {/* Assignments List */}
      {filtered.length === 0 ? (
        <div className="bg-white border border-slate-200 rounded-xl p-12 text-center">
          <FileText className="w-10 h-10 text-slate-300 mx-auto mb-3" />
          <h3 className="font-display text-base font-semibold text-slate-900">
            No assignments in this view
          </h3>
          <p className="mt-1 text-sm text-slate-500">
            Check back later or switch your status filter above.
          </p>
        </div>
      ) : (
        <div className="space-y-4">
          {filtered.map((asg) => {
            const submission = submissionByAssignmentId.get(asg.id);
            const isPastDeadline = new Date(asg.deadline).getTime() < Date.now();

            return (
              <div
                key={asg.id}
                className="bg-white border border-slate-200 rounded-xl p-6 space-y-4"
              >
                <div className="flex flex-col lg:flex-row lg:items-start justify-between gap-4">
                  <div className="min-w-0 flex-1">
                    <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-xs text-slate-500">
                      <span className="font-semibold text-blue-700">
                        {asg.subjectName}
                      </span>
                      <span aria-hidden="true">·</span>
                      <span className="font-mono tabular-nums">
                        Max Marks: {asg.maxMarks}
                      </span>
                      <span aria-hidden="true">·</span>
                      <span
                        className={`inline-flex items-center gap-1 font-mono tabular-nums ${
                          !submission && isPastDeadline
                            ? 'text-red-700 font-medium'
                            : 'text-slate-600'
                        }`}
                      >
                        <Calendar className="w-3.5 h-3.5" />
                        Deadline: {formatDateTime(asg.deadline)}
                      </span>
                    </div>

                    <h3 className="mt-1.5 font-display text-lg font-semibold text-slate-900">
                      {asg.title}
                    </h3>
                    <p className="mt-1 text-sm text-slate-600 leading-relaxed">
                      {asg.description}
                    </p>
                  </div>

                  <div className="flex flex-wrap items-center gap-2.5 shrink-0">
                    {asg.attachmentFileName && (
                      <button
                        type="button"
                        onClick={() => handleDownloadAttachment(asg)}
                        className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-medium text-blue-700 bg-blue-50 hover:bg-blue-100 rounded-lg transition-colors cursor-pointer whitespace-nowrap"
                      >
                        <Download className="w-3.5 h-3.5" />
                        <span>Download Question File</span>
                      </button>
                    )}

                    <button
                      type="button"
                      onClick={() => openSubmitModal(asg)}
                      className="inline-flex items-center gap-1.5 px-4 py-2 text-xs font-semibold text-white bg-blue-700 hover:bg-blue-800 rounded-lg transition-colors cursor-pointer whitespace-nowrap"
                    >
                      <Upload className="w-3.5 h-3.5" />
                      <span>{submission ? 'Resubmit Work' : 'Submit Assignment'}</span>
                    </button>
                  </div>
                </div>

                {/* Submission Status Footer */}
                <div className="pt-4 border-t border-slate-100 flex flex-col sm:flex-row sm:items-center justify-between gap-3 text-xs">
                  {submission ? (
                    <>
                      <div className="flex flex-wrap items-center gap-x-3 gap-y-1">
                        <span
                          className={`inline-flex items-center gap-1.5 font-semibold ${
                            submission.status === 'LATE'
                              ? 'text-amber-700'
                              : 'text-emerald-700'
                          }`}
                        >
                          <CheckCircle2 className="w-4 h-4" />
                          {submission.status === 'GRADED'
                            ? `Graded (${submission.marksAwarded ?? 0} / ${asg.maxMarks})`
                            : submission.status === 'LATE'
                            ? 'Submitted (Late)'
                            : 'Submitted On Time'}
                        </span>
                        <span aria-hidden="true" className="text-slate-300">
                          ·
                        </span>
                        <span className="text-slate-600 tabular-nums">
                          {formatDateTime(submission.submittedAt)}
                        </span>
                        {submission.feedback && (
                          <>
                            <span aria-hidden="true" className="text-slate-300">
                              ·
                            </span>
                            <span className="text-slate-700">
                              Remarks: {submission.feedback}
                            </span>
                          </>
                        )}
                      </div>

                      <button
                        type="button"
                        onClick={() => handleDownloadOwnSubmission(submission)}
                        className="inline-flex items-center gap-1 text-blue-700 hover:underline font-medium cursor-pointer self-start sm:self-auto"
                      >
                        <Download className="w-3.5 h-3.5" />
                        <span>{submission.fileName}</span>
                      </button>
                    </>
                  ) : (
                    <span
                      className={`inline-flex items-center gap-1.5 font-medium ${
                        isPastDeadline ? 'text-red-700' : 'text-amber-700'
                      }`}
                    >
                      <Clock className="w-4 h-4" />
                      {isPastDeadline
                        ? 'Pending · Deadline passed (Late submission allowed)'
                        : 'Pending submission'}
                    </span>
                  )}
                </div>
              </div>
            );
          })}
        </div>
      )}

      {/* Upload Submission Modal */}
      <Modal
        isOpen={Boolean(submitTarget)}
        onClose={() => setSubmitTarget(null)}
        title="Submit Completed Assignment"
        subtitle={
          submitTarget
            ? `${submitTarget.title} · ${submitTarget.subjectName}`
            : undefined
        }
      >
        <form onSubmit={handleSubmitFile} className="space-y-4">
          {modalError && (
            <FeedbackBanner
              type="error"
              message={modalError}
              onDismiss={() => setModalError(null)}
            />
          )}

          <div>
            <label
              htmlFor="stu-sub-file"
              className="block text-sm font-medium text-slate-700 mb-1"
            >
              Upload Assignment File (PDF, DOC, DOCX, PPT, TXT, ZIP)
            </label>
            <input
              ref={fileInputRef}
              id="stu-sub-file"
              type="file"
              accept=".pdf,.ppt,.pptx,.doc,.docx,.txt,.zip"
              onChange={(e) => setFile(e.target.files?.[0] || null)}
              className="w-full text-sm text-slate-600 file:mr-4 file:py-2 file:px-4 file:rounded-lg file:border-0 file:text-sm file:font-semibold file:bg-blue-50 file:text-blue-700 hover:file:bg-blue-100 cursor-pointer border border-slate-200 rounded-lg p-1.5"
            />
            {file && (
              <p className="mt-1.5 text-xs text-slate-500 font-mono">
                Selected: {file.name} ({formatFileSize(file.size)})
              </p>
            )}
          </div>

          <div>
            <label
              htmlFor="stu-sub-notes"
              className="block text-sm font-medium text-slate-700 mb-1"
            >
              Submission Notes (Optional)
            </label>
            <textarea
              id="stu-sub-notes"
              rows={3}
              value={notes}
              onChange={(e) => setNotes(e.target.value)}
              placeholder="Optional comments for the instructor..."
              className="w-full px-3.5 py-2 text-sm border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-600"
            />
          </div>

          <div className="flex items-center justify-end gap-3 pt-3 border-t border-slate-100">
            <button
              type="button"
              onClick={() => setSubmitTarget(null)}
              className="px-4 py-2 text-sm font-medium text-slate-700 bg-white border border-slate-200 hover:bg-slate-50 rounded-lg cursor-pointer"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={submitting}
              className="px-4 py-2 text-sm font-semibold text-white bg-blue-700 hover:bg-blue-800 rounded-lg cursor-pointer disabled:opacity-60"
            >
              {submitting ? 'Uploading...' : 'Submit Assignment'}
            </button>
          </div>
        </form>
      </Modal>
    </div>
  );
};
