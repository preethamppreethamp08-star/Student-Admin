import React, { useMemo, useRef, useState } from 'react';
import { Calendar, Download, Edit2, FileText, Plus, Search, Trash2 } from 'lucide-react';
import { assignmentService } from '../../services/assignmentService';
import { ApiError, Assignment } from '../../types/lms';
import { formatDateTime, formatFileSize } from '../../utils/formatters';
import { ConfirmDialog } from '../common/ConfirmDialog';
import { FeedbackBanner } from '../common/FeedbackBanner';
import { Modal } from '../common/Modal';

interface AdminAssignmentsManagerProps {
  assignments: Assignment[];
  onRefresh: () => Promise<void>;
  onViewSubmissions: () => void;
}

function toDatetimeLocalValue(iso: string): string {
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) return '';
  const pad = (n: number) => String(n).padStart(2, '0');
  return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}T${pad(
    date.getHours()
  )}:${pad(date.getMinutes())}`;
}

export const AdminAssignmentsManager: React.FC<AdminAssignmentsManagerProps> = ({
  assignments,
  onRefresh,
  onViewSubmissions,
}) => {
  const [search, setSearch] = useState('');
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [editingTarget, setEditingTarget] = useState<Assignment | null>(null);

  const [subjectName, setSubjectName] = useState('');
  const [title, setTitle] = useState('');
  const [description, setDescription] = useState('');
  const [deadline, setDeadline] = useState('');
  const [maxMarks, setMaxMarks] = useState('100');
  const [published, setPublished] = useState(true);
  const [attachment, setAttachment] = useState<File | null>(null);
  const fileInputRef = useRef<HTMLInputElement | null>(null);

  const [saving, setSaving] = useState(false);
  const [modalError, setModalError] = useState<string | null>(null);
  const [feedback, setFeedback] = useState<{
    type: 'error' | 'success';
    message: string;
  } | null>(null);
  const [deleteTarget, setDeleteTarget] = useState<Assignment | null>(null);
  const [deleting, setDeleting] = useState(false);

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    if (!q) return assignments;
    return assignments.filter(
      (a) =>
        a.title.toLowerCase().includes(q) ||
        a.subjectName.toLowerCase().includes(q)
    );
  }, [assignments, search]);

  const resetForm = () => {
    setEditingTarget(null);
    setSubjectName('');
    setTitle('');
    setDescription('');
    setDeadline('');
    setMaxMarks('100');
    setPublished(true);
    setAttachment(null);
    setModalError(null);
    if (fileInputRef.current) fileInputRef.current.value = '';
  };

  const openCreateModal = () => {
    resetForm();
    setIsModalOpen(true);
  };

  const openEditModal = (assignment: Assignment) => {
    setEditingTarget(assignment);
    setSubjectName(assignment.subjectName);
    setTitle(assignment.title);
    setDescription(assignment.description);
    setDeadline(toDatetimeLocalValue(assignment.deadline));
    setMaxMarks(String(assignment.maxMarks));
    setPublished(assignment.published ?? true);
    setAttachment(null);
    setModalError(null);
    if (fileInputRef.current) fileInputRef.current.value = '';
    setIsModalOpen(true);
  };

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    setModalError(null);

    if (!subjectName.trim() || !title.trim() || !description.trim() || !deadline) {
      setModalError('Subject, title, instructions, and deadline are required.');
      return;
    }

    const parsedMarks = Number(maxMarks);
    if (!Number.isFinite(parsedMarks) || parsedMarks <= 0) {
      setModalError('Maximum marks must be a positive number.');
      return;
    }

    setSaving(true);
    try {
      const payload = {
        subjectName: subjectName.trim(),
        title: title.trim(),
        description: description.trim(),
        deadline,
        maxMarks: parsedMarks,
        published,
        attachment: attachment || undefined,
      };

      if (editingTarget) {
        await assignmentService.updateAssignment(editingTarget.id, payload);
      } else {
        await assignmentService.createAssignment(payload);
      }

      await onRefresh();
      setIsModalOpen(false);
      resetForm();
      setFeedback({
        type: 'success',
        message: editingTarget
          ? 'Assignment updated successfully.'
          : published
          ? 'Assignment created and published to students.'
          : 'Assignment saved as draft.',
      });
    } catch (err) {
      setModalError(
        err instanceof ApiError ? err.message : 'Failed to save assignment.'
      );
    } finally {
      setSaving(false);
    }
  };

  const handleTogglePublish = async (assignment: Assignment) => {
    try {
      await assignmentService.togglePublish(assignment.id);
      await onRefresh();
      setFeedback({
        type: 'success',
        message: assignment.published
          ? `"${assignment.title}" moved to draft.`
          : `"${assignment.title}" published to students.`,
      });
    } catch (err) {
      setFeedback({
        type: 'error',
        message:
          err instanceof ApiError ? err.message : 'Failed to change publish status.',
      });
    }
  };

  const handleDownloadAttachment = async (assignment: Assignment) => {
    try {
      await assignmentService.downloadAttachment(assignment);
    } catch (err) {
      setFeedback({
        type: 'error',
        message:
          err instanceof ApiError ? err.message : 'Failed to download attachment.',
      });
    }
  };

  const handleDeleteConfirm = async () => {
    if (!deleteTarget) return;
    setDeleting(true);
    try {
      await assignmentService.deleteAssignment(deleteTarget.id);
      await onRefresh();
      setDeleteTarget(null);
      setFeedback({
        type: 'success',
        message: 'Assignment deleted.',
      });
    } catch (err) {
      setFeedback({
        type: 'error',
        message:
          err instanceof ApiError ? err.message : 'Failed to delete assignment.',
      });
    } finally {
      setDeleting(false);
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

      {/* Toolbar */}
      <div className="bg-white border border-slate-200 rounded-xl p-4 sm:p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div className="relative flex-1 max-w-sm">
          <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search assignments by title or subject..."
            className="w-full pl-9 pr-3 py-2 text-sm bg-white border border-slate-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-600"
          />
        </div>

        <button
          type="button"
          onClick={openCreateModal}
          className="inline-flex items-center justify-center gap-2 px-4 py-2 text-sm font-semibold text-white bg-blue-700 hover:bg-blue-800 rounded-lg transition-colors cursor-pointer whitespace-nowrap shrink-0"
        >
          <Plus className="w-4 h-4" />
          <span>Create Assignment</span>
        </button>
      </div>

      {/* Assignment List */}
      {filtered.length === 0 ? (
        <div className="bg-white border border-slate-200 rounded-xl p-12 text-center">
          <FileText className="w-10 h-10 text-slate-300 mx-auto mb-3" />
          <h3 className="font-display text-base font-semibold text-slate-900">
            {assignments.length === 0
              ? 'No assignments created yet'
              : 'No assignments match your search'}
          </h3>
          <p className="mt-1 text-sm text-slate-500 max-w-md mx-auto">
            Create coursework assignments with deadlines and optional question papers
            for your students.
          </p>
          {assignments.length === 0 && (
            <button
              type="button"
              onClick={openCreateModal}
              className="mt-4 inline-flex items-center gap-2 px-4 py-2 text-sm font-semibold text-white bg-blue-700 hover:bg-blue-800 rounded-lg cursor-pointer"
            >
              <Plus className="w-4 h-4" />
              <span>Create First Assignment</span>
            </button>
          )}
        </div>
      ) : (
        <div className="grid grid-cols-1 gap-4">
          {filtered.map((item) => {
            const isPastDeadline = new Date(item.deadline).getTime() < Date.now();
            return (
              <div
                key={item.id}
                className="bg-white border border-slate-200 rounded-xl p-6 flex flex-col lg:flex-row lg:items-center justify-between gap-5"
              >
                <div className="min-w-0 flex-1">
                  <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-xs text-slate-500">
                    <span className="font-medium text-blue-700">{item.subjectName}</span>
                    <span aria-hidden="true">·</span>
                    <button
                      type="button"
                      onClick={() => handleTogglePublish(item)}
                      className={`font-medium cursor-pointer hover:underline ${
                        item.published ? 'text-emerald-700' : 'text-amber-700'
                      }`}
                    >
                      {item.published ? 'Published' : 'Draft'}
                    </button>
                    <span aria-hidden="true">·</span>
                    <span className="font-mono tabular-nums">
                      Max Marks: {item.maxMarks}
                    </span>
                    <span aria-hidden="true">·</span>
                    <span
                      className={`inline-flex items-center gap-1 font-mono tabular-nums ${
                        isPastDeadline ? 'text-amber-700' : 'text-slate-600'
                      }`}
                    >
                      <Calendar className="w-3.5 h-3.5" />
                      Due {formatDateTime(item.deadline)}
                    </span>
                  </div>
                  <h3 className="mt-1.5 font-display text-lg font-semibold text-slate-900">
                    {item.title}
                  </h3>
                  <p className="mt-1 text-sm text-slate-600 leading-relaxed">
                    {item.description}
                  </p>
                </div>

                <div className="flex flex-wrap items-center gap-2 shrink-0">
                  {item.attachmentFileName && (
                    <button
                      type="button"
                      onClick={() => handleDownloadAttachment(item)}
                      className="inline-flex items-center gap-1.5 px-3 py-2 text-xs font-medium text-blue-700 bg-blue-50 hover:bg-blue-100 rounded-lg transition-colors cursor-pointer whitespace-nowrap"
                    >
                      <Download className="w-3.5 h-3.5" />
                      <span className="max-w-[140px] truncate">
                        {item.attachmentFileName}
                      </span>
                    </button>
                  )}

                  <button
                    type="button"
                    onClick={onViewSubmissions}
                    className="px-3 py-2 text-xs font-medium text-slate-700 bg-white border border-slate-200 hover:bg-slate-50 rounded-lg transition-colors cursor-pointer tabular-nums whitespace-nowrap"
                  >
                    Submissions ({item.submissionCount ?? 0})
                  </button>

                  <button
                    type="button"
                    onClick={() => openEditModal(item)}
                    aria-label={`Edit ${item.title}`}
                    className="p-2 text-slate-500 hover:text-blue-700 hover:bg-blue-50 rounded-lg transition-colors cursor-pointer"
                  >
                    <Edit2 className="w-4 h-4" />
                  </button>

                  <button
                    type="button"
                    onClick={() => setDeleteTarget(item)}
                    aria-label={`Delete ${item.title}`}
                    className="p-2 text-slate-400 hover:text-red-700 hover:bg-red-50 rounded-lg transition-colors cursor-pointer"
                  >
                    <Trash2 className="w-4 h-4" />
                  </button>
                </div>
              </div>
            );
          })}
        </div>
      )}

      {/* Create / Edit Assignment Modal */}
      <Modal
        isOpen={isModalOpen}
        onClose={() => setIsModalOpen(false)}
        title={editingTarget ? 'Edit Assignment' : 'Create New Assignment'}
        subtitle="Set coursework instructions, submission deadline, publish status, and optional attachment."
      >
        <form onSubmit={handleSave} className="space-y-4">
          {modalError && (
            <FeedbackBanner
              type="error"
              message={modalError}
              onDismiss={() => setModalError(null)}
            />
          )}

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label
                htmlFor="asg-subject"
                className="block text-sm font-medium text-slate-700 mb-1"
              >
                Subject Name
              </label>
              <input
                id="asg-subject"
                type="text"
                required
                value={subjectName}
                onChange={(e) => setSubjectName(e.target.value)}
                placeholder="e.g., Operating Systems"
                className="w-full px-3.5 py-2 text-sm border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-600"
              />
            </div>

            <div>
              <label
                htmlFor="asg-marks"
                className="block text-sm font-medium text-slate-700 mb-1"
              >
                Maximum Marks
              </label>
              <input
                id="asg-marks"
                type="number"
                min={1}
                max={1000}
                required
                value={maxMarks}
                onChange={(e) => setMaxMarks(e.target.value)}
                className="w-full px-3.5 py-2 text-sm font-mono border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-600"
              />
            </div>
          </div>

          <div>
            <label
              htmlFor="asg-title"
              className="block text-sm font-medium text-slate-700 mb-1"
            >
              Assignment Title
            </label>
            <input
              id="asg-title"
              type="text"
              required
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              placeholder="e.g., Assignment 2: CPU Scheduling Simulation"
              className="w-full px-3.5 py-2 text-sm border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-600"
            />
          </div>

          <div>
            <label
              htmlFor="asg-desc"
              className="block text-sm font-medium text-slate-700 mb-1"
            >
              Description &amp; Instructions
            </label>
            <textarea
              id="asg-desc"
              rows={3}
              required
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              placeholder="Provide detailed instructions and submission guidelines..."
              className="w-full px-3.5 py-2 text-sm border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-600"
            />
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 items-end">
            <div>
              <label
                htmlFor="asg-deadline"
                className="block text-sm font-medium text-slate-700 mb-1"
              >
                Submission Deadline
              </label>
              <input
                id="asg-deadline"
                type="datetime-local"
                required
                value={deadline}
                onChange={(e) => setDeadline(e.target.value)}
                className="w-full px-3.5 py-2 text-sm font-mono border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-600"
              />
            </div>

            <label className="inline-flex items-center gap-2 text-sm text-slate-700 pb-2 cursor-pointer">
              <input
                type="checkbox"
                checked={published}
                onChange={(e) => setPublished(e.target.checked)}
                className="rounded border-slate-300 text-blue-700 focus:ring-blue-600"
              />
              <span>Publish immediately to students</span>
            </label>
          </div>

          <div>
            <label
              htmlFor="asg-file"
              className="block text-sm font-medium text-slate-700 mb-1"
            >
              {editingTarget?.attachmentFileName
                ? `Replace Attachment (Optional — current: ${editingTarget.attachmentFileName})`
                : 'Question Paper / Attachment (Optional)'}
            </label>
            <input
              ref={fileInputRef}
              id="asg-file"
              type="file"
              accept=".pdf,.ppt,.pptx,.doc,.docx,.txt,.zip"
              onChange={(e) => setAttachment(e.target.files?.[0] || null)}
              className="w-full text-sm text-slate-600 file:mr-4 file:py-2 file:px-4 file:rounded-lg file:border-0 file:text-sm file:font-semibold file:bg-blue-50 file:text-blue-700 hover:file:bg-blue-100 cursor-pointer border border-slate-200 rounded-lg p-1.5"
            />
            {attachment && (
              <p className="mt-1.5 text-xs text-slate-500 font-mono">
                Attached: {attachment.name} ({formatFileSize(attachment.size)})
              </p>
            )}
          </div>

          <div className="flex items-center justify-end gap-3 pt-3 border-t border-slate-100">
            <button
              type="button"
              onClick={() => setIsModalOpen(false)}
              className="px-4 py-2 text-sm font-medium text-slate-700 bg-white border border-slate-200 hover:bg-slate-50 rounded-lg cursor-pointer"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={saving}
              className="px-4 py-2 text-sm font-semibold text-white bg-blue-700 hover:bg-blue-800 rounded-lg cursor-pointer disabled:opacity-60"
            >
              {saving
                ? 'Saving...'
                : editingTarget
                ? 'Save Changes'
                : published
                ? 'Publish Assignment'
                : 'Save Draft'}
            </button>
          </div>
        </form>
      </Modal>

      <ConfirmDialog
        isOpen={Boolean(deleteTarget)}
        onClose={() => setDeleteTarget(null)}
        onConfirm={handleDeleteConfirm}
        title="Delete Assignment"
        description={`Deleting "${deleteTarget?.title}" will also remove all associated student submissions. This action cannot be undone.`}
        confirmLabel="Delete Assignment"
        isBusy={deleting}
      />
    </div>
  );
};
