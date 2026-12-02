import React, { useMemo, useState } from 'react';
import { Edit2, Eye, Search, Trash2, UserCheck, UserX, Users } from 'lucide-react';
import { studentService } from '../../services/studentService';
import { AccountStatus, ApiError, StudentDetail, User } from '../../types/lms';
import { formatDate, formatDateTime } from '../../utils/formatters';
import { ConfirmDialog } from '../common/ConfirmDialog';
import { FeedbackBanner } from '../common/FeedbackBanner';
import { Modal } from '../common/Modal';

interface AdminStudentsManagerProps {
  students: User[];
  onRefresh: () => Promise<void>;
}

export const AdminStudentsManager: React.FC<AdminStudentsManagerProps> = ({
  students,
  onRefresh,
}) => {
  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState<'ALL' | AccountStatus>('ALL');

  const [editTarget, setEditTarget] = useState<User | null>(null);
  const [editName, setEditName] = useState('');
  const [editDept, setEditDept] = useState('');
  const [editSemester, setEditSemester] = useState('');
  const [editStatus, setEditStatus] = useState<AccountStatus>('ACTIVE');
  const [savingEdit, setSavingEdit] = useState(false);

  const [profileTarget, setProfileTarget] = useState<User | null>(null);
  const [profileDetail, setProfileDetail] = useState<StudentDetail | null>(null);
  const [loadingProfile, setLoadingProfile] = useState(false);

  const [deleteTarget, setDeleteTarget] = useState<User | null>(null);
  const [deleting, setDeleting] = useState(false);

  const [feedback, setFeedback] = useState<{
    type: 'error' | 'success';
    message: string;
  } | null>(null);

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return students.filter((s) => {
      const matchesStatus = statusFilter === 'ALL' || s.status === statusFilter;
      const matchesQuery =
        !q ||
        s.fullName.toLowerCase().includes(q) ||
        s.email.toLowerCase().includes(q) ||
        (s.rollNumber || '').toLowerCase().includes(q) ||
        (s.department || '').toLowerCase().includes(q);
      return matchesStatus && matchesQuery;
    });
  }, [students, search, statusFilter]);

  const openProfileModal = async (student: User) => {
    setProfileTarget(student);
    setProfileDetail(null);
    setLoadingProfile(true);
    try {
      const detail = await studentService.getStudentProfile(student.id);
      setProfileDetail(detail);
    } catch (err) {
      setProfileTarget(null);
      setFeedback({
        type: 'error',
        message:
          err instanceof ApiError
            ? err.message
            : 'Unable to load student academic history.',
      });
    } finally {
      setLoadingProfile(false);
    }
  };

  const openEditModal = (student: User) => {
    setEditTarget(student);
    setEditName(student.fullName);
    setEditDept(student.department || '');
    setEditSemester(student.semester || '');
    setEditStatus(student.status);
  };

  const handleSaveEdit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!editTarget) return;
    setSavingEdit(true);
    try {
      await studentService.updateStudent(editTarget.id, {
        fullName: editName.trim(),
        department: editDept.trim(),
        semester: editSemester.trim(),
        status: editStatus,
      });
      await onRefresh();
      setEditTarget(null);
      setFeedback({
        type: 'success',
        message: 'Student account updated.',
      });
    } catch (err) {
      setFeedback({
        type: 'error',
        message:
          err instanceof ApiError ? err.message : 'Failed to update student.',
      });
    } finally {
      setSavingEdit(false);
    }
  };

  const handleToggleStatus = async (student: User) => {
    const nextStatus: AccountStatus =
      student.status === 'ACTIVE' ? 'SUSPENDED' : 'ACTIVE';
    try {
      await studentService.updateStudentStatus(student.id, nextStatus);
      await onRefresh();
      setFeedback({
        type: 'success',
        message: `${student.fullName} is now ${nextStatus.toLowerCase()}.`,
      });
    } catch (err) {
      setFeedback({
        type: 'error',
        message:
          err instanceof ApiError
            ? err.message
            : 'Failed to change account status.',
      });
    }
  };

  const handleDeleteConfirm = async () => {
    if (!deleteTarget) return;
    setDeleting(true);
    try {
      await studentService.deleteStudent(deleteTarget.id);
      await onRefresh();
      setDeleteTarget(null);
      setFeedback({
        type: 'success',
        message: 'Student account deleted.',
      });
    } catch (err) {
      setFeedback({
        type: 'error',
        message:
          err instanceof ApiError ? err.message : 'Failed to delete student.',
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

      {/* Filter Toolbar */}
      <div className="bg-white border border-slate-200 rounded-xl p-4 sm:p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div className="relative flex-1 max-w-sm">
          <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search by name, roll number, or email..."
            className="w-full pl-9 pr-3 py-2 text-sm bg-white border border-slate-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-600"
          />
        </div>

        <div className="inline-flex p-1 bg-slate-100 rounded-lg self-start">
          {(['ALL', 'ACTIVE', 'SUSPENDED'] as const).map((status) => (
            <button
              key={status}
              type="button"
              onClick={() => setStatusFilter(status)}
              className={`px-3 py-1.5 text-xs font-medium rounded-md transition-colors cursor-pointer whitespace-nowrap ${
                statusFilter === status
                  ? 'bg-white text-blue-700 shadow-sm'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              {status === 'ALL'
                ? 'All Students'
                : status === 'ACTIVE'
                ? 'Active'
                : 'Suspended'}
            </button>
          ))}
        </div>
      </div>

      {/* Directory Table */}
      <div className="bg-white border border-slate-200 rounded-xl overflow-hidden">
        {filtered.length === 0 ? (
          <div className="p-12 text-center">
            <Users className="w-10 h-10 text-slate-300 mx-auto mb-3" />
            <h3 className="font-display text-base font-semibold text-slate-900">
              {students.length === 0
                ? 'No registered students yet'
                : 'No matching student records'}
            </h3>
            <p className="mt-1 text-sm text-slate-500 max-w-md mx-auto">
              Students who register via the EduConnect registration page will appear
              in this directory for account management.
            </p>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead className="bg-slate-50 text-slate-600 text-xs border-b border-slate-200">
                <tr>
                  <th className="py-3 px-5 font-medium">Student</th>
                  <th className="py-3 px-5 font-medium">Roll Number</th>
                  <th className="py-3 px-5 font-medium">Department &amp; Semester</th>
                  <th className="py-3 px-5 font-medium">Status</th>
                  <th className="py-3 px-5 font-medium">Joined</th>
                  <th className="py-3 px-5 font-medium text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {filtered.map((student) => (
                  <tr key={student.id} className="hover:bg-slate-50/70">
                    <td className="py-3.5 px-5">
                      <p className="font-semibold text-slate-900">
                        {student.fullName}
                      </p>
                      <p className="text-xs text-slate-500">{student.email}</p>
                    </td>
                    <td className="py-3.5 px-5 font-mono text-slate-700 whitespace-nowrap">
                      {student.rollNumber || '—'}
                    </td>
                    <td className="py-3.5 px-5 text-slate-700">
                      <p>{student.department || '—'}</p>
                      <p className="text-xs text-slate-500">
                        {student.semester || '—'}
                      </p>
                    </td>
                    <td className="py-3.5 px-5 whitespace-nowrap">
                      <span
                        className={`text-xs font-medium ${
                          student.status === 'ACTIVE'
                            ? 'text-emerald-700'
                            : 'text-red-700'
                        }`}
                      >
                        {student.status === 'ACTIVE' ? 'Active' : 'Suspended'}
                      </span>
                    </td>
                    <td className="py-3.5 px-5 text-xs text-slate-500 tabular-nums whitespace-nowrap">
                      {formatDate(student.createdAt)}
                    </td>
                    <td className="py-3.5 px-5 text-right whitespace-nowrap">
                      <div className="inline-flex items-center gap-1.5">
                        <button
                          type="button"
                          onClick={() => void openProfileModal(student)}
                          className="inline-flex items-center gap-1 px-2.5 py-1.5 text-xs font-medium text-blue-700 bg-blue-50 hover:bg-blue-100 rounded-md transition-colors cursor-pointer"
                        >
                          <Eye className="w-3.5 h-3.5" />
                          <span>History</span>
                        </button>
                        <button
                          type="button"
                          onClick={() => handleToggleStatus(student)}
                          title={
                            student.status === 'ACTIVE'
                              ? 'Suspend account'
                              : 'Activate account'
                          }
                          className={`inline-flex items-center gap-1 px-2.5 py-1.5 text-xs font-medium rounded-md transition-colors cursor-pointer ${
                            student.status === 'ACTIVE'
                              ? 'text-amber-700 bg-amber-50 hover:bg-amber-100'
                              : 'text-emerald-700 bg-emerald-50 hover:bg-emerald-100'
                          }`}
                        >
                          {student.status === 'ACTIVE' ? (
                            <>
                              <UserX className="w-3.5 h-3.5" />
                              <span>Suspend</span>
                            </>
                          ) : (
                            <>
                              <UserCheck className="w-3.5 h-3.5" />
                              <span>Activate</span>
                            </>
                          )}
                        </button>
                        <button
                          type="button"
                          onClick={() => openEditModal(student)}
                          aria-label={`Edit ${student.fullName}`}
                          className="p-1.5 text-slate-500 hover:text-blue-700 hover:bg-blue-50 rounded-md transition-colors cursor-pointer"
                        >
                          <Edit2 className="w-4 h-4" />
                        </button>
                        <button
                          type="button"
                          onClick={() => setDeleteTarget(student)}
                          aria-label={`Delete ${student.fullName}`}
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

      {/* Student Details & Academic History Modal */}
      <Modal
        isOpen={Boolean(profileTarget)}
        onClose={() => {
          setProfileTarget(null);
          setProfileDetail(null);
        }}
        title={profileTarget?.fullName || 'Student Academic Record'}
        subtitle={
          profileTarget
            ? `${profileTarget.rollNumber || 'No Roll'} · ${profileTarget.department || ''} · ${profileTarget.semester || ''}`
            : undefined
        }
        maxWidthClass="max-w-3xl"
      >
        {loadingProfile ? (
          <div className="py-10 text-center text-sm text-slate-500">
            Loading student academic records...
          </div>
        ) : profileDetail ? (
          <div className="space-y-6">
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 text-xs">
              <div className="p-3 bg-slate-50 border border-slate-200 rounded-lg">
                <p className="text-slate-500">Email</p>
                <p className="mt-0.5 font-medium text-slate-900 truncate">
                  {profileDetail.student.email}
                </p>
              </div>
              <div className="p-3 bg-slate-50 border border-slate-200 rounded-lg">
                <p className="text-slate-500">Account Status</p>
                <p
                  className={`mt-0.5 font-semibold ${
                    profileDetail.student.status === 'ACTIVE'
                      ? 'text-emerald-700'
                      : 'text-red-700'
                  }`}
                >
                  {profileDetail.student.status}
                </p>
              </div>
              <div className="p-3 bg-slate-50 border border-slate-200 rounded-lg">
                <p className="text-slate-500">Assignments Submitted</p>
                <p className="mt-0.5 font-mono font-bold text-slate-900">
                  {profileDetail.submissions.length}
                </p>
              </div>
              <div className="p-3 bg-slate-50 border border-slate-200 rounded-lg">
                <p className="text-slate-500">Quizzes Completed</p>
                <p className="mt-0.5 font-mono font-bold text-slate-900">
                  {profileDetail.quizResults.length}
                </p>
              </div>
            </div>

            {/* Assignment Submission History */}
            <div className="space-y-2">
              <h4 className="font-display text-sm font-semibold text-slate-900">
                Assignment Submission History
              </h4>
              {profileDetail.submissions.length === 0 ? (
                <p className="text-xs text-slate-500 p-4 border border-slate-200 rounded-lg bg-slate-50">
                  No assignment submissions recorded for this student yet.
                </p>
              ) : (
                <div className="border border-slate-200 rounded-lg overflow-hidden">
                  <table className="w-full text-left text-xs">
                    <thead className="bg-slate-50 text-slate-600 border-b border-slate-200">
                      <tr>
                        <th className="py-2.5 px-4 font-medium">Assignment</th>
                        <th className="py-2.5 px-4 font-medium">Status</th>
                        <th className="py-2.5 px-4 font-medium">Marks</th>
                        <th className="py-2.5 px-4 font-medium text-right">Submitted</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-100">
                      {profileDetail.submissions.map((sub) => (
                        <tr key={sub.id}>
                          <td className="py-2.5 px-4">
                            <p className="font-medium text-slate-900">{sub.assignmentTitle}</p>
                            <p className="text-slate-500">{sub.subjectName}</p>
                          </td>
                          <td className="py-2.5 px-4 font-medium text-slate-700">
                            {sub.status}
                          </td>
                          <td className="py-2.5 px-4 font-mono">
                            {sub.marksAwarded !== undefined ? sub.marksAwarded : '—'}
                          </td>
                          <td className="py-2.5 px-4 text-right text-slate-500 tabular-nums">
                            {formatDateTime(sub.submittedAt)}
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )}
            </div>

            {/* Quiz Results History */}
            <div className="space-y-2">
              <h4 className="font-display text-sm font-semibold text-slate-900">
                Quiz Results History
              </h4>
              {profileDetail.quizResults.length === 0 ? (
                <p className="text-xs text-slate-500 p-4 border border-slate-200 rounded-lg bg-slate-50">
                  No quiz attempts recorded for this student yet.
                </p>
              ) : (
                <div className="border border-slate-200 rounded-lg overflow-hidden">
                  <table className="w-full text-left text-xs">
                    <thead className="bg-slate-50 text-slate-600 border-b border-slate-200">
                      <tr>
                        <th className="py-2.5 px-4 font-medium">Quiz</th>
                        <th className="py-2.5 px-4 font-medium">Correct</th>
                        <th className="py-2.5 px-4 font-medium">Score</th>
                        <th className="py-2.5 px-4 font-medium text-right">Completed</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-100">
                      {profileDetail.quizResults.map((res) => (
                        <tr key={res.id}>
                          <td className="py-2.5 px-4">
                            <p className="font-medium text-slate-900">{res.quizTitle}</p>
                            <p className="text-slate-500">{res.subjectName}</p>
                          </td>
                          <td className="py-2.5 px-4 font-mono">
                            {res.correctCount}/{res.totalQuestions}
                          </td>
                          <td className="py-2.5 px-4 font-mono font-semibold text-slate-900">
                            {res.marksObtained}/{res.totalMarks} ({res.percentage}%)
                          </td>
                          <td className="py-2.5 px-4 text-right text-slate-500 tabular-nums">
                            {formatDateTime(res.submittedAt)}
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )}
            </div>
          </div>
        ) : null}
      </Modal>

      {/* Edit Student Modal */}
      <Modal
        isOpen={Boolean(editTarget)}
        onClose={() => setEditTarget(null)}
        title="Edit Student Account"
        subtitle={editTarget?.email}
        maxWidthClass="max-w-md"
      >
        <form onSubmit={handleSaveEdit} className="space-y-4">
          <div>
            <label
              htmlFor="edit-stu-name"
              className="block text-sm font-medium text-slate-700 mb-1"
            >
              Full Name
            </label>
            <input
              id="edit-stu-name"
              type="text"
              required
              value={editName}
              onChange={(e) => setEditName(e.target.value)}
              className="w-full px-3.5 py-2 text-sm border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-600"
            />
          </div>

          <div>
            <label
              htmlFor="edit-stu-dept"
              className="block text-sm font-medium text-slate-700 mb-1"
            >
              Department
            </label>
            <input
              id="edit-stu-dept"
              type="text"
              required
              value={editDept}
              onChange={(e) => setEditDept(e.target.value)}
              className="w-full px-3.5 py-2 text-sm border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-600"
            />
          </div>

          <div className="grid grid-cols-2 gap-4">
            <div>
              <label
                htmlFor="edit-stu-sem"
                className="block text-sm font-medium text-slate-700 mb-1"
              >
                Semester
              </label>
              <input
                id="edit-stu-sem"
                type="text"
                required
                value={editSemester}
                onChange={(e) => setEditSemester(e.target.value)}
                className="w-full px-3.5 py-2 text-sm border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-600"
              />
            </div>

            <div>
              <label
                htmlFor="edit-stu-status"
                className="block text-sm font-medium text-slate-700 mb-1"
              >
                Account Status
              </label>
              <select
                id="edit-stu-status"
                value={editStatus}
                onChange={(e) => setEditStatus(e.target.value as AccountStatus)}
                className="w-full px-3.5 py-2 text-sm border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-600"
              >
                <option value="ACTIVE">Active</option>
                <option value="SUSPENDED">Suspended</option>
              </select>
            </div>
          </div>

          <div className="flex items-center justify-end gap-3 pt-3 border-t border-slate-100">
            <button
              type="button"
              onClick={() => setEditTarget(null)}
              className="px-4 py-2 text-sm font-medium text-slate-700 bg-white border border-slate-200 hover:bg-slate-50 rounded-lg cursor-pointer"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={savingEdit}
              className="px-4 py-2 text-sm font-semibold text-white bg-blue-700 hover:bg-blue-800 rounded-lg cursor-pointer disabled:opacity-60"
            >
              {savingEdit ? 'Saving...' : 'Save Changes'}
            </button>
          </div>
        </form>
      </Modal>

      <ConfirmDialog
        isOpen={Boolean(deleteTarget)}
        onClose={() => setDeleteTarget(null)}
        onConfirm={handleDeleteConfirm}
        title="Delete Student Account"
        description={`Remove student account for "${deleteTarget?.fullName}" (${deleteTarget?.email})? This cannot be undone.`}
        confirmLabel="Delete Account"
        isBusy={deleting}
      />
    </div>
  );
};
