import React, { useMemo } from 'react';
import {
  Activity,
  ArrowRight,
  Award,
  BookOpen,
  CheckSquare,
  FileText,
} from 'lucide-react';
import {
  Assignment,
  AssignmentSubmission,
  Quiz,
  QuizAttemptResult,
  StudyMaterial,
  User,
} from '../../types/lms';
import { formatDateTime } from '../../utils/formatters';

interface StudentOverviewProps {
  user: User;
  materials: StudyMaterial[];
  assignments: Assignment[];
  mySubmissions: AssignmentSubmission[];
  quizzes: Quiz[];
  myQuizResults: QuizAttemptResult[];
  onNavigate: (tab: string) => void;
}

export const StudentOverview: React.FC<StudentOverviewProps> = ({
  user,
  materials,
  assignments,
  mySubmissions,
  quizzes,
  myQuizResults,
  onNavigate,
}) => {
  const submittedIds = new Set(mySubmissions.map((s) => s.assignmentId));
  const pendingAssignments = assignments.filter((a) => !submittedIds.has(a.id));

  const attemptedQuizIds = new Set(myQuizResults.map((r) => r.quizId));
  const upcomingQuizzes = quizzes.filter(
    (q) => !attemptedQuizIds.has(q.id) || q.allowRetake
  );

  const averageQuizPct =
    myQuizResults.length > 0
      ? Math.round(
          (myQuizResults.reduce((sum, r) => sum + r.percentage, 0) /
            myQuizResults.length) *
            10
        ) / 10
      : null;

  const recentActivities = useMemo(() => {
    const items: { id: string; title: string; subtitle: string; timestamp: string }[] = [];

    mySubmissions.slice(0, 4).forEach((s) => {
      items.push({
        id: `sub-${s.id}`,
        title: `Submitted assignment: ${s.assignmentTitle}`,
        subtitle:
          s.status === 'GRADED'
            ? `${s.subjectName} · Graded (${s.marksAwarded ?? 0} marks)`
            : `${s.subjectName} · ${s.status === 'LATE' ? 'Submitted Late' : 'Submitted On Time'}`,
        timestamp: s.submittedAt,
      });
    });

    myQuizResults.slice(0, 4).forEach((r) => {
      items.push({
        id: `quiz-${r.id}`,
        title: `Completed quiz: ${r.quizTitle}`,
        subtitle: `${r.subjectName} · Score ${r.marksObtained}/${r.totalMarks} (${r.percentage}%)`,
        timestamp: r.submittedAt,
      });
    });

    materials.slice(0, 3).forEach((m) => {
      items.push({
        id: `mat-${m.id}`,
        title: `New study material: ${m.title}`,
        subtitle: `${m.subjectName} · ${m.fileName}`,
        timestamp: m.uploadedAt,
      });
    });

    return items
      .sort((a, b) => new Date(b.timestamp).getTime() - new Date(a.timestamp).getTime())
      .slice(0, 6);
  }, [mySubmissions, myQuizResults, materials]);

  return (
    <div className="space-y-8">
      {/* Student Profile Summary */}
      <div className="bg-white border border-slate-200 rounded-xl p-6 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <p className="text-xs font-medium text-blue-700">Student Academic Profile</p>
          <h2 className="mt-1 font-display text-xl font-bold text-slate-900">
            Welcome back, {user.fullName}
          </h2>
          <p className="mt-1 text-sm text-slate-600">
            <span className="font-mono">{user.rollNumber}</span>
            <span aria-hidden="true"> · </span>
            <span>{user.department}</span>
            <span aria-hidden="true"> · </span>
            <span>{user.semester}</span>
          </p>
        </div>
        <div className="flex flex-wrap gap-2.5">
          <button
            type="button"
            onClick={() => onNavigate('assignments')}
            className="inline-flex items-center gap-1.5 px-4 py-2 text-sm font-semibold text-white bg-blue-700 hover:bg-blue-800 rounded-lg cursor-pointer whitespace-nowrap"
          >
            <span>View Assignments</span>
            <ArrowRight className="w-4 h-4" />
          </button>
          <button
            type="button"
            onClick={() => onNavigate('quizzes')}
            className="px-4 py-2 text-sm font-medium text-slate-700 bg-white border border-slate-200 hover:bg-slate-50 rounded-lg cursor-pointer whitespace-nowrap"
          >
            Take a Quiz
          </button>
        </div>
      </div>

      {/* KPI Strip */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5">
        <div className="p-5 bg-white border border-slate-200 rounded-xl">
          <div className="flex items-center justify-between text-slate-500 text-sm">
            <span>Study Materials</span>
            <BookOpen className="w-4 h-4 text-blue-700" />
          </div>
          <p className="mt-2 font-display text-3xl font-bold text-slate-900 tabular-nums">
            {materials.length}
          </p>
          <p className="mt-1 text-xs text-slate-500">Available for download</p>
        </div>

        <div className="p-5 bg-white border border-slate-200 rounded-xl">
          <div className="flex items-center justify-between text-slate-500 text-sm">
            <span>Pending Assignments</span>
            <FileText className="w-4 h-4 text-blue-700" />
          </div>
          <p className="mt-2 font-display text-3xl font-bold text-slate-900 tabular-nums">
            {pendingAssignments.length}
          </p>
          <p className="mt-1 text-xs text-slate-500 tabular-nums">
            {mySubmissions.length} submitted of {assignments.length}
          </p>
        </div>

        <div className="p-5 bg-white border border-slate-200 rounded-xl">
          <div className="flex items-center justify-between text-slate-500 text-sm">
            <span>Upcoming Quizzes</span>
            <CheckSquare className="w-4 h-4 text-blue-700" />
          </div>
          <p className="mt-2 font-display text-3xl font-bold text-slate-900 tabular-nums">
            {upcomingQuizzes.length}
          </p>
          <p className="mt-1 text-xs text-slate-500 tabular-nums">
            {myQuizResults.length} attempts completed
          </p>
        </div>

        <div className="p-5 bg-white border border-slate-200 rounded-xl">
          <div className="flex items-center justify-between text-slate-500 text-sm">
            <span>Quiz Average</span>
            <Award className="w-4 h-4 text-blue-700" />
          </div>
          <p className="mt-2 font-display text-3xl font-bold text-slate-900 tabular-nums">
            {averageQuizPct !== null ? `${averageQuizPct}%` : '—'}
          </p>
          <p className="mt-1 text-xs text-slate-500">
            {myQuizResults.length > 0
              ? 'Across attempted quizzes'
              : 'No quiz attempts yet'}
          </p>
        </div>
      </div>

      {/* Pending Assignments & Upcoming Quizzes */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <div className="bg-white border border-slate-200 rounded-xl overflow-hidden">
          <div className="px-6 py-4 border-b border-slate-200 flex items-center justify-between">
            <h3 className="font-display text-base font-semibold text-slate-900">
              Pending Assignments
            </h3>
            <button
              type="button"
              onClick={() => onNavigate('assignments')}
              className="text-xs font-medium text-blue-700 hover:underline cursor-pointer"
            >
              View All
            </button>
          </div>
          {pendingAssignments.length === 0 ? (
            <div className="p-8 text-center text-sm text-slate-500">
              {assignments.length === 0
                ? 'No assignments have been posted yet.'
                : 'You have submitted all available assignments.'}
            </div>
          ) : (
            <div className="divide-y divide-slate-100">
              {pendingAssignments.slice(0, 5).map((asg) => (
                <div
                  key={asg.id}
                  className="px-6 py-3.5 flex items-center justify-between gap-4 hover:bg-slate-50/70"
                >
                  <div className="min-w-0">
                    <p className="font-medium text-slate-900 truncate">
                      {asg.title}
                    </p>
                    <p className="text-xs text-slate-500">{asg.subjectName}</p>
                  </div>
                  <span className="text-xs font-mono text-amber-700 tabular-nums whitespace-nowrap shrink-0">
                    Due {formatDateTime(asg.deadline)}
                  </span>
                </div>
              ))}
            </div>
          )}
        </div>

        <div className="bg-white border border-slate-200 rounded-xl overflow-hidden">
          <div className="px-6 py-4 border-b border-slate-200 flex items-center justify-between">
            <h3 className="font-display text-base font-semibold text-slate-900">
              Upcoming Quizzes
            </h3>
            <button
              type="button"
              onClick={() => onNavigate('quizzes')}
              className="text-xs font-medium text-blue-700 hover:underline cursor-pointer"
            >
              Open Quizzes
            </button>
          </div>
          {upcomingQuizzes.length === 0 ? (
            <div className="p-8 text-center text-sm text-slate-500">
              All published quizzes have been completed.
            </div>
          ) : (
            <div className="divide-y divide-slate-100">
              {upcomingQuizzes.slice(0, 5).map((q) => (
                <div
                  key={q.id}
                  className="px-6 py-3.5 flex items-center justify-between gap-4 hover:bg-slate-50/70"
                >
                  <div className="min-w-0">
                    <p className="font-medium text-slate-900 truncate">{q.title}</p>
                    <p className="text-xs text-slate-500">{q.subjectName}</p>
                  </div>
                  <span className="text-xs font-mono text-blue-700 tabular-nums whitespace-nowrap shrink-0">
                    {q.durationMinutes} min · {q.totalMarks} marks
                  </span>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>

      {/* Recent Quiz Results & Recent Activities */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <div className="bg-white border border-slate-200 rounded-xl overflow-hidden">
          <div className="px-6 py-4 border-b border-slate-200 flex items-center justify-between">
            <h3 className="font-display text-base font-semibold text-slate-900">
              Recent Quiz Results
            </h3>
            <button
              type="button"
              onClick={() => onNavigate('history')}
              className="text-xs font-medium text-blue-700 hover:underline cursor-pointer"
            >
              My Performance
            </button>
          </div>
          {myQuizResults.length === 0 ? (
            <div className="p-8 text-center text-sm text-slate-500">
              No quiz attempts recorded yet. Open MCQ Quizzes to begin.
            </div>
          ) : (
            <div className="divide-y divide-slate-100">
              {myQuizResults.slice(0, 5).map((res) => (
                <div
                  key={res.id}
                  className="px-6 py-3.5 flex items-center justify-between gap-4 hover:bg-slate-50/70"
                >
                  <div className="min-w-0">
                    <p className="font-medium text-slate-900 truncate">
                      {res.quizTitle}
                    </p>
                    <p className="text-xs text-slate-500">{res.subjectName}</p>
                  </div>
                  <div className="text-right font-mono tabular-nums whitespace-nowrap shrink-0">
                    <span className="text-sm font-semibold text-slate-900">
                      {res.marksObtained}/{res.totalMarks}
                    </span>
                    <span className="ml-1.5 text-xs text-blue-700">
                      ({res.percentage}%)
                    </span>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>

        <div className="bg-white border border-slate-200 rounded-xl overflow-hidden">
          <div className="px-6 py-4 border-b border-slate-200 flex items-center gap-2">
            <Activity className="w-4 h-4 text-blue-700" />
            <h3 className="font-display text-base font-semibold text-slate-900">
              Recent Activities
            </h3>
          </div>
          {recentActivities.length === 0 ? (
            <div className="p-8 text-center text-sm text-slate-500">
              Your coursework updates and academic activities will appear here.
            </div>
          ) : (
            <div className="divide-y divide-slate-100">
              {recentActivities.map((act) => (
                <div
                  key={act.id}
                  className="px-6 py-3.5 flex items-center justify-between gap-4 hover:bg-slate-50/70"
                >
                  <div className="min-w-0">
                    <p className="text-sm font-medium text-slate-900 truncate">
                      {act.title}
                    </p>
                    <p className="text-xs text-slate-500 truncate">{act.subtitle}</p>
                  </div>
                  <span className="text-xs text-slate-400 tabular-nums whitespace-nowrap shrink-0">
                    {formatDateTime(act.timestamp)}
                  </span>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
