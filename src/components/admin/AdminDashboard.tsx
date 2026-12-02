import React, { useCallback, useEffect, useState } from 'react';
import {
  BarChart3,
  BookOpen,
  CheckSquare,
  FileText,
  LayoutDashboard,
  RefreshCw,
  Users,
} from 'lucide-react';
import { useAuth } from '../../context/AuthContext';
import { adminService } from '../../services/adminService';
import { assignmentService } from '../../services/assignmentService';
import { materialService } from '../../services/materialService';
import { quizService } from '../../services/quizService';
import { studentService } from '../../services/studentService';
import {
  ActivityItem,
  ApiError,
  Assignment,
  AssignmentSubmission,
  Quiz,
  QuizAttemptResult,
  StudyMaterial,
  User,
} from '../../types/lms';
import { DashboardLayout, NavItem } from '../common/DashboardLayout';
import { FeedbackBanner } from '../common/FeedbackBanner';
import { AdminAssignmentsManager } from './AdminAssignmentsManager';
import { AdminMaterialsManager } from './AdminMaterialsManager';
import { AdminOverview } from './AdminOverview';
import { AdminQuizzesManager } from './AdminQuizzesManager';
import { AdminStudentsManager } from './AdminStudentsManager';
import { AdminSubmissionsAndResults } from './AdminSubmissionsAndResults';

const ADMIN_NAV: NavItem[] = [
  { id: 'overview', label: 'Overview', icon: LayoutDashboard },
  { id: 'materials', label: 'Study Materials', icon: BookOpen },
  { id: 'assignments', label: 'Assignments', icon: FileText },
  { id: 'quizzes', label: 'MCQ Quizzes', icon: CheckSquare },
  { id: 'results', label: 'Submissions & Grades', icon: BarChart3 },
  { id: 'students', label: 'Student Accounts', icon: Users },
];

export const AdminDashboard: React.FC = () => {
  const { user, logout } = useAuth();
  const [activeTab, setActiveTab] = useState('overview');
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const [materials, setMaterials] = useState<StudyMaterial[]>([]);
  const [assignments, setAssignments] = useState<Assignment[]>([]);
  const [submissions, setSubmissions] = useState<AssignmentSubmission[]>([]);
  const [quizzes, setQuizzes] = useState<Quiz[]>([]);
  const [quizResults, setQuizResults] = useState<QuizAttemptResult[]>([]);
  const [students, setStudents] = useState<User[]>([]);
  const [recentActivities, setRecentActivities] = useState<ActivityItem[]>([]);

  const loadAll = useCallback(async () => {
    setError(null);
    try {
      const [mats, asgs, subs, qzs, res, stus, overview] = await Promise.all([
        materialService.listMaterials(),
        assignmentService.listAssignments(),
        assignmentService.listAllSubmissions(),
        quizService.listQuizzes(),
        quizService.listAllResults(),
        studentService.listStudents(),
        adminService.getOverview(),
      ]);
      setMaterials(mats);
      setAssignments(asgs);
      setSubmissions(subs);
      setQuizzes(qzs);
      setQuizResults(res);
      setStudents(stus);
      setRecentActivities(overview.recentActivities || []);
    } catch (err) {
      setError(
        err instanceof ApiError
          ? err.message
          : 'Failed to load administrative records.'
      );
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void loadAll();
  }, [loadAll]);

  if (!user || user.role !== 'ADMIN') {
    return null;
  }

  return (
    <DashboardLayout
      user={user}
      portalLabel="Admin Portal"
      navItems={ADMIN_NAV}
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
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5">
            {[1, 2, 3, 4].map((i) => (
              <div
                key={i}
                className="h-28 bg-white border border-slate-200 rounded-xl animate-pulse"
              />
            ))}
          </div>
          <div className="h-64 bg-white border border-slate-200 rounded-xl animate-pulse" />
        </div>
      ) : (
        <>
          {activeTab === 'overview' && (
            <AdminOverview
              students={students}
              materials={materials}
              assignments={assignments}
              quizzes={quizzes}
              submissions={submissions}
              quizResults={quizResults}
              recentActivities={recentActivities}
              onNavigate={setActiveTab}
            />
          )}

          {activeTab === 'materials' && (
            <AdminMaterialsManager materials={materials} onRefresh={loadAll} />
          )}

          {activeTab === 'assignments' && (
            <AdminAssignmentsManager
              assignments={assignments}
              onRefresh={loadAll}
              onViewSubmissions={() => setActiveTab('results')}
            />
          )}

          {activeTab === 'quizzes' && (
            <AdminQuizzesManager quizzes={quizzes} onRefresh={loadAll} />
          )}

          {activeTab === 'results' && (
            <AdminSubmissionsAndResults
              assignments={assignments}
              submissions={submissions}
              quizzes={quizzes}
              quizResults={quizResults}
              onRefresh={loadAll}
            />
          )}

          {activeTab === 'students' && (
            <AdminStudentsManager students={students} onRefresh={loadAll} />
          )}
        </>
      )}
    </DashboardLayout>
  );
};
