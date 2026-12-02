import React, { useMemo, useRef, useState } from 'react';
import { Download, Edit2, FileUp, Search, Trash2, Upload } from 'lucide-react';
import { materialService } from '../../services/materialService';
import { ApiError, StudyMaterial } from '../../types/lms';
import {
  formatDate,
  formatFileSize,
  getShortFileLabel,
} from '../../utils/formatters';
import { ConfirmDialog } from '../common/ConfirmDialog';
import { FeedbackBanner } from '../common/FeedbackBanner';
import { Modal } from '../common/Modal';

interface AdminMaterialsManagerProps {
  materials: StudyMaterial[];
  onRefresh: () => Promise<void>;
}

export const AdminMaterialsManager: React.FC<AdminMaterialsManagerProps> = ({
  materials,
  onRefresh,
}) => {
  const [search, setSearch] = useState('');
  const [subjectFilter, setSubjectFilter] = useState('ALL');
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [editingTarget, setEditingTarget] = useState<StudyMaterial | null>(null);

  const [subjectName, setSubjectName] = useState('');
  const [title, setTitle] = useState('');
  const [description, setDescription] = useState('');
  const [file, setFile] = useState<File | null>(null);
  const fileInputRef = useRef<HTMLInputElement | null>(null);

  const [uploading, setUploading] = useState(false);
  const [feedback, setFeedback] = useState<{
    type: 'error' | 'success';
    message: string;
  } | null>(null);
  const [modalError, setModalError] = useState<string | null>(null);
  const [deleteTarget, setDeleteTarget] = useState<StudyMaterial | null>(null);
  const [deleting, setDeleting] = useState(false);

  const subjects = useMemo(() => {
    const unique = Array.from(new Set(materials.map((m) => m.subjectName))).sort();
    return unique;
  }, [materials]);

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return materials.filter((m) => {
      const matchesSubject =
        subjectFilter === 'ALL' || m.subjectName === subjectFilter;
      const matchesQuery =
        !q ||
        m.title.toLowerCase().includes(q) ||
        m.subjectName.toLowerCase().includes(q) ||
        m.fileName.toLowerCase().includes(q);
      return matchesSubject && matchesQuery;
    });
  }, [materials, search, subjectFilter]);

  const resetForm = () => {
    setEditingTarget(null);
    setSubjectName('');
    setTitle('');
    setDescription('');
    setFile(null);
    setModalError(null);
    if (fileInputRef.current) fileInputRef.current.value = '';
  };

  const openCreateModal = () => {
    resetForm();
    setIsModalOpen(true);
  };

  const openEditModal = (material: StudyMaterial) => {
    setEditingTarget(material);
    setSubjectName(material.subjectName);
    setTitle(material.title);
    setDescription(material.description);
    setFile(null);
    setModalError(null);
    if (fileInputRef.current) fileInputRef.current.value = '';
    setIsModalOpen(true);
  };

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    setModalError(null);

    if (!subjectName.trim() || !title.trim() || !description.trim()) {
      setModalError('Subject name, title, and description are required.');
      return;
    }
    if (!editingTarget && !file) {
      setModalError('Please choose a PDF, PPT, PPTX, DOC, or DOCX file to upload.');
      return;
    }

    setUploading(true);
    try {
      if (editingTarget) {
        await materialService.updateMaterial(editingTarget.id, {
          subjectName: subjectName.trim(),
          title: title.trim(),
          description: description.trim(),
          file: file || undefined,
        });
      } else if (file) {
        await materialService.uploadMaterial({
          subjectName: subjectName.trim(),
          title: title.trim(),
          description: description.trim(),
          file,
        });
      }
      await onRefresh();
      setIsModalOpen(false);
      resetForm();
      setFeedback({
        type: 'success',
        message: editingTarget
          ? 'Study material details updated.'
          : 'Study material uploaded and published to students.',
      });
    } catch (err) {
      setModalError(
        err instanceof ApiError ? err.message : 'Failed to save study material.'
      );
    } finally {
      setUploading(false);
    }
  };

  const handleDownload = async (material: StudyMaterial) => {
    try {
      await materialService.downloadMaterial(material);
    } catch (err) {
      setFeedback({
        type: 'error',
        message:
          err instanceof ApiError ? err.message : 'Unable to download material.',
      });
    }
  };

  const handleDeleteConfirm = async () => {
    if (!deleteTarget) return;
    setDeleting(true);
    try {
      await materialService.deleteMaterial(deleteTarget.id);
      await onRefresh();
      setDeleteTarget(null);
      setFeedback({
        type: 'success',
        message: 'Study material removed successfully.',
      });
    } catch (err) {
      setFeedback({
        type: 'error',
        message:
          err instanceof ApiError ? err.message : 'Failed to delete material.',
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
        <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-3 flex-1">
          <div className="relative flex-1 max-w-sm">
            <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search by title, subject, or filename..."
              className="w-full pl-9 pr-3 py-2 text-sm bg-white border border-slate-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-600"
            />
          </div>
          <select
            value={subjectFilter}
            onChange={(e) => setSubjectFilter(e.target.value)}
            aria-label="Filter by subject"
            className="px-3 py-2 text-sm bg-white border border-slate-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-600"
          >
            <option value="ALL">All Subjects</option>
            {subjects.map((sub) => (
              <option key={sub} value={sub}>
                {sub}
              </option>
            ))}
          </select>
        </div>

        <button
          type="button"
          onClick={openCreateModal}
          className="inline-flex items-center justify-center gap-2 px-4 py-2 text-sm font-semibold text-white bg-blue-700 hover:bg-blue-800 rounded-lg transition-colors cursor-pointer whitespace-nowrap shrink-0"
        >
          <Upload className="w-4 h-4" />
          <span>Upload Study Material</span>
        </button>
      </div>

      {/* Materials Table */}
      <div className="bg-white border border-slate-200 rounded-xl overflow-hidden">
        {filtered.length === 0 ? (
          <div className="p-12 text-center">
            <FileUp className="w-10 h-10 text-slate-300 mx-auto mb-3" />
            <h3 className="font-display text-base font-semibold text-slate-900">
              {materials.length === 0
                ? 'No study materials uploaded yet'
                : 'No matching study materials'}
            </h3>
            <p className="mt-1 text-sm text-slate-500 max-w-md mx-auto">
              {materials.length === 0
                ? 'Upload PDF, PPT, DOC, or DOCX lecture notes so registered students can download them.'
                : 'Try adjusting your search query or subject filter.'}
            </p>
            {materials.length === 0 && (
              <button
                type="button"
                onClick={openCreateModal}
                className="mt-4 inline-flex items-center gap-2 px-4 py-2 text-sm font-semibold text-white bg-blue-700 hover:bg-blue-800 rounded-lg cursor-pointer"
              >
                <Upload className="w-4 h-4" />
                <span>Upload First Material</span>
              </button>
            )}
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead className="bg-slate-50 text-slate-600 text-xs border-b border-slate-200">
                <tr>
                  <th className="py-3 px-5 font-medium">Material</th>
                  <th className="py-3 px-5 font-medium">Subject</th>
                  <th className="py-3 px-5 font-medium">File</th>
                  <th className="py-3 px-5 font-medium">Uploaded</th>
                  <th className="py-3 px-5 font-medium text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {filtered.map((item) => (
                  <tr key={item.id} className="hover:bg-slate-50/70">
                    <td className="py-3.5 px-5 max-w-md">
                      <p className="font-semibold text-slate-900">{item.title}</p>
                      <p className="mt-0.5 text-xs text-slate-500 line-clamp-2">
                        {item.description}
                      </p>
                    </td>
                    <td className="py-3.5 px-5 text-slate-700 whitespace-nowrap">
                      {item.subjectName}
                    </td>
                    <td className="py-3.5 px-5 whitespace-nowrap">
                      <p className="text-slate-800 font-medium truncate max-w-[180px]">
                        {item.fileName}
                      </p>
                      <p className="text-xs font-mono text-slate-500 tabular-nums">
                        {getShortFileLabel(item.fileName)} · {formatFileSize(item.fileSize)}
                      </p>
                    </td>
                    <td className="py-3.5 px-5 text-xs text-slate-500 tabular-nums whitespace-nowrap">
                      {formatDate(item.uploadedAt)}
                    </td>
                    <td className="py-3.5 px-5 text-right whitespace-nowrap">
                      <div className="inline-flex items-center gap-1.5">
                        <button
                          type="button"
                          onClick={() => handleDownload(item)}
                          className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium text-blue-700 bg-blue-50 hover:bg-blue-100 rounded-md transition-colors cursor-pointer"
                        >
                          <Download className="w-3.5 h-3.5" />
                          <span>Download</span>
                        </button>
                        <button
                          type="button"
                          onClick={() => openEditModal(item)}
                          aria-label={`Edit ${item.title}`}
                          className="p-1.5 text-slate-500 hover:text-blue-700 hover:bg-blue-50 rounded-md transition-colors cursor-pointer"
                        >
                          <Edit2 className="w-4 h-4" />
                        </button>
                        <button
                          type="button"
                          onClick={() => setDeleteTarget(item)}
                          aria-label={`Delete ${item.title}`}
                          className="p-1.5 text-slate-400 hover:text-red-700 hover:bg-red-50 rounded-md transition-colors cursor-pointer"
                        >
                          <Trash2 className="w-4 h-4" />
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

      {/* Upload / Edit Modal */}
      <Modal
        isOpen={isModalOpen}
        onClose={() => setIsModalOpen(false)}
        title={editingTarget ? 'Edit Study Material' : 'Upload Study Material'}
        subtitle={
          editingTarget
            ? `Editing "${editingTarget.title}" · Replace document only if needed`
            : 'Supported file formats: PDF, PPT, PPTX, DOC, DOCX (max 50 MB)'
        }
      >
        <form onSubmit={handleSave} className="space-y-4">
          {modalError && (
            <FeedbackBanner
              type="error"
              message={modalError}
              onDismiss={() => setModalError(null)}
            />
          )}

          <div>
            <label
              htmlFor="mat-subject"
              className="block text-sm font-medium text-slate-700 mb-1"
            >
              Subject Name
            </label>
            <input
              id="mat-subject"
              type="text"
              required
              value={subjectName}
              onChange={(e) => setSubjectName(e.target.value)}
              placeholder="e.g., Data Structures & Algorithms"
              className="w-full px-3.5 py-2 text-sm border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-600"
            />
          </div>

          <div>
            <label
              htmlFor="mat-title"
              className="block text-sm font-medium text-slate-700 mb-1"
            >
              Material Title
            </label>
            <input
              id="mat-title"
              type="text"
              required
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              placeholder="e.g., Unit 3 - Binary Search Trees & AVL Rotations"
              className="w-full px-3.5 py-2 text-sm border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-600"
            />
          </div>

          <div>
            <label
              htmlFor="mat-desc"
              className="block text-sm font-medium text-slate-700 mb-1"
            >
              Description
            </label>
            <textarea
              id="mat-desc"
              rows={3}
              required
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              placeholder="Brief summary of topics covered in these notes..."
              className="w-full px-3.5 py-2 text-sm border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-600"
            />
          </div>

          <div>
            <label
              htmlFor="mat-file"
              className="block text-sm font-medium text-slate-700 mb-1"
            >
              {editingTarget
                ? `Replace Document (Optional — current: ${editingTarget.fileName})`
                : 'Study Document (PDF, PPT, DOC, DOCX)'}
            </label>
            <input
              ref={fileInputRef}
              id="mat-file"
              type="file"
              accept=".pdf,.ppt,.pptx,.doc,.docx"
              onChange={(e) => setFile(e.target.files?.[0] || null)}
              className="w-full text-sm text-slate-600 file:mr-4 file:py-2 file:px-4 file:rounded-lg file:border-0 file:text-sm file:font-semibold file:bg-blue-50 file:text-blue-700 hover:file:bg-blue-100 cursor-pointer border border-slate-200 rounded-lg p-1.5"
            />
            {file && (
              <p className="mt-1.5 text-xs text-slate-500 font-mono">
                Selected: {file.name} ({formatFileSize(file.size)})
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
              disabled={uploading}
              className="px-4 py-2 text-sm font-semibold text-white bg-blue-700 hover:bg-blue-800 rounded-lg cursor-pointer disabled:opacity-60"
            >
              {uploading
                ? 'Saving...'
                : editingTarget
                ? 'Save Changes'
                : 'Upload Material'}
            </button>
          </div>
        </form>
      </Modal>

      <ConfirmDialog
        isOpen={Boolean(deleteTarget)}
        onClose={() => setDeleteTarget(null)}
        onConfirm={handleDeleteConfirm}
        title="Delete Study Material"
        description={`Are you sure you want to delete "${deleteTarget?.title}"? Students will no longer be able to download this file.`}
        confirmLabel="Delete Material"
        isBusy={deleting}
      />
    </div>
  );
};
