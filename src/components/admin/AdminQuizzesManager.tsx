import React, { useMemo, useState } from 'react';
import {
  CheckSquare,
  Clock,
  Edit2,
  Eye,
  Plus,
  Search,
  Trash2,
} from 'lucide-react';
import { quizService } from '../../services/quizService';
import { ApiError, Quiz, QuizQuestionInput } from '../../types/lms';
import { formatDate } from '../../utils/formatters';
import { ConfirmDialog } from '../common/ConfirmDialog';
import { FeedbackBanner } from '../common/FeedbackBanner';
import { Modal } from '../common/Modal';

interface AdminQuizzesManagerProps {
  quizzes: Quiz[];
  onRefresh: () => Promise<void>;
}

const emptyQuestion = (): QuizQuestionInput => ({
  questionText: '',
  optionA: '',
  optionB: '',
  optionC: '',
  optionD: '',
  correctOptionIndex: 0,
  marks: 1,
});

export const AdminQuizzesManager: React.FC<AdminQuizzesManagerProps> = ({
  quizzes,
  onRefresh,
}) => {
  const [search, setSearch] = useState('');
  const [isBuilderOpen, setIsBuilderOpen] = useState(false);
  const [editingQuiz, setEditingQuiz] = useState<Quiz | null>(null);
  const [previewQuiz, setPreviewQuiz] = useState<Quiz | null>(null);
  const [deleteTarget, setDeleteTarget] = useState<Quiz | null>(null);

  const [subjectName, setSubjectName] = useState('');
  const [title, setTitle] = useState('');
  const [description, setDescription] = useState('');
  const [durationMinutes, setDurationMinutes] = useState('20');
  const [totalMarks, setTotalMarks] = useState('10');
  const [autoComputeMarks, setAutoComputeMarks] = useState(true);
  const [published, setPublished] = useState(true);
  const [allowRetake, setAllowRetake] = useState(false);
  const [questions, setQuestions] = useState<QuizQuestionInput[]>([emptyQuestion()]);

  const [saving, setSaving] = useState(false);
  const [deleting, setDeleting] = useState(false);
  const [modalError, setModalError] = useState<string | null>(null);
  const [feedback, setFeedback] = useState<{
    type: 'error' | 'success';
    message: string;
  } | null>(null);

  const computedMarksSum = useMemo(
    () => questions.reduce((sum, q) => sum + (Number(q.marks) || 0), 0),
    [questions]
  );

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    if (!q) return quizzes;
    return quizzes.filter(
      (quiz) =>
        quiz.title.toLowerCase().includes(q) ||
        quiz.subjectName.toLowerCase().includes(q)
    );
  }, [quizzes, search]);

  const resetBuilder = () => {
    setEditingQuiz(null);
    setSubjectName('');
    setTitle('');
    setDescription('');
    setDurationMinutes('20');
    setTotalMarks('1');
    setAutoComputeMarks(true);
    setPublished(true);
    setAllowRetake(false);
    setQuestions([emptyQuestion()]);
    setModalError(null);
  };

  const openEditBuilder = (quiz: Quiz) => {
    setEditingQuiz(quiz);
    setSubjectName(quiz.subjectName);
    setTitle(quiz.title);
    setDescription(quiz.description);
    setDurationMinutes(String(quiz.durationMinutes));
    setTotalMarks(String(quiz.totalMarks));
    const qList =
      quiz.questions && quiz.questions.length > 0
        ? quiz.questions.map((q) => ({ ...q }))
        : [emptyQuestion()];
    const qSum = qList.reduce((acc, q) => acc + (Number(q.marks) || 0), 0);
    setAutoComputeMarks(Math.abs(qSum - quiz.totalMarks) < 0.001);
    setPublished(quiz.published);
    setAllowRetake(Boolean(quiz.allowRetake));
    setQuestions(qList);
    setModalError(null);
    setIsBuilderOpen(true);
  };

  const updateQuestion = (
    index: number,
    patch: Partial<QuizQuestionInput>
  ) => {
    setQuestions((prev) =>
      prev.map((q, idx) => (idx === index ? { ...q, ...patch } : q))
    );
  };

  const addQuestion = () => {
    setQuestions((prev) => [...prev, emptyQuestion()]);
  };

  const removeQuestion = (index: number) => {
    if (questions.length <= 1) return;
    setQuestions((prev) => prev.filter((_, idx) => idx !== index));
  };

  const handleSaveQuiz = async (e: React.FormEvent) => {
    e.preventDefault();
    setModalError(null);

    if (!subjectName.trim() || !title.trim() || !description.trim()) {
      setModalError('Subject name, quiz title, and description are required.');
      return;
    }

    const duration = Number(durationMinutes);
    if (!Number.isFinite(duration) || duration <= 0) {
      setModalError('Quiz duration must be a positive number of minutes.');
      return;
    }

    const finalTotalMarks = autoComputeMarks
      ? computedMarksSum
      : Number(totalMarks);
    if (!Number.isFinite(finalTotalMarks) || finalTotalMarks <= 0) {
      setModalError('Total marks must be greater than zero.');
      return;
    }

    for (let i = 0; i < questions.length; i += 1) {
      const q = questions[i];
      if (
        !q.questionText.trim() ||
        !q.optionA.trim() ||
        !q.optionB.trim() ||
        !q.optionC.trim() ||
        !q.optionD.trim()
      ) {
        setModalError(
          `Question ${i + 1} must include the question prompt and all four options (A–D).`
        );
        return;
      }
      if (!Number.isFinite(q.marks) || q.marks <= 0) {
        setModalError(`Question ${i + 1} must have positive marks.`);
        return;
      }
    }

    setSaving(true);
    try {
      const payload = {
        subjectName: subjectName.trim(),
        title: title.trim(),
        description: description.trim(),
        durationMinutes: duration,
        totalMarks: finalTotalMarks,
        published,
        allowRetake,
        questions: questions.map((q) => ({
          ...q,
          questionText: q.questionText.trim(),
          optionA: q.optionA.trim(),
          optionB: q.optionB.trim(),
          optionC: q.optionC.trim(),
          optionD: q.optionD.trim(),
        })),
      };

      if (editingQuiz) {
        await quizService.updateQuiz(editingQuiz.id, payload);
      } else {
        await quizService.createQuiz(payload);
      }

      await onRefresh();
      setIsBuilderOpen(false);
      resetBuilder();
      setFeedback({
        type: 'success',
        message: editingQuiz
          ? 'MCQ quiz updated successfully.'
          : 'MCQ quiz created successfully.',
      });
    } catch (err) {
      setModalError(
        err instanceof ApiError ? err.message : 'Failed to save quiz.'
      );
    } finally {
      setSaving(false);
    }
  };

  const handleTogglePublish = async (quiz: Quiz) => {
    try {
      await quizService.togglePublish(quiz.id);
      await onRefresh();
      setFeedback({
        type: 'success',
        message: quiz.published
          ? `"${quiz.title}" moved to draft.`
          : `"${quiz.title}" published for students.`,
      });
    } catch (err) {
      setFeedback({
        type: 'error',
        message:
          err instanceof ApiError ? err.message : 'Failed to update quiz status.',
      });
    }
  };

  const handleToggleRetake = async (quiz: Quiz) => {
    try {
      await quizService.toggleRetake(quiz.id);
      await onRefresh();
      setFeedback({
        type: 'success',
        message: quiz.allowRetake
          ? `"${quiz.title}" restricted to single attempt per student.`
          : `"${quiz.title}" now allows multiple attempts.`,
      });
    } catch (err) {
      setFeedback({
        type: 'error',
        message:
          err instanceof ApiError ? err.message : 'Failed to update retake setting.',
      });
    }
  };

  const handleDeleteConfirm = async () => {
    if (!deleteTarget) return;
    setDeleting(true);
    try {
      await quizService.deleteQuiz(deleteTarget.id);
      await onRefresh();
      setDeleteTarget(null);
      setFeedback({
        type: 'success',
        message: 'Quiz deleted successfully.',
      });
    } catch (err) {
      setFeedback({
        type: 'error',
        message:
          err instanceof ApiError ? err.message : 'Failed to delete quiz.',
      });
    } finally {
      setDeleting(false);
    }
  };

  const optionLabels = ['A', 'B', 'C', 'D'] as const;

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
            placeholder="Search quizzes by title or subject..."
            className="w-full pl-9 pr-3 py-2 text-sm bg-white border border-slate-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-600"
          />
        </div>

        <button
          type="button"
          onClick={() => {
            resetBuilder();
            setIsBuilderOpen(true);
          }}
          className="inline-flex items-center justify-center gap-2 px-4 py-2 text-sm font-semibold text-white bg-blue-700 hover:bg-blue-800 rounded-lg transition-colors cursor-pointer whitespace-nowrap shrink-0"
        >
          <Plus className="w-4 h-4" />
          <span>Create MCQ Quiz</span>
        </button>
      </div>

      {/* Quiz Table */}
      {filtered.length === 0 ? (
        <div className="bg-white border border-slate-200 rounded-xl p-12 text-center">
          <CheckSquare className="w-10 h-10 text-slate-300 mx-auto mb-3" />
          <h3 className="font-display text-base font-semibold text-slate-900">
            {quizzes.length === 0
              ? 'No MCQ quizzes created yet'
              : 'No quizzes match your search'}
          </h3>
          <p className="mt-1 text-sm text-slate-500 max-w-md mx-auto">
            Create timed multiple-choice assessments with automatic scoring and
            answer keys.
          </p>
          {quizzes.length === 0 && (
            <button
              type="button"
              onClick={() => {
                resetBuilder();
                setIsBuilderOpen(true);
              }}
              className="mt-4 inline-flex items-center gap-2 px-4 py-2 text-sm font-semibold text-white bg-blue-700 hover:bg-blue-800 rounded-lg cursor-pointer"
            >
              <Plus className="w-4 h-4" />
              <span>Build First Quiz</span>
            </button>
          )}
        </div>
      ) : (
        <div className="bg-white border border-slate-200 rounded-xl overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead className="bg-slate-50 text-slate-600 text-xs border-b border-slate-200">
                <tr>
                  <th className="py-3 px-5 font-medium">Quiz</th>
                  <th className="py-3 px-5 font-medium">Subject</th>
                  <th className="py-3 px-5 font-medium">Questions</th>
                  <th className="py-3 px-5 font-medium">Duration</th>
                  <th className="py-3 px-5 font-medium">Total Marks</th>
                  <th className="py-3 px-5 font-medium">Attempt Policy</th>
                  <th className="py-3 px-5 font-medium">Status</th>
                  <th className="py-3 px-5 font-medium text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {filtered.map((quiz) => (
                  <tr key={quiz.id} className="hover:bg-slate-50/70">
                    <td className="py-3.5 px-5 max-w-xs">
                      <p className="font-semibold text-slate-900">{quiz.title}</p>
                      <p className="mt-0.5 text-xs text-slate-500 line-clamp-1">
                        {quiz.description}
                      </p>
                    </td>
                    <td className="py-3.5 px-5 text-slate-700 whitespace-nowrap">
                      {quiz.subjectName}
                    </td>
                    <td className="py-3.5 px-5 font-mono tabular-nums text-slate-700">
                      {quiz.questionCount}
                    </td>
                    <td className="py-3.5 px-5 font-mono tabular-nums text-slate-700 whitespace-nowrap">
                      <span className="inline-flex items-center gap-1">
                        <Clock className="w-3.5 h-3.5 text-slate-400" />
                        {quiz.durationMinutes} min
                      </span>
                    </td>
                    <td className="py-3.5 px-5 font-mono tabular-nums text-slate-900 font-medium">
                      {quiz.totalMarks}
                    </td>
                    <td className="py-3.5 px-5 whitespace-nowrap">
                      <button
                        type="button"
                        onClick={() => handleToggleRetake(quiz)}
                        className={`text-xs font-medium cursor-pointer hover:underline ${
                          quiz.allowRetake ? 'text-blue-700' : 'text-slate-600'
                        }`}
                      >
                        {quiz.allowRetake ? 'Multiple Attempts' : 'Single Attempt'}
                      </button>
                    </td>
                    <td className="py-3.5 px-5 whitespace-nowrap">
                      <button
                        type="button"
                        onClick={() => handleTogglePublish(quiz)}
                        className={`text-xs font-medium cursor-pointer hover:underline ${
                          quiz.published ? 'text-emerald-700' : 'text-amber-700'
                        }`}
                      >
                        {quiz.published ? 'Published' : 'Draft'} ·{' '}
                        {formatDate(quiz.createdAt)}
                      </button>
                    </td>
                    <td className="py-3.5 px-5 text-right whitespace-nowrap">
                      <div className="inline-flex items-center gap-1.5">
                        <button
                          type="button"
                          onClick={() => setPreviewQuiz(quiz)}
                          className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium text-blue-700 bg-blue-50 hover:bg-blue-100 rounded-md transition-colors cursor-pointer"
                        >
                          <Eye className="w-3.5 h-3.5" />
                          <span>Questions</span>
                        </button>
                        <button
                          type="button"
                          onClick={() => openEditBuilder(quiz)}
                          aria-label={`Edit ${quiz.title}`}
                          className="p-1.5 text-slate-500 hover:text-blue-700 hover:bg-blue-50 rounded-md transition-colors cursor-pointer"
                        >
                          <Edit2 className="w-4 h-4" />
                        </button>
                        <button
                          type="button"
                          onClick={() => setDeleteTarget(quiz)}
                          aria-label={`Delete ${quiz.title}`}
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
        </div>
      )}

      {/* Quiz Builder / Edit Modal */}
      <Modal
        isOpen={isBuilderOpen}
        onClose={() => setIsBuilderOpen(false)}
        title={editingQuiz ? 'Edit MCQ Quiz' : 'Create MCQ Quiz'}
        subtitle="Configure quiz timing, attempt rules, marks, and multiple-choice questions with 4 options."
        maxWidthClass="max-w-3xl"
      >
        <form onSubmit={handleSaveQuiz} className="space-y-6">
          {modalError && (
            <FeedbackBanner
              type="error"
              message={modalError}
              onDismiss={() => setModalError(null)}
            />
          )}

          {/* Quiz Metadata */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label
                htmlFor="quiz-subject"
                className="block text-sm font-medium text-slate-700 mb-1"
              >
                Subject Name
              </label>
              <input
                id="quiz-subject"
                type="text"
                required
                value={subjectName}
                onChange={(e) => setSubjectName(e.target.value)}
                placeholder="e.g., Database Management Systems"
                className="w-full px-3.5 py-2 text-sm border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-600"
              />
            </div>

            <div>
              <label
                htmlFor="quiz-title"
                className="block text-sm font-medium text-slate-700 mb-1"
              >
                Quiz Title
              </label>
              <input
                id="quiz-title"
                type="text"
                required
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                placeholder="e.g., Midterm Quiz: SQL & Normalization"
                className="w-full px-3.5 py-2 text-sm border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-600"
              />
            </div>
          </div>

          <div>
            <label
              htmlFor="quiz-desc"
              className="block text-sm font-medium text-slate-700 mb-1"
            >
              Instructions / Description
            </label>
            <textarea
              id="quiz-desc"
              rows={2}
              required
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              placeholder="Briefly describe the syllabus and assessment rules..."
              className="w-full px-3.5 py-2 text-sm border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-600"
            />
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 items-end">
            <div>
              <label
                htmlFor="quiz-duration"
                className="block text-sm font-medium text-slate-700 mb-1"
              >
                Duration (Minutes)
              </label>
              <input
                id="quiz-duration"
                type="number"
                min={1}
                max={240}
                required
                value={durationMinutes}
                onChange={(e) => setDurationMinutes(e.target.value)}
                className="w-full px-3.5 py-2 text-sm font-mono border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-600"
              />
            </div>

            <div>
              <label
                htmlFor="quiz-marks"
                className="block text-sm font-medium text-slate-700 mb-1"
              >
                Total Marks
              </label>
              <input
                id="quiz-marks"
                type="number"
                min={1}
                max={1000}
                disabled={autoComputeMarks}
                value={autoComputeMarks ? computedMarksSum : totalMarks}
                onChange={(e) => setTotalMarks(e.target.value)}
                className="w-full px-3.5 py-2 text-sm font-mono border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-600 disabled:bg-slate-100 disabled:text-slate-600"
              />
            </div>

            <div className="flex flex-col gap-1.5 pb-1">
              <label className="inline-flex items-center gap-2 text-xs text-slate-700 cursor-pointer">
                <input
                  type="checkbox"
                  checked={autoComputeMarks}
                  onChange={(e) => setAutoComputeMarks(e.target.checked)}
                  className="rounded border-slate-300 text-blue-700 focus:ring-blue-600"
                />
                <span>Auto-sum question marks</span>
              </label>
              <label className="inline-flex items-center gap-2 text-xs text-slate-700 cursor-pointer">
                <input
                  type="checkbox"
                  checked={published}
                  onChange={(e) => setPublished(e.target.checked)}
                  className="rounded border-slate-300 text-blue-700 focus:ring-blue-600"
                />
                <span>Publish immediately to students</span>
              </label>
              <label className="inline-flex items-center gap-2 text-xs text-slate-700 cursor-pointer">
                <input
                  type="checkbox"
                  checked={allowRetake}
                  onChange={(e) => setAllowRetake(e.target.checked)}
                  className="rounded border-slate-300 text-blue-700 focus:ring-blue-600"
                />
                <span>Allow multiple student attempts</span>
              </label>
            </div>
          </div>

          {/* Questions List */}
          <div className="pt-4 border-t border-slate-200 space-y-5">
            <div className="flex items-center justify-between">
              <h3 className="font-display text-sm font-semibold text-slate-900">
                Questions ({questions.length})
              </h3>
              <button
                type="button"
                onClick={addQuestion}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold text-blue-700 bg-blue-50 hover:bg-blue-100 rounded-lg cursor-pointer"
              >
                <Plus className="w-3.5 h-3.5" />
                <span>Add Question</span>
              </button>
            </div>

            <div className="space-y-6">
              {questions.map((q, qIdx) => (
                <div
                  key={qIdx}
                  className="p-4 bg-slate-50 border border-slate-200 rounded-xl space-y-3"
                >
                  <div className="flex items-center justify-between gap-3">
                    <span className="text-xs font-semibold text-slate-700">
                      Question {qIdx + 1}
                    </span>
                    <div className="flex items-center gap-3">
                      <label className="inline-flex items-center gap-1.5 text-xs text-slate-600">
                        <span>Marks:</span>
                        <input
                          type="number"
                          min={1}
                          max={100}
                          value={q.marks}
                          onChange={(e) =>
                            updateQuestion(qIdx, {
                              marks: Math.max(1, Number(e.target.value) || 1),
                            })
                          }
                          className="w-16 px-2 py-1 text-xs font-mono bg-white border border-slate-300 rounded-md"
                        />
                      </label>
                      {questions.length > 1 && (
                        <button
                          type="button"
                          onClick={() => removeQuestion(qIdx)}
                          className="text-xs font-medium text-red-700 hover:underline cursor-pointer"
                        >
                          Remove
                        </button>
                      )}
                    </div>
                  </div>

                  <input
                    type="text"
                    required
                    value={q.questionText}
                    onChange={(e) =>
                      updateQuestion(qIdx, { questionText: e.target.value })
                    }
                    placeholder="Enter the question prompt..."
                    className="w-full px-3.5 py-2 text-sm bg-white border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-600"
                  />

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                    {(['optionA', 'optionB', 'optionC', 'optionD'] as const).map(
                      (field, optIdx) => {
                        const isCorrect = q.correctOptionIndex === optIdx;
                        return (
                          <div
                            key={field}
                            className={`flex items-center gap-2 p-2 rounded-lg border bg-white ${
                              isCorrect ? 'border-blue-600 ring-1 ring-blue-600' : 'border-slate-200'
                            }`}
                          >
                            <input
                              type="radio"
                              name={`correct-q-${qIdx}`}
                              checked={isCorrect}
                              onChange={() =>
                                updateQuestion(qIdx, {
                                  correctOptionIndex: optIdx as 0 | 1 | 2 | 3,
                                })
                              }
                              aria-label={`Mark option ${optionLabels[optIdx]} as correct`}
                              className="text-blue-700 focus:ring-blue-600 cursor-pointer shrink-0"
                            />
                            <span className="text-xs font-mono font-semibold text-slate-500 w-4 shrink-0">
                              {optionLabels[optIdx]}
                            </span>
                            <input
                              type="text"
                              required
                              value={q[field]}
                              onChange={(e) =>
                                updateQuestion(qIdx, { [field]: e.target.value })
                              }
                              placeholder={`Option ${optionLabels[optIdx]}`}
                              className="w-full text-sm focus:outline-none"
                            />
                          </div>
                        );
                      }
                    )}
                  </div>
                  <p className="text-xs text-slate-500">
                    Select the radio button next to the correct answer (currently{' '}
                    <span className="font-semibold text-blue-700">
                      Option {optionLabels[q.correctOptionIndex]}
                    </span>
                    ).
                  </p>
                </div>
              ))}
            </div>
          </div>

          <div className="flex items-center justify-end gap-3 pt-4 border-t border-slate-200">
            <button
              type="button"
              onClick={() => setIsBuilderOpen(false)}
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
                ? 'Saving Quiz...'
                : editingQuiz
                ? 'Save Quiz Changes'
                : 'Save Quiz'}
            </button>
          </div>
        </form>
      </Modal>

      {/* Preview Quiz Questions Modal */}
      <Modal
        isOpen={Boolean(previewQuiz)}
        onClose={() => setPreviewQuiz(null)}
        title={previewQuiz?.title || 'Quiz Questions'}
        subtitle={
          previewQuiz
            ? `${previewQuiz.subjectName} · ${previewQuiz.durationMinutes} min · ${previewQuiz.totalMarks} marks`
            : undefined
        }
        maxWidthClass="max-w-2xl"
      >
        <div className="space-y-4">
          {previewQuiz?.questions?.map((q, idx) => (
            <div
              key={q.id ?? idx}
              className="p-4 border border-slate-200 rounded-xl bg-slate-50/50 space-y-2"
            >
              <div className="flex items-start justify-between gap-2">
                <p className="text-sm font-semibold text-slate-900">
                  {idx + 1}. {q.questionText}
                </p>
                <span className="text-xs font-mono text-slate-500 shrink-0">
                  {q.marks} pts
                </span>
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 text-xs">
                {[q.optionA, q.optionB, q.optionC, q.optionD].map((opt, optIdx) => {
                  const isCorrect = q.correctOptionIndex === optIdx;
                  return (
                    <div
                      key={optIdx}
                      className={`px-3 py-2 rounded-lg border ${
                        isCorrect
                          ? 'bg-emerald-50 border-emerald-300 text-emerald-900 font-medium'
                          : 'bg-white border-slate-200 text-slate-700'
                      }`}
                    >
                      <span className="font-mono mr-1.5">
                        {optionLabels[optIdx]}.
                      </span>
                      {opt}
                      {isCorrect && ' (Correct)'}
                    </div>
                  );
                })}
              </div>
            </div>
          ))}
        </div>
      </Modal>

      <ConfirmDialog
        isOpen={Boolean(deleteTarget)}
        onClose={() => setDeleteTarget(null)}
        onConfirm={handleDeleteConfirm}
        title="Delete Quiz"
        description={`Delete "${deleteTarget?.title}"? Students will no longer be able to take this quiz.`}
        confirmLabel="Delete Quiz"
        isBusy={deleting}
      />
    </div>
  );
};
