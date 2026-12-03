import React, { useState } from 'react';
import {
  ArrowRight,
  BookOpen,
  CheckSquare,
  FileText,
  GraduationCap,
  ShieldCheck,
  Users,
} from 'lucide-react';
import { BrandMark } from '../common/BrandMark';
import campusHeroImage from '../../assets/images/educonnect_campus_hero_1796222249799.jpg';

interface LandingPageProps {
  onOpenStudentLogin: () => void;
  onOpenAdminLogin: () => void;
  onOpenRegister: () => void;
}

const HERO_IMAGE_PATH = campusHeroImage;

export const LandingPage: React.FC<LandingPageProps> = ({
  onOpenStudentLogin,
  onOpenAdminLogin,
  onOpenRegister,
}) => {
  const [heroImgFailed, setHeroImgFailed] = useState(false);

  return (
    <div className="min-h-screen bg-white text-slate-900 flex flex-col">
      {/* Top Bar: 3-Zone Contract */}
      <header className="sticky top-0 z-30 bg-white/95 backdrop-blur-sm border-b border-slate-200">
        <div className="max-w-7xl mx-auto px-4 sm:px-8 h-16 flex items-center justify-between gap-8">
          <BrandMark />

          <nav
            className="hidden md:flex items-center gap-7 text-sm font-medium text-slate-600"
            aria-label="Primary navigation"
          >
            <a
              href="#overview"
              className="hover:text-blue-700 transition-colors whitespace-nowrap shrink-0"
            >
              Overview
            </a>
            <a
              href="#capabilities"
              className="hover:text-blue-700 transition-colors whitespace-nowrap shrink-0"
            >
              Capabilities
            </a>
            <a
              href="#portals"
              className="hover:text-blue-700 transition-colors whitespace-nowrap shrink-0"
            >
              Portals
            </a>
            <a
              href="#architecture"
              className="hover:text-blue-700 transition-colors whitespace-nowrap shrink-0"
            >
              Architecture
            </a>
          </nav>

          <div className="flex items-center shrink-0">
            <button
              type="button"
              onClick={onOpenStudentLogin}
              className="px-4 py-2 text-sm font-semibold text-white bg-blue-700 hover:bg-blue-800 rounded-lg transition-colors cursor-pointer whitespace-nowrap shrink-0"
            >
              Student Login
            </button>
          </div>
        </div>
      </header>

      {/* Hero Section */}
      <main className="flex-1">
        <section id="overview" className="border-b border-slate-200 bg-slate-50/60">
          <div className="max-w-7xl mx-auto px-4 sm:px-8 py-14 lg:py-20">
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 lg:gap-12 items-stretch">
              <div className="lg:col-span-6 flex flex-col justify-center">
                <p className="text-sm font-medium text-blue-700 mb-3">
                  College Learning Management System
                </p>
                <h1 className="font-display text-4xl sm:text-5xl font-bold tracking-tight text-slate-900 leading-[1.12] [text-wrap:balance]">
                  Welcome to EduConnect Academic Portal
                </h1>
                <p className="mt-5 text-base sm:text-lg text-slate-600 leading-relaxed max-w-xl">
                  A unified college learning platform built for faculty and students.
                  Distribute lecture notes, manage course assignments with deadline
                  tracking, conduct timed MCQ quizzes with instant grading, and monitor
                  academic progress in one organized workspace.
                </p>

                <div className="mt-8 flex flex-wrap items-center gap-3">
                  <button
                    type="button"
                    onClick={onOpenStudentLogin}
                    className="inline-flex items-center gap-2 px-5 py-2.5 text-sm font-semibold text-white bg-blue-700 hover:bg-blue-800 rounded-lg transition-colors cursor-pointer whitespace-nowrap shrink-0"
                  >
                    <span>Student Login</span>
                    <ArrowRight className="w-4 h-4" />
                  </button>
                  <button
                    type="button"
                    onClick={onOpenRegister}
                    className="inline-flex items-center gap-2 px-5 py-2.5 text-sm font-semibold text-blue-700 bg-white border border-blue-200 hover:border-blue-400 hover:bg-blue-50/60 rounded-lg transition-colors cursor-pointer whitespace-nowrap shrink-0"
                  >
                    <GraduationCap className="w-4 h-4" />
                    <span>Student Registration</span>
                  </button>
                  <button
                    type="button"
                    onClick={onOpenAdminLogin}
                    className="inline-flex items-center gap-2 px-4 py-2.5 text-sm font-semibold text-slate-700 bg-white border border-slate-200 hover:bg-slate-100 rounded-lg transition-colors cursor-pointer whitespace-nowrap shrink-0"
                  >
                    <ShieldCheck className="w-4 h-4" />
                    <span>Admin Login</span>
                  </button>
                </div>

                <div className="mt-8 pt-6 border-t border-slate-200 flex flex-wrap items-center gap-x-6 gap-y-2 text-sm text-slate-500">
                  <span>Role-Based Access Control</span>
                  <span aria-hidden="true">·</span>
                  <span>PDF, PPT &amp; DOCX Materials</span>
                  <span aria-hidden="true">·</span>
                  <span>Timed MCQ Assessments</span>
                </div>
              </div>

              <div className="lg:col-span-6 flex">
                <div className="w-full rounded-xl overflow-hidden border border-slate-200 bg-gradient-to-br from-blue-50 via-white to-slate-100 min-h-[280px] lg:min-h-[400px] relative">
                  {!heroImgFailed ? (
                    <img
                      src={HERO_IMAGE_PATH}
                      alt="College students studying inside a modern sunlit university library with laptops and textbooks"
                      referrerPolicy="no-referrer"
                      onError={() => setHeroImgFailed(true)}
                      className="w-full h-full object-cover"
                    />
                  ) : (
                    <div className="w-full h-full flex flex-col items-center justify-center p-8 text-center">
                      <BookOpen className="w-12 h-12 text-blue-700 mb-3" />
                      <p className="font-display font-semibold text-slate-900">
                        EduConnect Digital Campus
                      </p>
                      <p className="text-sm text-slate-500 mt-1">
                        Course materials, assignments, and assessments
                      </p>
                    </div>
                  )}
                </div>
              </div>
            </div>
          </div>
        </section>

        {/* Core Capabilities */}
        <section id="capabilities" className="py-16 lg:py-20 bg-white border-b border-slate-200">
          <div className="max-w-7xl mx-auto px-4 sm:px-8">
            <div className="max-w-2xl">
              <h2 className="font-display text-2xl sm:text-3xl font-bold tracking-tight text-slate-900 [text-wrap:balance]">
                Academic workflows designed for college coursework
              </h2>
              <p className="mt-3 text-slate-600">
                Every module connects classroom instruction directly to student submission
                and evaluation without unnecessary complexity.
              </p>
            </div>

            <div className="mt-10 grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
              <div className="p-6 bg-white border border-slate-200 rounded-xl">
                <div className="w-10 h-10 rounded-lg bg-blue-50 text-blue-700 flex items-center justify-center mb-4">
                  <BookOpen className="w-5 h-5" />
                </div>
                <h3 className="font-display text-base font-semibold text-slate-900">
                  Study Materials
                </h3>
                <p className="mt-2 text-sm text-slate-600 leading-relaxed">
                  Faculty upload PDF, PPT, DOC, and DOCX lecture notes tagged by subject
                  for instant student download.
                </p>
              </div>

              <div className="p-6 bg-white border border-slate-200 rounded-xl">
                <div className="w-10 h-10 rounded-lg bg-blue-50 text-blue-700 flex items-center justify-center mb-4">
                  <FileText className="w-5 h-5" />
                </div>
                <h3 className="font-display text-base font-semibold text-slate-900">
                  Assignments &amp; Deadlines
                </h3>
                <p className="mt-2 text-sm text-slate-600 leading-relaxed">
                  Publish assignments with question attachments and due dates, then collect
                  and download student submissions.
                </p>
              </div>

              <div className="p-6 bg-white border border-slate-200 rounded-xl">
                <div className="w-10 h-10 rounded-lg bg-blue-50 text-blue-700 flex items-center justify-center mb-4">
                  <CheckSquare className="w-5 h-5" />
                </div>
                <h3 className="font-display text-base font-semibold text-slate-900">
                  Timed MCQ Quizzes
                </h3>
                <p className="mt-2 text-sm text-slate-600 leading-relaxed">
                  Build multi-question quizzes with four options, countdown timers,
                  automatic mark calculation, and answer review.
                </p>
              </div>

              <div className="p-6 bg-white border border-slate-200 rounded-xl">
                <div className="w-10 h-10 rounded-lg bg-blue-50 text-blue-700 flex items-center justify-center mb-4">
                  <Users className="w-5 h-5" />
                </div>
                <h3 className="font-display text-base font-semibold text-slate-900">
                  Student Directory
                </h3>
                <p className="mt-2 text-sm text-slate-600 leading-relaxed">
                  Manage student registrations, department records, account status, and
                  performance across courses.
                </p>
              </div>
            </div>
          </div>
        </section>

        {/* Role-Based Portals */}
        <section id="portals" className="py-16 lg:py-20 bg-slate-50 border-b border-slate-200">
          <div className="max-w-7xl mx-auto px-4 sm:px-8">
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
              <div className="p-8 bg-white border border-slate-200 rounded-xl flex flex-col justify-between">
                <div>
                  <div className="flex items-center gap-2.5 text-sm font-medium text-blue-700 mb-3">
                    <ShieldCheck className="w-4 h-4" />
                    <span>01. Faculty &amp; Administration</span>
                  </div>
                  <h3 className="font-display text-2xl font-bold text-slate-900">
                    Admin Dashboard
                  </h3>
                  <p className="mt-2 text-sm text-slate-600 leading-relaxed">
                    Dedicated control panel for administrators and faculty members to manage
                    academic content, assessments, and student accounts.
                  </p>
                  <ul className="mt-6 space-y-2.5 text-sm text-slate-700">
                    <li>Upload PDF, PPT, DOC, and DOCX study notes by subject</li>
                    <li>Create assignments with deadlines and downloadable attachments</li>
                    <li>Author MCQ quizzes with custom duration and total marks</li>
                    <li>Download student submissions and review quiz performance</li>
                    <li>Activate, suspend, or manage registered student accounts</li>
                  </ul>
                </div>
                <div className="mt-8 pt-6 border-t border-slate-100">
                  <button
                    type="button"
                    onClick={onOpenAdminLogin}
                    className="inline-flex items-center gap-2 px-4 py-2 text-sm font-semibold text-white bg-slate-900 hover:bg-slate-800 rounded-lg transition-colors cursor-pointer whitespace-nowrap"
                  >
                    <span>Admin Login</span>
                    <ArrowRight className="w-4 h-4" />
                  </button>
                </div>
              </div>

              <div className="p-8 bg-white border border-slate-200 rounded-xl flex flex-col justify-between">
                <div>
                  <div className="flex items-center gap-2.5 text-sm font-medium text-blue-700 mb-3">
                    <GraduationCap className="w-4 h-4" />
                    <span>02. Academic Learner Workspace</span>
                  </div>
                  <h3 className="font-display text-2xl font-bold text-slate-900">
                    Student Dashboard
                  </h3>
                  <p className="mt-2 text-sm text-slate-600 leading-relaxed">
                    Focused student workspace for accessing course notes, submitting
                    completed assignments, and taking timed quizzes.
                  </p>
                  <ul className="mt-6 space-y-2.5 text-sm text-slate-700">
                    <li>Self-service student registration with roll number and department</li>
                    <li>Browse and download lecture notes and study materials</li>
                    <li>Download assignment prompts and upload completed submissions</li>
                    <li>Track submission status and graded marks in real time</li>
                    <li>Attempt timed MCQ quizzes with instant score calculation</li>
                  </ul>
                </div>
                <div className="mt-8 pt-6 border-t border-slate-100 flex flex-wrap gap-3">
                  <button
                    type="button"
                    onClick={onOpenStudentLogin}
                    className="inline-flex items-center gap-2 px-4 py-2 text-sm font-semibold text-white bg-blue-700 hover:bg-blue-800 rounded-lg transition-colors cursor-pointer whitespace-nowrap"
                  >
                    <span>Student Login</span>
                    <ArrowRight className="w-4 h-4" />
                  </button>
                  <button
                    type="button"
                    onClick={onOpenRegister}
                    className="inline-flex items-center gap-2 px-4 py-2 text-sm font-semibold text-slate-700 bg-white border border-slate-200 hover:bg-slate-50 rounded-lg transition-colors cursor-pointer whitespace-nowrap"
                  >
                    <span>Create Student Account</span>
                  </button>
                </div>
              </div>
            </div>
          </div>
        </section>

        {/* System Architecture */}
        <section id="architecture" className="py-16 bg-white">
          <div className="max-w-7xl mx-auto px-4 sm:px-8">
            <div className="max-w-2xl mb-10">
              <h2 className="font-display text-2xl font-bold text-slate-900">
                Modular Full-Stack Architecture
              </h2>
              <p className="mt-2 text-sm text-slate-600">
                Engineered as a decoupled React frontend paired with a Java Spring Boot
                REST API and MySQL relational database.
              </p>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
              <div className="p-6 border border-slate-200 rounded-xl bg-slate-50/50">
                <p className="text-xs font-medium text-blue-700 mb-1">Presentation Layer</p>
                <h3 className="font-display text-base font-semibold text-slate-900">
                  React.js Modular Client
                </h3>
                <p className="mt-2 text-sm text-slate-600">
                  Role-guarded Admin and Student dashboards organized into typed API
                  services, form validation, and responsive views.
                </p>
              </div>
              <div className="p-6 border border-slate-200 rounded-xl bg-slate-50/50">
                <p className="text-xs font-medium text-blue-700 mb-1">Application Layer</p>
                <h3 className="font-display text-base font-semibold text-slate-900">
                  Java Spring Boot REST APIs
                </h3>
                <p className="mt-2 text-sm text-slate-600">
                  Spring Security JWT authentication, multipart file upload/download
                  controllers, and automated quiz scoring services.
                </p>
              </div>
              <div className="p-6 border border-slate-200 rounded-xl bg-slate-50/50">
                <p className="text-xs font-medium text-blue-700 mb-1">Persistence Layer</p>
                <h3 className="font-display text-base font-semibold text-slate-900">
                  MySQL &amp; Local File Storage
                </h3>
                <p className="mt-2 text-sm text-slate-600">
                  Normalized relational schema for users, courses, assignments, quizzes,
                  and scores with local disk storage for attachments.
                </p>
              </div>
            </div>
          </div>
        </section>
      </main>

      {/* Quiet Footer */}
      <footer className="border-t border-slate-200 bg-white py-8">
        <div className="max-w-7xl mx-auto px-4 sm:px-8 flex flex-col sm:flex-row items-center justify-between gap-4 text-sm text-slate-500">
          <div className="flex items-center gap-3">
            <BrandMark />
            <span aria-hidden="true">·</span>
            <span>College Learning Management System</span>
          </div>
          <div className="flex items-center gap-6">
            <button
              type="button"
              onClick={onOpenStudentLogin}
              className="hover:text-slate-900 transition-colors cursor-pointer"
            >
              Student Login
            </button>
            <button
              type="button"
              onClick={onOpenAdminLogin}
              className="hover:text-slate-900 transition-colors cursor-pointer"
            >
              Admin Login
            </button>
            <button
              type="button"
              onClick={onOpenRegister}
              className="hover:text-slate-900 transition-colors cursor-pointer"
            >
              Student Registration
            </button>
          </div>
        </div>
      </footer>
    </div>
  );
};
