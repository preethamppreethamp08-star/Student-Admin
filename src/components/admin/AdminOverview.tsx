import React from 'react';
import {
  Activity,
  BookOpen,
  CheckSquare,
  FileText,
  Plus,
  Users,
} from 'lucide-react';
import {
  ActivityItem,
  Assignment,
  AssignmentSubmission,
  Quiz,
  QuizAttemptResult,
  StudyMaterial,
  User,
} from '../../types/lms';
import { formatDateTime } from '../../utils/formatters';

interface AdminOverviewProps {
  students: User[];
  materials: StudyMaterial[];
  assignments: Assignment[];
  quizzes: Quiz[];
  submissions: AssignmentSubmission[];
  quizResults: QuizAttemptResult[];
  recentActivities: ActivityItem[];
  onNavigate: (tab: string) => void;
}

export const AdminOverview: React.FC<AdminOverviewProps> = ({
  students,
  materials,
  assignments,
  quizzes,
  submissions,
  quizResults,
  recentActivities,
  onNavigate,
}) => {
  const activeStudents = students.filter((s) => s.status === 'ACTIVE').length;
  const publishedQuizzes = quizzes.filter((q) => q.published).length;

  return (
    <div className="space-y-8">
      {/* KPI Metric Strip */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5">
        <div className="p-5 bg-white border border-slate-200 rounded-xl">
          <div className="flex items-center justify-between text-slate-500 text-sm">
            <span>Registered Students</span>
            <Users className="w-4 h-4 text-blue-700" />
          </div>
          <p className="mt-2 font-display text-3xl font-bold text-slate-900 tabular-nums">
            {students.length}
          </p>
          <p className="mt-1 text-xs text-slate-500 tabular-nums">
            {activeStudents} active · {students.length - activeStudents} suspended
          </p>
        </div>

        <div className="p-5 bg-white border border-slate-200 rounded-xl">
          <div className="flex items-center justify-between text-slate-500 text-sm">
            <span>Study Materials</span>
            <BookOpen className="w-4 h-4 text-blue-700" />
          </div>
          <p className="mt-2 font-display text-3xl font-bold text-slate-900 tabular-nums">
            {materials.length}
          </p>
          <p className="mt-1 text-xs text-slate-500">PDF, PPT, DOC &amp; DOCX files</p>
        </div>

        <div className="p-5 bg-white border border-slate-200 rounded-xl">
          <div className="flex items-center justify-between text-slate-500 text-sm">
            <span>Assignments</span>
            <FileText className="w-4 h-4 text-blue-700" />
          </div>
          <p className="mt-2 font-display text-3xl font-bold text-slate-900 tabular-nums">
            {assignments.length}
          </p>
          <p className="mt-1 text-xs text-slate-500 tabular-nums">
            {submissions.length} student submissions
          </p>
        </div>

        <div className="p-5 bg-white border border-slate-200 rounded-xl">
          <div className="flex items-center justify-between text-slate-500 text-sm">
            <span>MCQ Quizzes</span>
            <CheckSquare className="w-4 h-4 text-blue-700" />
          </div>
          <p className="mt-2 font-display text-3xl font-bold text-slate-900 tabular-nums">
            {quizzes.length}
          </p>
          <p className="mt-1 text-xs text-slate-500 tabular-nums">
            {publishedQuizzes} published · {quizResults.length} attempts
          </p>
        </div>
      </div>

      {/* Quick Actions */}
      <div className="bg-white border border-slate-200 rounded-xl p-6">
        <h2 className="font-display text-base font-semibold text-slate-900">
          Quick Administrative Actions
        </h2>
        <p className="mt-1 text-sm text-slate-500">
          Jump directly to publishing coursework or reviewing student work.
        </p>
        <div className="mt-4 flex flex-wrap gap-3">
          <button
            type="button"
            onClick={() => onNavigate('materials')}
            className="inline-flex items-center gap-2 px-4 py-2 text-sm font-medium text-white bg-blue-700 hover:bg-blue-800 rounded-lg transition-colors cursor-pointer whitespace-nowrap"
          >
            <Plus className="w-4 h-4" />
            <span>Upload Study Material</span>
          </button>
          <button
            type="button"
            onClick={() => onNavigate('assignments')}
            className="inline-flex items-center gap-2 px-4 py-2 text-sm font-medium text-slate-700 bg-white border border-slate-200 hover:bg-slate-50 rounded-lg transition-colors cursor-pointer whitespace-nowrap"
          >
            <Plus className="w-4 h-4" />
            <span>Create Assignment</span>
          </button>
          <button
            type="button"
            onClick={() => onNavigate('quizzes')}
            className="inline-flex items-center gap-2 px-4 py-2 text-sm font-medium text-slate-700 bg-white border border-slate-200 hover:bg-slate-50 rounded-lg transition-colors cursor-pointer whitespace-nowrap"
          >
            <Plus className="w-4 h-4" />
            <span>Create MCQ Quiz</span>
          </button>
          <button
            type="button"
            onClick={() => onNavigate('results')}
            className="inline-flex items-center gap-2 px-4 py-2 text-sm font-medium text-slate-700 bg-white border border-slate-200 hover:bg-slate-50 rounded-lg transition-colors cursor-pointer whitespace-nowrap"
          >
            <span>Review Submissions &amp; Scores</span>
          </button>
        </div>
      </div>

      {/* Recent Submissions & Quiz Results */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Recent Submissions */}
        <div className="bg-white border border-slate-200 rounded-xl overflow-hidden">
          <div className="px-6 py-4 border-b border-slate-200 flex items-center justify-between">
            <h3 className="font-display text-base font-semibold text-slate-900">
              Recent Assignment Submissions
            </h3>
            <button
              type="button"
              onClick={() => onNavigate('results')}
              className="text-xs font-medium text-blue-700 hover:underline cursor-pointer"
            >
              View All
            </button>
          </div>
          {submissions.length === 0 ? (
            <div className="p-8 text-center text-sm text-slate-500">
              No student assignment submissions yet.
            </div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-left text-sm">
                <thead className="bg-slate-50 text-slate-500 text-xs border-b border-slate-200">
                  <tr>
                    <th className="py-2.5 px-4 font-medium">Student</th>
                    <th className="py-2.5 px-4 font-medium">Assignment</th>
                    <th className="py-2.5 px-4 font-medium">Submitted</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {submissions.slice(0, 5).map((sub) => (
                    <tr key={sub.id} className="hover:bg-slate-50/70">
                      <td className="py-3 px-4">
                        <p className="font-medium text-slate-900">{sub.studentName}</p>
                        <p className="text-xs font-mono text-slate-500">
                          {sub.studentRollNumber}
                        </p>
                      </td>
                      <td className="py-3 px-4 text-slate-700 max-w-[180px] truncate">
                        {sub.assignmentTitle}
                      </td>
                      <td className="py-3 px-4 text-xs text-slate-500 tabular-nums whitespace-nowrap">
                        {formatDateTime(sub.submittedAt)}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>

        {/* Recent Quiz Attempts */}
        <div className="bg-white border border-slate-200 rounded-xl overflow-hidden">
          <div className="px-6 py-4 border-b border-slate-200 flex items-center justify-between">
            <h3 className="font-display text-base font-semibold text-slate-900">
              Recent Quiz Results
            </h3>
            <button
              type="button"
              onClick={() => onNavigate('results')}
              className="text-xs font-medium text-blue-700 hover:underline cursor-pointer"
            >
              View All
            </button>
          </div>
          {quizResults.length === 0 ? (
            <div className="p-8 text-center text-sm text-slate-500">
              No quiz attempts recorded yet.
            </div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-left text-sm">
                <thead className="bg-slate-50 text-slate-500 text-xs border-b border-slate-200">
                  <tr>
                    <th className="py-2.5 px-4 font-medium">Student</th>
                    <th className="py-2.5 px-4 font-medium">Quiz</th>
                    <th className="py-2.5 px-4 font-medium text-right">Score</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {quizResults.slice(0, 5).map((res) => (
                    <tr key={res.id} className="hover:bg-slate-50/70">
                      <td className="py-3 px-4">
                        <p className="font-medium text-slate-900">{res.studentName}</p>
                        <p className="text-xs font-mono text-slate-500">
                          {res.studentRollNumber}
                        </p>
                      </td>
                      <td className="py-3 px-4 text-slate-700 max-w-[180px] truncate">
                        {res.quizTitle}
                      </td>
                      <td className="py-3 px-4 text-right font-mono tabular-nums whitespace-nowrap">
                        <span className="font-semibold text-slate-900">
                          {res.marksObtained}/{res.totalMarks}
                        </span>
                        <span className="ml-1.5 text-xs text-slate-500">
                          ({res.percentage}%)
                        </span>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>
      </div>

      {/* Unified Recent Activity Feed */}
      <div className="bg-white border border-slate-200 rounded-xl overflow-hidden">
        <div className="px-6 py-4 border-b border-slate-200 flex items-center gap-2">
          <Activity className="w-4 h-4 text-blue-700" />
          <h3 className="font-display text-base font-semibold text-slate-900">
            Recent Portal Activity
          </h3>
        </div>
        {recentActivities.length === 0 ? (
          <div className="p-8 text-center text-sm text-slate-500">
            Activity across materials, assignments, quizzes, and student accounts will appear here.
          </div>
        ) : (
          <div className="divide-y divide-slate-100">
            {recentActivities.map((act) => (
              <div
                key={act.id}
                className="px-6 py-3.5 flex flex-col sm:flex-row sm:items-center justify-between gap-2 hover:bg-slate-50/70"
              >
                <div>
                  <p className="text-sm font-medium text-slate-900">{act.title}</p>
                  <p className="text-xs text-slate-500">{act.subtitle}</p>
                </div>
                <span className="text-xs text-slate-400 tabular-nums whitespace-nowrap">
                  {formatDateTime(act.timestamp)}
                </span>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
};
