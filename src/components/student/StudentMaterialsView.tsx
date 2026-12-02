import React, { useMemo, useState } from 'react';
import { BookOpen, Download, Search } from 'lucide-react';
import { materialService } from '../../services/materialService';
import { ApiError, StudyMaterial } from '../../types/lms';
import {
  formatDate,
  formatFileSize,
  getShortFileLabel,
} from '../../utils/formatters';
import { FeedbackBanner } from '../common/FeedbackBanner';

interface StudentMaterialsViewProps {
  materials: StudyMaterial[];
}

export const StudentMaterialsView: React.FC<StudentMaterialsViewProps> = ({
  materials,
}) => {
  const [search, setSearch] = useState('');
  const [subjectFilter, setSubjectFilter] = useState('ALL');
  const [error, setError] = useState<string | null>(null);

  const subjects = useMemo(
    () => Array.from(new Set(materials.map((m) => m.subjectName))).sort(),
    [materials]
  );

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return materials.filter((m) => {
      const matchesSubject =
        subjectFilter === 'ALL' || m.subjectName === subjectFilter;
      const matchesQuery =
        !q ||
        m.title.toLowerCase().includes(q) ||
        m.subjectName.toLowerCase().includes(q) ||
        m.description.toLowerCase().includes(q);
      return matchesSubject && matchesQuery;
    });
  }, [materials, search, subjectFilter]);

  const handleDownload = async (material: StudyMaterial) => {
    setError(null);
    try {
      await materialService.downloadMaterial(material);
    } catch (err) {
      setError(
        err instanceof ApiError
          ? err.message
          : 'Unable to download study material.'
      );
    }
  };

  return (
    <div className="space-y-6">
      {error && (
        <FeedbackBanner
          type="error"
          message={error}
          onDismiss={() => setError(null)}
        />
      )}

      {/* Filter Bar */}
      <div className="bg-white border border-slate-200 rounded-xl p-4 sm:p-5 flex flex-col sm:flex-row sm:items-center gap-3">
        <div className="relative flex-1 max-w-md">
          <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search study notes by title, subject, or topic..."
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

      {/* Materials List */}
      {filtered.length === 0 ? (
        <div className="bg-white border border-slate-200 rounded-xl p-12 text-center">
          <BookOpen className="w-10 h-10 text-slate-300 mx-auto mb-3" />
          <h3 className="font-display text-base font-semibold text-slate-900">
            {materials.length === 0
              ? 'No study materials available yet'
              : 'No matching materials found'}
          </h3>
          <p className="mt-1 text-sm text-slate-500">
            {materials.length === 0
              ? 'Course notes uploaded by your faculty will appear here for download.'
              : 'Try clearing your search or selecting a different subject.'}
          </p>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
          {filtered.map((item) => (
            <div
              key={item.id}
              className="bg-white border border-slate-200 rounded-xl p-6 flex flex-col justify-between gap-4"
            >
              <div>
                <div className="flex items-center gap-2 text-xs text-slate-500">
                  <span className="font-semibold text-blue-700">
                    {item.subjectName}
                  </span>
                  <span aria-hidden="true">·</span>
                  <span className="font-mono">
                    {getShortFileLabel(item.fileName)}
                  </span>
                  <span aria-hidden="true">·</span>
                  <span className="font-mono tabular-nums">
                    {formatFileSize(item.fileSize)}
                  </span>
                </div>
                <h3 className="mt-2 font-display text-lg font-semibold text-slate-900">
                  {item.title}
                </h3>
                <p className="mt-1.5 text-sm text-slate-600 leading-relaxed">
                  {item.description}
                </p>
              </div>

              <div className="pt-4 border-t border-slate-100 flex items-center justify-between gap-3">
                <div className="text-xs text-slate-500 min-w-0">
                  <p className="truncate font-medium text-slate-700">
                    {item.fileName}
                  </p>
                  <p className="tabular-nums">
                    Uploaded {formatDate(item.uploadedAt)}
                  </p>
                </div>

                <button
                  type="button"
                  onClick={() => handleDownload(item)}
                  className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-semibold text-white bg-blue-700 hover:bg-blue-800 rounded-lg transition-colors cursor-pointer whitespace-nowrap shrink-0"
                >
                  <Download className="w-3.5 h-3.5" />
                  <span>Download Notes</span>
                </button>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
};
