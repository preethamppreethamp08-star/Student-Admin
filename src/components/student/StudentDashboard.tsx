import React, { useCallback, useEffect, useState } from 'react';
import {
  Award,
  BookOpen,
  CheckSquare,
  FileText,
  LayoutDashboard,
  RefreshCw,
} from 'lucide-react';
import { useAuth } from '../../context/AuthContext';
import { assignmentService } from '../../services/assignmentService';
import { materialService } from '../../services/materialService';
import { quizService } from '../../services/quizService';
import {
  ApiError,
  Assignment,
  AssignmentSubmission,
  Quiz,
  QuizAttemptResult,
  StudyMaterial,
} from '../../types/lms';
import { DashboardLayout, NavItem } from '../common/DashboardLayout';
import { FeedbackBanner } from '../common/FeedbackBanner';
import { StudentAssignmentsView } from './StudentAssignmentsView';
import { StudentMaterialsView } from './StudentMaterialsView';
import { StudentOverview } from './StudentOverview';
import { StudentQuizHistory } from './StudentQuizHistory';
import { StudentQuizRunner } from './StudentQuizRunner';

const STUDENT_NAV: NavItem[] = [
  { id: 'overview', label: 'Overview', icon: LayoutDashboard },
  { id: 'materials', label: 'Study Materials', icon: BookOpen },
  { id: 'assignments', label: 'Assignments', icon: FileText },
  { id: 'quizzes', label: 'MCQ Quizzes', icon: CheckSquare },
  { id: 'history', label: 'My Performance', icon: Award },
];

export const StudentDashboard: React.FC = () => {
  const { user, logout } = useAuth();
  const [activeTab, setActiveTab] = useState('overview');
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const [materials, setMaterials] = useState<StudyMaterial[]>([]);
  const [assignments, setAssignments] = useState<Assignment[]>([]);
  const [mySubmissions, setMySubmissions] = useState<AssignmentSubmission[]>([]);
  const [quizzes, setQuizzes] = useState<Quiz[]>([]);
  const [myQuizResults, setMyQuizResults] = useState<QuizAttemptResult[]>([]);

  const loadAll = useCallback(async () => {
    setError(null);
    try {
      const [mats, asgs, subs, qzs, res] = await Promise.all([
        materialService.listMaterials(),
        assignmentService.listAssignments(),
        assignmentService.listMySubmissions(),
        quizService.listQuizzes(),
        quizService.listMyResults(),
      ]);
      setMaterials(mats);
      setAssignments(asgs);
      setMySubmissions(subs);
      setQuizzes(qzs);
      setMyQuizResults(res);
    } catch (err) {
      setError(
        err instanceof ApiError
          ? err.message
          : 'Failed to load student coursework.'
      );
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void loadAll();
  }, [loadAll]);

  if (!user || user.role !== 'STUDENT') {
    return null;
  }

  return (
    <DashboardLayout
      user={user}
      portalLabel="Student Portal"
      navItems={STUDENT_NAV}
      activeTab={activeTab}
      onSelectTab={setActiveTab}
      onLogout={logout}
      headerAction={
        <button
          type="button"
          onClick={() => void loadAll()}
          className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium text-slate-700 bg-white border border-slate-200 hover:bg-slate-50 rounded-lg transition-colors cursor-pointer whitespace-nowrap"
        >
          <RefreshCw className="w-3.5 h-3.5" />
          <span>Refresh</span>
        </button>
      }
    >
      {error && (
        <div className="mb-6">
          <FeedbackBanner
            type="error"
            message={error}
            onDismiss={() => setError(null)}
          />
        </div>
      )}

      {loading ? (
        <div className="space-y-4">
          <div className="h-28 bg-white border border-slate-200 rounded-xl animate-pulse" />
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5">
            {[1, 2, 3, 4].map((i) => (
              <div
                key={i}
                className="h-28 bg-white border border-slate-200 rounded-xl animate-pulse"
              />
            ))}
          </div>
        </div>
      ) : (
        <>
          {activeTab === 'overview' && (
            <StudentOverview
              user={user}
              materials={materials}
              assignments={assignments}
              mySubmissions={mySubmissions}
              quizzes={quizzes}
              myQuizResults={myQuizResults}
              onNavigate={setActiveTab}
            />
          )}

          {activeTab === 'materials' && (
            <StudentMaterialsView materials={materials} />
          )}

          {activeTab === 'assignments' && (
            <StudentAssignmentsView
              assignments={assignments}
              mySubmissions={mySubmissions}
              onRefresh={loadAll}
            />
          )}

          {activeTab === 'quizzes' && (
            <StudentQuizRunner
              quizzes={quizzes}
              myResults={myQuizResults}
              onQuizCompleted={loadAll}
            />
          )}

          {activeTab === 'history' && (
            <StudentQuizHistory
              results={myQuizResults}
              assignments={assignments}
              mySubmissions={mySubmissions}
              quizzes={quizzes}
            />
          )}
        </>
      )}
    </DashboardLayout>
  );
};
