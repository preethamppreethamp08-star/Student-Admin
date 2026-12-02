export type UserRole = 'ADMIN' | 'STUDENT';

export type AccountStatus = 'ACTIVE' | 'SUSPENDED';

export interface User {
  id: number;
  fullName: string;
  email: string;
  role: UserRole;
  status: AccountStatus;
  rollNumber?: string;
  adminId?: string;
  department?: string;
  semester?: string;
  createdAt: string;
}

export interface AuthResponse {
  token: string;
  tokenType: string;
  user: User;
}

export interface LoginRequest {
  email: string;
  password: string;
  expectedRole?: UserRole;
}

export interface AdminSetupStatusResponse {
  adminInitialized: boolean;
  setupKeyRequired: boolean;
  setupKeyConfigured: boolean;
}

export interface InitialAdminSetupRequest {
  fullName: string;
  email: string;
  password: string;
  setupKey: string;
}

export interface StudentRegisterRequest {
  fullName: string;
  email: string;
  password: string;
  rollNumber: string;
  department: string;
  semester: string;
}

export interface AdminRegisterRequest {
  fullName: string;
  email: string;
  adminId: string;
  department: string;
  password: string;
}

export interface StudyMaterial {
  id: number;
  subjectName: string;
  title: string;
  description: string;
  fileName: string;
  fileType: string;
  fileSize: number;
  fileId: string;
  uploadedByName: string;
  uploadedAt: string;
}

export interface Assignment {
  id: number;
  subjectName: string;
  title: string;
  description: string;
  deadline: string; // ISO string
  maxMarks: number;
  published: boolean;
  attachmentFileName?: string;
  attachmentFileType?: string;
  attachmentFileSize?: number;
  attachmentFileId?: string;
  createdByName: string;
  createdAt: string;
  submissionCount?: number;
}

export type SubmissionStatus = 'SUBMITTED' | 'LATE' | 'GRADED';

export interface AssignmentSubmission {
  id: number;
  assignmentId: number;
  assignmentTitle: string;
  subjectName: string;
  studentId: number;
  studentName: string;
  studentRollNumber: string;
  fileName: string;
  fileType: string;
  fileSize: number;
  fileId: string;
  notes?: string;
  status: SubmissionStatus;
  marksAwarded?: number;
  feedback?: string;
  submittedAt: string;
}

export interface QuizQuestionInput {
  id?: number;
  questionText: string;
  optionA: string;
  optionB: string;
  optionC: string;
  optionD: string;
  correctOptionIndex: 0 | 1 | 2 | 3;
  marks: number;
}

export interface QuizQuestionStudentView {
  id: number;
  questionText: string;
  optionA: string;
  optionB: string;
  optionC: string;
  optionD: string;
  marks: number;
}

export interface QuizQuestionReview {
  id: number;
  questionText: string;
  optionA: string;
  optionB: string;
  optionC: string;
  optionD: string;
  selectedOptionIndex: number | null;
  correctOptionIndex: 0 | 1 | 2 | 3;
  isCorrect: boolean;
  marks: number;
  marksEarned: number;
}

export interface Quiz {
  id: number;
  subjectName: string;
  title: string;
  description: string;
  durationMinutes: number;
  totalMarks: number;
  questionCount: number;
  published: boolean;
  allowRetake: boolean;
  createdByName: string;
  createdAt: string;
  questions?: QuizQuestionInput[];
}

export interface QuizStartResponse {
  quiz: Omit<Quiz, 'questions'>;
  questions: QuizQuestionStudentView[];
  remainingSeconds: number;
  startedAt: string;
}

export interface QuizAttemptSubmission {
  answers: Record<number, number>; // questionId -> optionIndex (0..3)
  timeSpentSeconds: number;
}

export interface QuizAttemptResult {
  id: number;
  quizId: number;
  quizTitle: string;
  subjectName: string;
  studentId: number;
  studentName: string;
  studentRollNumber: string;
  marksObtained: number;
  totalMarks: number;
  percentage: number;
  correctCount: number;
  totalQuestions: number;
  timeSpentSeconds: number;
  submittedAt: string;
  reviews?: QuizQuestionReview[];
}

export interface UpdateStudentRequest {
  fullName: string;
  department: string;
  semester: string;
  status: AccountStatus;
}

export interface StudentDetail {
  student: User;
  submissions: AssignmentSubmission[];
  quizResults: QuizAttemptResult[];
}

export interface ActivityItem {
  id: string;
  type: 'MATERIAL' | 'ASSIGNMENT' | 'SUBMISSION' | 'QUIZ_ATTEMPT' | 'REGISTRATION';
  title: string;
  subtitle: string;
  timestamp: string;
}

export interface AdminOverviewData {
  totalStudents: number;
  activeStudents: number;
  totalMaterials: number;
  totalAssignments: number;
  totalQuizzes: number;
  publishedQuizzes: number;
  totalSubmissions: number;
  totalQuizAttempts: number;
  recentSubmissions: AssignmentSubmission[];
  recentQuizResults: QuizAttemptResult[];
  recentActivities: ActivityItem[];
}

export class ApiError extends Error {
  status: number;
  constructor(message: string, status = 400) {
    super(message);
    this.name = 'ApiError';
    this.status = status;
  }
}
