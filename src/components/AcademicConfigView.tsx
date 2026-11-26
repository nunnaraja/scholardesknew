import React, { useState } from 'react';
import {
  ClassDefinition,
  ExamDefinition,
  SchoolDatabase,
  SubjectDefinition,
} from '../types';
import {
  Award,
  BookOpen,
  Calendar,
  Check,
  CheckCircle2,
  Edit,
  GraduationCap,
  Layers,
  PlusCircle,
  Sparkles,
  Trash2,
  X,
} from 'lucide-react';

interface AcademicConfigViewProps {
  db: SchoolDatabase;
  onUpdateClasses: (classes: ClassDefinition[]) => void;
  onUpdateSubjects: (subjects: SubjectDefinition[]) => void;
  onUpdateExamDefinitions: (exams: ExamDefinition[]) => void;
}

export const AcademicConfigView: React.FC<AcademicConfigViewProps> = ({
  db,
  onUpdateClasses,
  onUpdateSubjects,
  onUpdateExamDefinitions,
}) => {
  const classes = db.classes || [];
  const subjects = db.subjects || [];
  const examDefs = db.examDefinitions || [];

  const [activeTab, setActiveTab] = useState<'classes' | 'subjects' | 'exams'>('classes');

  // Class Modal
  const [classModalOpen, setClassModalOpen] = useState(false);
  const [editingClass, setEditingClass] = useState<Partial<ClassDefinition> | null>(null);
  const [sectionInput, setSectionInput] = useState('A, B');

  // Subject Modal
  const [subjectModalOpen, setSubjectModalOpen] = useState(false);
  const [editingSubject, setEditingSubject] = useState<Partial<SubjectDefinition> | null>(null);

  // Exam Modal
  const [examModalOpen, setExamModalOpen] = useState(false);
  const [editingExam, setEditingExam] = useState<Partial<ExamDefinition> | null>(null);
  const [selectedExamClasses, setSelectedExamClasses] = useState<string[]>([]);
  const [selectedExamSubjects, setSelectedExamSubjects] = useState<string[]>([]);
  const [examSubjectMaxMarks, setExamSubjectMaxMarks] = useState<Record<string, number>>({});

  // ---- CLASS ACTIONS ----
  const handleOpenAddClass = () => {
    setEditingClass({
      id: `cls-${Date.now()}`,
      name: '',
      sections: ['A', 'B'],
      numericOrder: classes.length + 1,
    });
    setSectionInput('A, B');
    setClassModalOpen(true);
  };

  const handleOpenEditClass = (c: ClassDefinition) => {
    setEditingClass({ ...c });
    setSectionInput(c.sections.join(', '));
    setClassModalOpen(true);
  };

  const handleSaveClass = (e: React.FormEvent) => {
    e.preventDefault();
    if (!editingClass?.name) return;

    const sectionsArray = sectionInput
      .split(',')
      .map((s) => s.trim().toUpperCase())
      .filter(Boolean);

    const newClass: ClassDefinition = {
      id: editingClass.id || `cls-${Date.now()}`,
      name: editingClass.name.trim(),
      sections: sectionsArray.length > 0 ? sectionsArray : ['A'],
      numericOrder: Number(editingClass.numericOrder) || classes.length + 1,
    };

    let updated = [...classes];
    const idx = updated.findIndex((c) => c.id === newClass.id);
    if (idx >= 0) {
      updated[idx] = newClass;
    } else {
      updated.push(newClass);
    }
    // Sort by numeric order descending
    updated.sort((a, b) => b.numericOrder - a.numericOrder);
    onUpdateClasses(updated);
    setClassModalOpen(false);
  };

  const handleDeleteClass = (id: string, name: string) => {
    if (confirm(`Delete class "${name}"? Existing student records will retain their class name.`)) {
      onUpdateClasses(classes.filter((c) => c.id !== id));
    }
  };

  // ---- SUBJECT ACTIONS ----
  const handleOpenAddSubject = () => {
    setEditingSubject({
      id: `sub-${Date.now()}`,
      name: '',
      code: `SUB-${String(subjects.length + 1).padStart(3, '0')}`,
      category: 'Core',
      maxMarks: 100,
    });
    setSubjectModalOpen(true);
  };

  const handleOpenEditSubject = (s: SubjectDefinition) => {
    setEditingSubject({ ...s });
    setSubjectModalOpen(true);
  };

  const handleSaveSubject = (e: React.FormEvent) => {
    e.preventDefault();
    if (!editingSubject?.name) return;

    const newSub: SubjectDefinition = {
      id: editingSubject.id || `sub-${Date.now()}`,
      name: editingSubject.name.trim(),
      code: (editingSubject.code || '').trim().toUpperCase(),
      category: editingSubject.category || 'Core',
      maxMarks: Number(editingSubject.maxMarks) || 100,
    };

    let updated = [...subjects];
    const idx = updated.findIndex((s) => s.id === newSub.id);
    if (idx >= 0) {
      updated[idx] = newSub;
    } else {
      updated.push(newSub);
    }
    onUpdateSubjects(updated);
    setSubjectModalOpen(false);
  };

  const handleDeleteSubject = (id: string, name: string) => {
    if (confirm(`Remove "${name}" from available subjects?`)) {
      onUpdateSubjects(subjects.filter((s) => s.id !== id));
    }
  };

  // ---- EXAM DEFINITIONS ACTIONS ----
  const handleOpenAddExam = () => {
    const defaultExamClasses = classes.map((c) => c.name);
    const defaultExamSubjects = subjects.map((s) => s.name);
    const defaultMax = 100;
    const maxMap: Record<string, number> = {};
    subjects.forEach((s) => {
      maxMap[s.name] = s.maxMarks || defaultMax;
    });
    setEditingExam({
      id: `exam-def-${Date.now()}`,
      name: '',
      term: 'Term 1',
      date: new Date().toISOString().split('T')[0],
      academicYear: db.settings.academicYear,
      classes: defaultExamClasses,
      subjectNames: defaultExamSubjects,
      maxMarks: defaultMax,
    });
    setSelectedExamClasses(defaultExamClasses);
    setSelectedExamSubjects(defaultExamSubjects);
    setExamSubjectMaxMarks(maxMap);
    setExamModalOpen(true);
  };

  const handleOpenEditExam = (ex: ExamDefinition) => {
    const fallbackMax = ex.maxMarks || 100;
    const maxMap: Record<string, number> = {};
    subjects.forEach((s) => {
      maxMap[s.name] = ex.subjectMaxMarks?.[s.name] ?? ex.maxMarks ?? s.maxMarks ?? fallbackMax;
    });
    setEditingExam({ ...ex, maxMarks: fallbackMax });
    setSelectedExamClasses(ex.classes || []);
    setSelectedExamSubjects(ex.subjectNames || subjects.map((s) => s.name));
    setExamSubjectMaxMarks(maxMap);
    setExamModalOpen(true);
  };

  const handleApplyUniformExamMax = (val: number) => {
    const clamped = Math.max(1, Math.min(1000, Math.round(val || 0)));
    setEditingExam((prev) => (prev ? { ...prev, maxMarks: clamped } : prev));
    setExamSubjectMaxMarks((prev) => {
      const next = { ...prev };
      subjects.forEach((s) => {
        next[s.name] = clamped;
      });
      return next;
    });
  };

  const handleToggleExamClass = (className: string) => {
    if (selectedExamClasses.includes(className)) {
      setSelectedExamClasses(selectedExamClasses.filter((c) => c !== className));
    } else {
      setSelectedExamClasses([...selectedExamClasses, className]);
    }
  };

  const handleToggleExamSubject = (subName: string) => {
    if (selectedExamSubjects.includes(subName)) {
      setSelectedExamSubjects(selectedExamSubjects.filter((s) => s !== subName));
    } else {
      setSelectedExamSubjects([...selectedExamSubjects, subName]);
      setExamSubjectMaxMarks((prev) => ({
        ...prev,
        [subName]: prev[subName] ?? editingExam?.maxMarks ?? 100,
      }));
    }
  };

  const handleSaveExam = (e: React.FormEvent) => {
    e.preventDefault();
    if (!editingExam?.name) return;

    const finalSubjects =
      selectedExamSubjects.length > 0 ? selectedExamSubjects : subjects.map((s) => s.name);
    const defaultMax = Math.max(1, Math.min(1000, Number(editingExam.maxMarks) || 100));
    const filteredSubjectMaxMarks: Record<string, number> = {};
    finalSubjects.forEach((subName) => {
      const m = Number(examSubjectMaxMarks[subName]);
      filteredSubjectMaxMarks[subName] = m > 0 ? Math.min(1000, m) : defaultMax;
    });

    const newExam: ExamDefinition = {
      id: editingExam.id || `exam-def-${Date.now()}`,
      name: editingExam.name.trim(),
      term: editingExam.term || 'Term 1',
      date: editingExam.date || new Date().toISOString().split('T')[0],
      academicYear: editingExam.academicYear || db.settings.academicYear,
      classes: selectedExamClasses.length > 0 ? selectedExamClasses : classes.map((c) => c.name),
      subjectNames: finalSubjects,
      maxMarks: defaultMax,
      subjectMaxMarks: filteredSubjectMaxMarks,
    };

    let updated = [...examDefs];
    const idx = updated.findIndex((e) => e.id === newExam.id);
    if (idx >= 0) {
      updated[idx] = newExam;
    } else {
      updated.push(newExam);
    }
    onUpdateExamDefinitions(updated);
    setExamModalOpen(false);
  };

  const handleDeleteExam = (id: string, name: string) => {
    if (confirm(`Delete exam event "${name}"? (Previously recorded student scorecards will remain safely intact in gradebook).`)) {
      onUpdateExamDefinitions(examDefs.filter((e) => e.id !== id));
    }
  };

  return (
    <div className="space-y-6">
      {/* Top Header */}
      <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
        <div>
          <h2 className="text-lg font-bold text-white tracking-tight flex items-center gap-2">
            <Layers className="w-5 h-5 text-amber-400" />
            Academic Curriculum & Structure Master
          </h2>
          <p className="text-xs text-slate-400">
            Admin controls to create and manage Classes, Subjects, and Examination events
          </p>
        </div>

        {/* Tab switchers */}
        <div className="flex bg-slate-800 p-1 rounded-xl border border-slate-700/80">
          <button
            onClick={() => setActiveTab('classes')}
            className={`flex items-center gap-1.5 px-3.5 py-1.5 rounded-lg text-xs font-semibold transition ${
              activeTab === 'classes'
                ? 'bg-blue-600 text-white shadow-md'
                : 'text-slate-400 hover:text-slate-200'
            }`}
          >
            <GraduationCap className="w-3.5 h-3.5" />
            <span>Classes ({classes.length})</span>
          </button>
          <button
            onClick={() => setActiveTab('subjects')}
            className={`flex items-center gap-1.5 px-3.5 py-1.5 rounded-lg text-xs font-semibold transition ${
              activeTab === 'subjects'
                ? 'bg-blue-600 text-white shadow-md'
                : 'text-slate-400 hover:text-slate-200'
            }`}
          >
            <BookOpen className="w-3.5 h-3.5" />
            <span>Subjects ({subjects.length})</span>
          </button>
          <button
            onClick={() => setActiveTab('exams')}
            className={`flex items-center gap-1.5 px-3.5 py-1.5 rounded-lg text-xs font-semibold transition ${
              activeTab === 'exams'
                ? 'bg-blue-600 text-white shadow-md'
                : 'text-slate-400 hover:text-slate-200'
            }`}
          >
            <Award className="w-3.5 h-3.5" />
            <span>Exams ({examDefs.length})</span>
          </button>
        </div>
      </div>

      {/* ======================================================== */}
      {/* 1. CLASSES MANAGEMENT TAB */}
      {/* ======================================================== */}
      {activeTab === 'classes' && (
        <div className="space-y-4">
          <div className="flex items-center justify-between">
            <div className="text-xs text-slate-400">
              Classes defined here appear across Admissions, Attendance Registers, Fees, and Timetables.
            </div>
            <button
              onClick={handleOpenAddClass}
              className="flex items-center gap-1.5 px-3.5 py-1.5 rounded-lg bg-blue-600 hover:bg-blue-500 text-white text-xs font-semibold shadow-md shadow-blue-900/30 transition active:scale-95"
            >
              <PlusCircle className="w-4 h-4" />
              <span>Add New Class</span>
            </button>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
            {classes.map((cls) => {
              const studentsInClass = db.students.filter((s) => s.classGrade === cls.name).length;
              return (
                <div
                  key={cls.id}
                  className="p-4 rounded-xl bg-slate-850 border border-slate-800 hover:border-slate-700 transition flex flex-col justify-between group"
                >
                  <div>
                    <div className="flex items-start justify-between">
                      <div className="flex items-center gap-2.5">
                        <div className="w-9 h-9 rounded-lg bg-blue-500/20 text-blue-400 border border-blue-500/30 flex items-center justify-center font-bold text-sm">
                          {cls.numericOrder || '•'}
                        </div>
                        <div>
                          <h4 className="font-bold text-white text-sm">{cls.name}</h4>
                          <span className="text-[11px] text-slate-400 font-medium">
                            {studentsInClass} students enrolled
                          </span>
                        </div>
                      </div>

                      <div className="flex items-center gap-1 opacity-80 group-hover:opacity-100 transition">
                        <button
                          onClick={() => handleOpenEditClass(cls)}
                          className="p-1 rounded hover:bg-slate-750 text-slate-400 hover:text-white"
                          title="Edit Class & Sections"
                        >
                          <Edit className="w-3.5 h-3.5" />
                        </button>
                        <button
                          onClick={() => handleDeleteClass(cls.id, cls.name)}
                          className="p-1 rounded hover:bg-rose-500/20 text-slate-500 hover:text-rose-400"
                          title="Delete Class"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    </div>

                    <div className="mt-4 pt-3 border-t border-slate-800">
                      <span className="text-[10px] text-slate-400 uppercase tracking-wider block mb-1 font-semibold">
                        Configured Sections:
                      </span>
                      <div className="flex flex-wrap gap-1.5">
                        {cls.sections.map((sec) => (
                          <span
                            key={sec}
                            className="px-2 py-0.5 rounded bg-slate-900 border border-slate-700 text-blue-300 font-semibold text-xs"
                          >
                            Section {sec}
                          </span>
                        ))}
                      </div>
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      )}

      {/* ======================================================== */}
      {/* 2. SUBJECTS MANAGEMENT TAB */}
      {/* ======================================================== */}
      {activeTab === 'subjects' && (
        <div className="space-y-4">
          <div className="flex items-center justify-between">
            <div className="text-xs text-slate-400">
              Subjects are loaded in Examination mark sheets, report cards, and faculty schedules.
            </div>
            <button
              onClick={handleOpenAddSubject}
              className="flex items-center gap-1.5 px-3.5 py-1.5 rounded-lg bg-blue-600 hover:bg-blue-500 text-white text-xs font-semibold shadow-md shadow-blue-900/30 transition active:scale-95"
            >
              <PlusCircle className="w-4 h-4" />
              <span>Add New Subject</span>
            </button>
          </div>

          <div className="bg-slate-850 border border-slate-800 rounded-2xl overflow-hidden shadow-sm">
            <table className="w-full text-left text-xs text-slate-300">
              <thead className="bg-slate-900 text-slate-400 border-b border-slate-800 uppercase tracking-wider font-semibold text-[11px]">
                <tr>
                  <th className="py-3 px-4">Subject Code</th>
                  <th className="py-3 px-4">Subject Title</th>
                  <th className="py-3 px-4">Category</th>
                  <th className="py-3 px-4 text-center">Max Marks</th>
                  <th className="py-3 px-4 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-800/60">
                {subjects.map((sub) => (
                  <tr key={sub.id} className="hover:bg-slate-800/40 transition">
                    <td className="py-3 px-4 font-mono font-bold text-blue-400">{sub.code}</td>
                    <td className="py-3 px-4 font-semibold text-white">{sub.name}</td>
                    <td className="py-3 px-4">
                      <span className="px-2 py-0.5 rounded bg-slate-900 border border-slate-700 text-[10px] text-slate-300 font-medium">
                        {sub.category}
                      </span>
                    </td>
                    <td className="py-3 px-4 text-center font-mono font-bold text-slate-200">
                      {sub.maxMarks}
                    </td>
                    <td className="py-3 px-4 text-right">
                      <div className="flex items-center justify-end gap-1">
                        <button
                          onClick={() => handleOpenEditSubject(sub)}
                          className="p-1 rounded hover:bg-slate-750 text-slate-400 hover:text-white"
                          title="Edit"
                        >
                          <Edit className="w-3.5 h-3.5" />
                        </button>
                        <button
                          onClick={() => handleDeleteSubject(sub.id, sub.name)}
                          className="p-1 rounded hover:bg-rose-500/20 text-slate-500 hover:text-rose-400"
                          title="Delete"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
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

      {/* ======================================================== */}
      {/* 3. EXAMS MANAGEMENT TAB */}
      {/* ======================================================== */}
      {activeTab === 'exams' && (
        <div className="space-y-4">
          <div className="flex items-center justify-between">
            <div className="text-xs text-slate-400">
              Create examination sessions (Unit Tests, Mid-Terms, Annual Exams) and configure participating classes.
            </div>
            <button
              onClick={handleOpenAddExam}
              className="flex items-center gap-1.5 px-3.5 py-1.5 rounded-lg bg-blue-600 hover:bg-blue-500 text-white text-xs font-semibold shadow-md shadow-blue-900/30 transition active:scale-95"
            >
              <PlusCircle className="w-4 h-4" />
              <span>Create New Exam Event</span>
            </button>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
            {examDefs.map((ex) => {
              const recordedMarksCount = db.exams.filter((e) => e.examName === ex.name).length;
              return (
                <div
                  key={ex.id}
                  className="p-4 rounded-xl bg-slate-850 border border-slate-800 hover:border-slate-700 transition flex flex-col justify-between group"
                >
                  <div>
                    <div className="flex items-start justify-between">
                      <div className="flex items-center gap-2.5">
                        <div className="w-9 h-9 rounded-lg bg-purple-500/20 text-purple-400 border border-purple-500/30 flex items-center justify-center font-bold text-sm">
                          <Award className="w-4 h-4" />
                        </div>
                        <div>
                          <h4 className="font-bold text-white text-sm">{ex.name}</h4>
                          <span className="text-[11px] text-purple-400 font-medium">
                            {ex.term} • {ex.academicYear}
                          </span>
                        </div>
                      </div>

                      <div className="flex items-center gap-1 opacity-80 group-hover:opacity-100 transition">
                        <button
                          onClick={() => handleOpenEditExam(ex)}
                          className="p-1 rounded hover:bg-slate-750 text-slate-400 hover:text-white"
                          title="Edit Exam"
                        >
                          <Edit className="w-3.5 h-3.5" />
                        </button>
                        <button
                          onClick={() => handleDeleteExam(ex.id, ex.name)}
                          className="p-1 rounded hover:bg-rose-500/20 text-slate-500 hover:text-rose-400"
                          title="Delete Exam"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    </div>

                    <div className="mt-3 space-y-1.5 text-xs text-slate-300">
                      <div className="flex items-center justify-between text-[11px]">
                        <span className="text-slate-500">Scheduled Date:</span>
                        <span className="font-mono text-slate-300">{ex.date}</span>
                      </div>
                      <div className="flex items-center justify-between text-[11px]">
                        <span className="text-slate-500">Maximum Marks:</span>
                        <span className="font-mono font-bold text-purple-300">
                          {(() => {
                            const subList = ex.subjectNames && ex.subjectNames.length > 0 ? ex.subjectNames : subjects.map((s) => s.name);
                            const perSubDefault = ex.maxMarks || 100;
                            const totalMax = subList.reduce(
                              (sum, sName) => sum + (ex.subjectMaxMarks?.[sName] ?? ex.maxMarks ?? 100),
                              0
                            );
                            return `${perSubDefault}/sub (${totalMax} Total)`;
                          })()}
                        </span>
                      </div>
                      <div className="flex items-center justify-between text-[11px]">
                        <span className="text-slate-500">Report Cards Generated:</span>
                        <span className="font-mono font-bold text-emerald-400">
                          {recordedMarksCount} students
                        </span>
                      </div>
                    </div>

                    <div className="mt-3 pt-2.5 border-t border-slate-800">
                      <span className="text-[10px] text-slate-400 uppercase tracking-wider block mb-1 font-semibold">
                        Applicable Classes ({ex.classes?.length || 0}):
                      </span>
                      <div className="flex flex-wrap gap-1">
                        {(ex.classes || []).map((c) => (
                          <span
                            key={c}
                            className="px-2 py-0.5 rounded bg-slate-900 border border-slate-700 text-slate-300 text-[10px]"
                          >
                            {c}
                          </span>
                        ))}
                      </div>
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      )}

      {/* ======================================================== */}
      {/* MODAL: ADD / EDIT CLASS */}
      {/* ======================================================== */}
      {classModalOpen && editingClass && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/80 backdrop-blur-sm animate-in fade-in">
          <div className="w-full max-w-md bg-slate-900 border border-slate-800 rounded-2xl shadow-2xl overflow-hidden flex flex-col">
            <div className="px-6 py-4 border-b border-slate-800 flex items-center justify-between bg-slate-850">
              <h3 className="font-bold text-white text-sm flex items-center gap-2">
                <GraduationCap className="w-4 h-4 text-blue-400" />
                Configure School Class / Grade
              </h3>
              <button
                onClick={() => setClassModalOpen(false)}
                className="text-slate-400 hover:text-white p-1 rounded-lg hover:bg-slate-800"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <form onSubmit={handleSaveClass} className="p-6 space-y-4 text-xs">
              <div>
                <label className="block text-slate-400 mb-1 font-medium">Class / Grade Name *</label>
                <input
                  type="text"
                  required
                  placeholder="e.g. Grade 11, Class 4, Pre-Primary, UKG"
                  value={editingClass.name || ''}
                  onChange={(e) => setEditingClass({ ...editingClass, name: e.target.value })}
                  className="w-full px-3 py-2 rounded-lg bg-slate-850 border border-slate-700 text-white font-semibold focus:border-blue-500 focus:outline-none"
                />
              </div>

              <div>
                <label className="block text-slate-400 mb-1 font-medium">
                  Sections (Comma-separated) *
                </label>
                <input
                  type="text"
                  required
                  placeholder="e.g. A, B, C, D"
                  value={sectionInput}
                  onChange={(e) => setSectionInput(e.target.value)}
                  className="w-full px-3 py-2 rounded-lg bg-slate-850 border border-slate-700 text-white font-mono focus:border-blue-500 focus:outline-none"
                />
                <span className="text-[10px] text-slate-500 mt-1 block">
                  Example: "A, B, C" or "Rose, Lotus" or "Science, Commerce"
                </span>
              </div>

              <div>
                <label className="block text-slate-400 mb-1 font-medium">
                  Grade Hierarchy Order (Numeric)
                </label>
                <input
                  type="number"
                  placeholder="e.g. 10 for Grade 10, 1 for Grade 1"
                  value={editingClass.numericOrder ?? 1}
                  onChange={(e) =>
                    setEditingClass({ ...editingClass, numericOrder: Number(e.target.value) })
                  }
                  className="w-full px-3 py-2 rounded-lg bg-slate-850 border border-slate-700 text-white font-mono focus:border-blue-500 focus:outline-none"
                />
              </div>

              <div className="pt-3 border-t border-slate-800 flex justify-end gap-2">
                <button
                  type="button"
                  onClick={() => setClassModalOpen(false)}
                  className="px-4 py-2 rounded-lg bg-slate-800 text-slate-300 font-medium"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="px-5 py-2 rounded-lg bg-blue-600 hover:bg-blue-500 text-white font-semibold shadow-md shadow-blue-900/30"
                >
                  Save Class
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* ======================================================== */}
      {/* MODAL: ADD / EDIT SUBJECT */}
      {/* ======================================================== */}
      {subjectModalOpen && editingSubject && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/80 backdrop-blur-sm animate-in fade-in">
          <div className="w-full max-w-md bg-slate-900 border border-slate-800 rounded-2xl shadow-2xl overflow-hidden flex flex-col">
            <div className="px-6 py-4 border-b border-slate-800 flex items-center justify-between bg-slate-850">
              <h3 className="font-bold text-white text-sm flex items-center gap-2">
                <BookOpen className="w-4 h-4 text-emerald-400" />
                Configure Subject
              </h3>
              <button
                onClick={() => setSubjectModalOpen(false)}
                className="text-slate-400 hover:text-white p-1 rounded-lg hover:bg-slate-800"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <form onSubmit={handleSaveSubject} className="p-6 space-y-4 text-xs">
              <div>
                <label className="block text-slate-400 mb-1 font-medium">Subject Title *</label>
                <input
                  type="text"
                  required
                  placeholder="e.g. Mathematics, Regional Language, Physical Science"
                  value={editingSubject.name || ''}
                  onChange={(e) => setEditingSubject({ ...editingSubject, name: e.target.value })}
                  className="w-full px-3 py-2 rounded-lg bg-slate-850 border border-slate-700 text-white font-semibold focus:border-blue-500 focus:outline-none"
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-slate-400 mb-1 font-medium">Subject Code</label>
                  <input
                    type="text"
                    placeholder="e.g. MATH-101"
                    value={editingSubject.code || ''}
                    onChange={(e) => setEditingSubject({ ...editingSubject, code: e.target.value })}
                    className="w-full px-3 py-2 rounded-lg bg-slate-850 border border-slate-700 text-white font-mono uppercase focus:border-blue-500 focus:outline-none"
                  />
                </div>
                <div>
                  <label className="block text-slate-400 mb-1 font-medium">Maximum Marks</label>
                  <input
                    type="number"
                    min={10}
                    max={500}
                    required
                    value={editingSubject.maxMarks || 100}
                    onChange={(e) =>
                      setEditingSubject({ ...editingSubject, maxMarks: Number(e.target.value) })
                    }
                    className="w-full px-3 py-2 rounded-lg bg-slate-850 border border-slate-700 text-white font-mono focus:border-blue-500 focus:outline-none"
                  />
                </div>
              </div>

              <div>
                <label className="block text-slate-400 mb-1 font-medium">Subject Category</label>
                <select
                  value={editingSubject.category || 'Core'}
                  onChange={(e) =>
                    setEditingSubject({ ...editingSubject, category: e.target.value as any })
                  }
                  className="w-full px-3 py-2 rounded-lg bg-slate-850 border border-slate-700 text-white focus:border-blue-500 focus:outline-none"
                >
                  <option value="Core">Core Academic</option>
                  <option value="Language">Language & Literature</option>
                  <option value="Science">Science & Laboratory</option>
                  <option value="Social">Social Studies & Humanities</option>
                  <option value="Practical">Practical / Computer / Vocational</option>
                  <option value="Elective">Elective / Arts / Sports</option>
                </select>
              </div>

              <div className="pt-3 border-t border-slate-800 flex justify-end gap-2">
                <button
                  type="button"
                  onClick={() => setSubjectModalOpen(false)}
                  className="px-4 py-2 rounded-lg bg-slate-800 text-slate-300 font-medium"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="px-5 py-2 rounded-lg bg-emerald-600 hover:bg-emerald-500 text-white font-semibold shadow-md shadow-emerald-900/30"
                >
                  Save Subject
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* ======================================================== */}
      {/* MODAL: ADD / EDIT EXAM DEFINITION */}
      {/* ======================================================== */}
      {examModalOpen && editingExam && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/80 backdrop-blur-sm animate-in fade-in">
          <div className="w-full max-w-lg bg-slate-900 border border-slate-800 rounded-2xl shadow-2xl overflow-hidden flex flex-col max-h-[92vh]">
            <div className="px-6 py-4 border-b border-slate-800 flex items-center justify-between bg-slate-850">
              <h3 className="font-bold text-white text-sm flex items-center gap-2">
                <Award className="w-4 h-4 text-purple-400" />
                Schedule Examination Event
              </h3>
              <button
                onClick={() => setExamModalOpen(false)}
                className="text-slate-400 hover:text-white p-1 rounded-lg hover:bg-slate-800"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <form onSubmit={handleSaveExam} className="p-6 overflow-y-auto space-y-4 text-xs">
              <div>
                <label className="block text-slate-400 mb-1 font-medium">Exam Name *</label>
                <input
                  type="text"
                  required
                  placeholder="e.g. Unit Assessment 1, Mid-Term Exam, Annual Board Mock"
                  value={editingExam.name || ''}
                  onChange={(e) => setEditingExam({ ...editingExam, name: e.target.value })}
                  className="w-full px-3 py-2 rounded-lg bg-slate-850 border border-slate-700 text-white font-semibold focus:border-blue-500 focus:outline-none"
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-slate-400 mb-1 font-medium">Term / Period</label>
                  <select
                    value={editingExam.term || 'Term 1'}
                    onChange={(e) => setEditingExam({ ...editingExam, term: e.target.value })}
                    className="w-full px-3 py-2 rounded-lg bg-slate-850 border border-slate-700 text-white focus:border-blue-500 focus:outline-none"
                  >
                    <option value="Term 1">Term 1 (First Semester)</option>
                    <option value="Term 2">Term 2 (Second Semester)</option>
                    <option value="Annual Final">Annual Final Exam</option>
                    <option value="Quarterly">Quarterly Assessment</option>
                  </select>
                </div>
                <div>
                  <label className="block text-slate-400 mb-1 font-medium">Exam Date</label>
                  <input
                    type="date"
                    required
                    value={editingExam.date || ''}
                    onChange={(e) => setEditingExam({ ...editingExam, date: e.target.value })}
                    className="w-full px-3 py-2 rounded-lg bg-slate-850 border border-slate-700 text-white focus:border-blue-500 focus:outline-none"
                  />
                </div>
              </div>

              {/* Maximum Marks per Subject & Quick Presets */}
              <div className="p-3 rounded-xl bg-slate-850 border border-slate-800 space-y-2.5">
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                  <div>
                    <label className="block text-slate-300 font-semibold">
                      Exam Maximum Marks (Per Subject) *
                    </label>
                    <span className="text-[10px] text-slate-500">
                      Sets the max marks for all subjects (you can customize individual subjects below)
                    </span>
                  </div>
                  <div className="flex items-center gap-2">
                    <input
                      type="number"
                      min={1}
                      max={1000}
                      required
                      value={editingExam.maxMarks ?? 100}
                      onChange={(e) => handleApplyUniformExamMax(Number(e.target.value))}
                      className="w-24 px-3 py-1.5 text-center rounded-lg bg-slate-900 border border-purple-500/40 text-white font-mono font-bold focus:border-purple-400 focus:outline-none"
                    />
                    <span className="text-[11px] text-slate-400">Marks</span>
                  </div>
                </div>

                <div className="flex flex-wrap items-center justify-between gap-2 pt-1 border-t border-slate-800/80">
                  <div className="flex flex-wrap items-center gap-1.5">
                    <span className="text-[10px] text-slate-500 mr-1">Presets:</span>
                    {[20, 25, 50, 80, 100].map((preset) => (
                      <button
                        key={preset}
                        type="button"
                        onClick={() => handleApplyUniformExamMax(preset)}
                        className={`px-2 py-0.5 rounded text-[10px] font-mono font-bold border transition cursor-pointer ${
                          (editingExam.maxMarks ?? 100) === preset
                            ? 'bg-purple-600 text-white border-purple-500'
                            : 'bg-slate-900 text-slate-400 border-slate-700 hover:text-white'
                        }`}
                      >
                        {preset}
                      </button>
                    ))}
                  </div>
                  <span className="text-[11px] font-semibold text-purple-300 font-mono">
                    Total Exam Marks:{' '}
                    {selectedExamSubjects.reduce(
                      (sum, sName) =>
                        sum + (examSubjectMaxMarks[sName] ?? Number(editingExam.maxMarks || 100)),
                      0
                    )}
                  </span>
                </div>
              </div>

              {/* Classes Checkbox Matrix */}
              <div>
                <label className="block text-slate-400 mb-1.5 font-medium">
                  Select Participating Classes ({selectedExamClasses.length} selected):
                </label>
                <div className="grid grid-cols-2 sm:grid-cols-3 gap-2 p-3 rounded-xl bg-slate-850 border border-slate-800 max-h-36 overflow-y-auto">
                  {classes.map((cls) => {
                    const isChecked = selectedExamClasses.includes(cls.name);
                    return (
                      <label
                        key={cls.id}
                        className={`flex items-center gap-2 p-2 rounded-lg cursor-pointer border transition text-[11px] ${
                          isChecked
                            ? 'bg-blue-600/20 border-blue-500/50 text-white'
                            : 'bg-slate-900 border-slate-800 text-slate-400'
                        }`}
                      >
                        <input
                          type="checkbox"
                          checked={isChecked}
                          onChange={() => handleToggleExamClass(cls.name)}
                          className="rounded text-blue-600"
                        />
                        <span className="truncate">{cls.name}</span>
                      </label>
                    );
                  })}
                </div>
              </div>

              {/* Subjects Included */}
              <div>
                <label className="block text-slate-400 mb-1.5 font-medium">
                  Included Examination Subjects & Max Marks ({selectedExamSubjects.length} selected):
                </label>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 p-3 rounded-xl bg-slate-850 border border-slate-800 max-h-44 overflow-y-auto">
                  {subjects.map((sub) => {
                    const isChecked = selectedExamSubjects.includes(sub.name);
                    const subMax = examSubjectMaxMarks[sub.name] ?? Number(editingExam.maxMarks || 100);
                    return (
                      <div
                        key={sub.id}
                        className={`flex items-center justify-between gap-2 p-2 rounded-lg border transition text-[11px] ${
                          isChecked
                            ? 'bg-purple-600/20 border-purple-500/50 text-white'
                            : 'bg-slate-900 border-slate-800 text-slate-400'
                        }`}
                      >
                        <label className="flex items-center gap-2 cursor-pointer min-w-0 flex-1">
                          <input
                            type="checkbox"
                            checked={isChecked}
                            onChange={() => handleToggleExamSubject(sub.name)}
                            className="rounded text-purple-600 shrink-0"
                          />
                          <span className="truncate">{sub.name}</span>
                        </label>
                        {isChecked && (
                          <input
                            type="number"
                            min={1}
                            max={1000}
                            value={subMax}
                            title={`Max marks for ${sub.name}`}
                            onChange={(e) =>
                              setExamSubjectMaxMarks((prev) => ({
                                ...prev,
                                [sub.name]: Math.max(1, Math.min(1000, Number(e.target.value) || 1)),
                              }))
                            }
                            className="w-14 px-1.5 py-0.5 text-center rounded bg-slate-950 border border-purple-500/40 text-white font-mono text-[11px] focus:outline-none focus:border-purple-400 shrink-0"
                          />
                        )}
                      </div>
                    );
                  })}
                </div>
              </div>

              <div className="pt-3 border-t border-slate-800 flex justify-end gap-2">
                <button
                  type="button"
                  onClick={() => setExamModalOpen(false)}
                  className="px-4 py-2 rounded-lg bg-slate-800 text-slate-300 font-medium"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="px-5 py-2 rounded-lg bg-purple-600 hover:bg-purple-500 text-white font-semibold shadow-md shadow-purple-900/30"
                >
                  Save Exam Event
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};
