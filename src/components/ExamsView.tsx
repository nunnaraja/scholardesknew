import React, { useState, useMemo } from 'react';
import { ExamResult, SchoolDatabase, Student, SubjectScore } from '../types';
import {
  Award,
  BookOpen,
  Download,
  FileSpreadsheet,
  PlusCircle,
  Printer,
  Sparkles,
  X,
} from 'lucide-react';
import { calculateGrade, exportToCSV } from '../services/storage';
import { WhatsAppIcon } from './WhatsAppIcon';
import {
  cleanPhoneNumber,
  createWhatsAppUrl,
  generateClassExamDigest,
  generateExamResultMessage,
  openWhatsAppChat,
} from '../services/whatsapp';
import { BulkWhatsAppDispatcherModal, BulkRecipient } from './BulkWhatsAppDispatcherModal';

interface ExamsViewProps {
  db: SchoolDatabase;
  onSaveExamResult: (result: ExamResult) => void;
  onPrintReportCard: (exam: ExamResult, student: Student) => void;
  onNavigateToCurriculum?: () => void;
}

export const ExamsView: React.FC<ExamsViewProps> = ({
  db,
  onSaveExamResult,
  onPrintReportCard,
  onNavigateToCurriculum,
}) => {
  const { students, exams, settings, classes: customClasses, subjects: customSubjects, examDefinitions } = db;

  // Available classes list
  const classesList = useMemo(() => {
    if (customClasses && customClasses.length > 0) {
      return customClasses.map((c) => c.name);
    }
    const set = new Set(students.map((s) => s.classGrade));
    return set.size ? Array.from(set) : ['Grade 10', 'Grade 9', 'Grade 8', 'Grade 5'];
  }, [customClasses, students]);

  // Available exam names
  const examNames = useMemo(() => {
    const list: string[] = [];
    if (examDefinitions && examDefinitions.length > 0) {
      examDefinitions.forEach((ed) => {
        if (!list.includes(ed.name)) list.push(ed.name);
      });
    }
    exams.forEach((e) => {
      if (!list.includes(e.examName)) list.push(e.examName);
    });
    if (list.length === 0) {
      list.push('Mid-Term Assessment 2026', 'Annual Final Examination 2026', 'Unit Test 1');
    }
    return list;
  }, [examDefinitions, exams]);

  const [selectedExamName, setSelectedExamName] = useState(examNames[0] || 'Mid-Term Assessment 2026');
  const [selectedTerm, setSelectedTerm] = useState('Term 1');
  const [selectedClass, setSelectedClass] = useState(classesList[0] || 'Grade 10');
  const [selectedSection, setSelectedSection] = useState('A');

  // Dynamic sections for selected class
  const classSections = useMemo(() => {
    const found = customClasses?.find((c) => c.name === selectedClass);
    return found ? found.sections : ['A', 'B', 'C'];
  }, [customClasses, selectedClass]);

  const matchedExamDef = useMemo(
    () => examDefinitions?.find((ed) => ed.name === selectedExamName),
    [examDefinitions, selectedExamName]
  );

  // Active subject list for marks entry
  const availableSubjectNames = useMemo(() => {
    if (matchedExamDef?.subjectNames && matchedExamDef.subjectNames.length > 0) {
      return matchedExamDef.subjectNames;
    }
    if (customSubjects && customSubjects.length > 0) {
      return customSubjects.map((s) => s.name);
    }
    return ['Mathematics', 'Physics & Chemistry', 'English Literature', 'Computer Science', 'Social Studies'];
  }, [matchedExamDef, customSubjects]);

  const expectedExamTotalMax = useMemo(() => {
    return availableSubjectNames.reduce((sum, sub) => {
      const foundSub = customSubjects?.find((s) => s.name === sub);
      const maxM =
        matchedExamDef?.subjectMaxMarks?.[sub] ??
        matchedExamDef?.maxMarks ??
        foundSub?.maxMarks ??
        100;
      return sum + maxM;
    }, 0);
  }, [availableSubjectNames, matchedExamDef, customSubjects]);

  // Edit / Enter marks modal state
  const [editingResult, setEditingResult] = useState<ExamResult | null>(null);
  const [editingStudent, setEditingStudent] = useState<Student | null>(null);
  const [newSubjectName, setNewSubjectName] = useState('');

  // Class students
  const classStudents = useMemo(() => {
    return students
      .filter((s) => s.classGrade === selectedClass && s.section === selectedSection)
      .sort((a, b) => Number(a.rollNo) - Number(b.rollNo));
  }, [students, selectedClass, selectedSection]);

  // Map studentId -> ExamResult for the chosen exam
  const examResultsMap = useMemo(() => {
    const map = new Map<string, ExamResult>();
    exams
      .filter((e) => e.examName === selectedExamName)
      .forEach((e) => map.set(e.studentId, e));
    return map;
  }, [exams, selectedExamName]);

  // Bulk WhatsApp Marks Modal State & Data
  const [isBulkModalOpen, setIsBulkModalOpen] = useState(false);

  const gradedStudents = useMemo(() => {
    return classStudents
      .map((std) => ({
        student: std,
        result: examResultsMap.get(std.id),
      }))
      .filter((item): item is { student: Student; result: ExamResult } => Boolean(item.result));
  }, [classStudents, examResultsMap]);

  const bulkRecipients: BulkRecipient[] = useMemo(() => {
    return gradedStudents.map(({ student, result }) => {
      const msg = generateExamResultMessage({
        student,
        exam: result,
        settings,
      });
      const validPhone = cleanPhoneNumber(student.guardianPhone, settings.whatsappCountryCode || '91');
      const url = createWhatsAppUrl(student.guardianPhone, msg, settings.whatsappCountryCode || '91', settings.whatsappRoute || 'web');
      return {
        id: result.id,
        student,
        guardianName: student.guardianName || 'Parent',
        guardianPhone: student.guardianPhone,
        titleBadge: `${result.totalObtained}/${result.totalMax} (${(result.percentage || 0).toFixed(1)}%) • Grade ${result.overallGrade}`,
        statusDetail: `${student.classGrade} (${student.section}) • Roll #${student.rollNo}`,
        message: msg,
        url,
        validPhone,
      };
    });
  }, [gradedStudents, settings]);

  const classDigest = useMemo(() => {
    const avgPct =
      gradedStudents.length > 0
        ? gradedStudents.reduce((acc, curr) => acc + (curr.result.percentage || 0), 0) / gradedStudents.length
        : 0;
    const sorted = [...gradedStudents].sort((a, b) => (b.result.percentage || 0) - (a.result.percentage || 0));
    const topScorer =
      sorted.length > 0
        ? { name: sorted[0].student.name, percentage: sorted[0].result.percentage || 0 }
        : undefined;

    return generateClassExamDigest({
      className: `${selectedClass} (Section ${selectedSection})`,
      examName: selectedExamName,
      resultsCount: gradedStudents.length,
      avgPercentage: avgPct,
      topScorer,
      settings,
    });
  }, [gradedStudents, selectedClass, selectedSection, selectedExamName, settings]);

  // Handle open mark editor
  const handleOpenMarkEditor = (student: Student) => {
    const existing = examResultsMap.get(student.id);
    if (existing) {
      setEditingResult({ ...existing });
    } else {
      // Create template from configured exam subjects & exam max marks
      const defaultScores: SubjectScore[] = availableSubjectNames.map((sub) => {
        const foundSub = customSubjects?.find((s) => s.name === sub);
        const maxMarks =
          matchedExamDef?.subjectMaxMarks?.[sub] ??
          matchedExamDef?.maxMarks ??
          foundSub?.maxMarks ??
          100;
        const obtained = Math.round(maxMarks * 0.75);
        const pct = maxMarks > 0 ? (obtained / maxMarks) * 100 : 0;
        const { grade } = calculateGrade(pct);
        return {
          subjectName: sub,
          marksObtained: obtained,
          maxMarks,
          grade,
        };
      });

      const totalObtained = defaultScores.reduce((sum, s) => sum + s.marksObtained, 0);
      const totalMax = defaultScores.reduce((sum, s) => sum + s.maxMarks, 0);
      const percentage = totalMax > 0 ? (totalObtained / totalMax) * 100 : 0;
      const { grade, remark } = calculateGrade(percentage);

      setEditingResult({
        id: `ex-${Date.now()}-${Math.random().toString(36).substring(2, 6)}`,
        studentId: student.id,
        examName: selectedExamName,
        term: matchedExamDef?.term || selectedTerm,
        classGrade: selectedClass,
        date: matchedExamDef?.date || new Date().toISOString().split('T')[0],
        scores: defaultScores,
        totalObtained,
        totalMax,
        percentage,
        overallGrade: grade,
        teacherRemarks: `Good performance in ${selectedExamName}. ${remark}.`,
      });
    }
    setEditingStudent(student);
  };

  // Add extra subject on the fly in scorecard
  const handleAddSubjectToScorecard = () => {
    if (!newSubjectName.trim() || !editingResult) return;
    const exists = editingResult.scores.some((s) => s.subjectName.toLowerCase() === newSubjectName.trim().toLowerCase());
    if (exists) {
      alert('This subject is already in the student report card.');
      return;
    }
    const defaultMax = matchedExamDef?.maxMarks || 100;
    const defaultObtained = Math.round(defaultMax * 0.75);
    const { grade: subGrade } = calculateGrade(defaultMax > 0 ? (defaultObtained / defaultMax) * 100 : 0);
    const newScores = [
      ...editingResult.scores,
      {
        subjectName: newSubjectName.trim(),
        marksObtained: defaultObtained,
        maxMarks: defaultMax,
        grade: subGrade,
      },
    ];
    const totalObtained = newScores.reduce((sum, s) => sum + s.marksObtained, 0);
    const totalMax = newScores.reduce((sum, s) => sum + s.maxMarks, 0);
    const percentage = totalMax > 0 ? (totalObtained / totalMax) * 100 : 0;
    const { grade, remark } = calculateGrade(percentage);

    setEditingResult({
      ...editingResult,
      scores: newScores,
      totalObtained,
      totalMax,
      percentage,
      overallGrade: grade,
      teacherRemarks: `Overall ${remark}.`,
    });
    setNewSubjectName('');
  };

  // Remove subject from scorecard
  const handleRemoveSubjectFromScorecard = (index: number) => {
    if (!editingResult) return;
    if (editingResult.scores.length <= 1) {
      alert('Report card must have at least one subject.');
      return;
    }
    const newScores = editingResult.scores.filter((_, idx) => idx !== index);
    const totalObtained = newScores.reduce((sum, s) => sum + s.marksObtained, 0);
    const totalMax = newScores.reduce((sum, s) => sum + s.maxMarks, 0);
    const percentage = totalMax > 0 ? (totalObtained / totalMax) * 100 : 0;
    const { grade, remark } = calculateGrade(percentage);

    setEditingResult({
      ...editingResult,
      scores: newScores,
      totalObtained,
      totalMax,
      percentage,
      overallGrade: grade,
      teacherRemarks: `Overall ${remark}.`,
    });
  };

  // Update mark for a subject inside editor modal
  const handleSubjectMarkChange = (index: number, marks: number) => {
    if (!editingResult) return;
    const scores = [...editingResult.scores];
    const subjectMax = scores[index]?.maxMarks || 100;
    const clampedMarks = Math.min(subjectMax, Math.max(0, marks));
    const subjectPct = subjectMax > 0 ? (clampedMarks / subjectMax) * 100 : 0;
    const { grade } = calculateGrade(subjectPct);
    scores[index] = { ...scores[index], marksObtained: clampedMarks, grade };

    const totalObtained = scores.reduce((sum, s) => sum + s.marksObtained, 0);
    const totalMax = scores.reduce((sum, s) => sum + s.maxMarks, 0);
    const percentage = totalMax > 0 ? (totalObtained / totalMax) * 100 : 0;
    const { grade: overallGrade, remark } = calculateGrade(percentage);

    setEditingResult({
      ...editingResult,
      scores,
      totalObtained,
      totalMax,
      percentage,
      overallGrade,
      teacherRemarks: `Overall ${remark}.`,
    });
  };

  const handleSaveResult = (e: React.FormEvent) => {
    e.preventDefault();
    if (!editingResult) return;
    onSaveExamResult(editingResult);
    setEditingResult(null);
    setEditingStudent(null);
  };

  const handleExportCSV = () => {
    const headers = [
      'Admission No',
      'Roll No',
      'Student Name',
      'Exam Name',
      'Class',
      'Total Obtained',
      'Total Max',
      'Percentage',
      'Grade',
      'Remarks',
    ];
    const rows = classStudents.map((s) => {
      const res = examResultsMap.get(s.id);
      return [
        s.admissionNo,
        s.rollNo,
        s.name,
        selectedExamName,
        `${selectedClass}-${selectedSection}`,
        res?.totalObtained ?? 'N/A',
        res?.totalMax ?? 'N/A',
        res ? `${res.percentage.toFixed(1)}%` : 'N/A',
        res?.overallGrade ?? 'N/A',
        res?.teacherRemarks ?? '',
      ];
    });

    exportToCSV(`Exam_Gradebook_${selectedExamName}_${selectedClass}.csv`, [headers, ...rows]);
  };

  return (
    <div className="space-y-5">
      {/* Top Header */}
      <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
        <div>
          <h2 className="text-lg font-bold text-white tracking-tight flex items-center gap-2">
            <Award className="w-5 h-5 text-purple-400" />
            Examinations, Marks & Report Cards
          </h2>
          <p className="text-xs text-slate-400">
            Offline term assessment gradebook and print-ready student report cards
          </p>
        </div>

        <div className="flex items-center gap-2">
          <button
            onClick={handleExportCSV}
            className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-slate-800 hover:bg-slate-750 text-slate-300 text-xs font-medium border border-slate-700 transition"
          >
            <FileSpreadsheet className="w-3.5 h-3.5 text-emerald-400" />
            <span>Export Gradebook CSV</span>
          </button>
        </div>
      </div>

      {/* Filter and Selection Bar */}
      <div className="p-4 rounded-xl bg-slate-850 border border-slate-800 flex flex-wrap items-center justify-between gap-4">
        <div className="flex flex-wrap items-center gap-3">
          {/* Exam Selection */}
          <div className="flex items-center gap-2">
            <span className="text-xs font-medium text-slate-400">Exam:</span>
            <select
              value={selectedExamName}
              onChange={(e) => {
                const nextName = e.target.value;
                setSelectedExamName(nextName);
                const def = examDefinitions?.find((ed) => ed.name === nextName);
                if (def?.term) setSelectedTerm(def.term);
              }}
              className="px-3 py-1.5 rounded-lg bg-slate-900 border border-slate-700 text-white text-xs focus:border-blue-500 focus:outline-none font-medium"
            >
              {examNames.map((e) => (
                <option key={e} value={e}>
                  {e}
                </option>
              ))}
            </select>
          </div>

          {/* Term Selection */}
          <div className="flex items-center gap-2">
            <span className="text-xs font-medium text-slate-400">Term:</span>
            <select
              value={selectedTerm}
              onChange={(e) => setSelectedTerm(e.target.value)}
              className="px-3 py-1.5 rounded-lg bg-slate-900 border border-slate-700 text-white text-xs focus:border-blue-500 focus:outline-none"
            >
              <option value="Term 1">Term 1</option>
              <option value="Term 2">Term 2</option>
              <option value="Annual Final">Annual Final</option>
              <option value="Quarterly">Quarterly</option>
            </select>
          </div>

          {/* Class Select */}
          <div className="flex items-center gap-2">
            <span className="text-xs font-medium text-slate-400">Class:</span>
            <select
              value={selectedClass}
              onChange={(e) => setSelectedClass(e.target.value)}
              className="px-3 py-1.5 rounded-lg bg-slate-900 border border-slate-700 text-white text-xs focus:border-blue-500 focus:outline-none font-medium"
            >
              {classesList.map((c) => (
                <option key={c} value={c}>
                  {c}
                </option>
              ))}
            </select>
          </div>

          {/* Section Select */}
          <div className="flex items-center gap-2">
            <span className="text-xs font-medium text-slate-400">Section:</span>
            <select
              value={selectedSection}
              onChange={(e) => setSelectedSection(e.target.value)}
              className="px-3 py-1.5 rounded-lg bg-slate-900 border border-slate-700 text-white text-xs focus:border-blue-500 focus:outline-none"
            >
              {classSections.map((sec) => (
                <option key={sec} value={sec}>
                  Section {sec}
                </option>
              ))}
            </select>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          {gradedStudents.length > 0 && (
            <button
              onClick={() => setIsBulkModalOpen(true)}
              className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-semibold shadow-sm transition active:scale-95"
              title={`Send report card marksheets in bulk to all ${gradedStudents.length} graded students via WhatsApp`}
            >
              <WhatsAppIcon className="w-3.5 h-3.5" />
              <span>Bulk WhatsApp Marks ({gradedStudents.length})</span>
            </button>
          )}

          {onNavigateToCurriculum && (
            <button
              onClick={onNavigateToCurriculum}
              className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-purple-600/20 hover:bg-purple-600/30 text-purple-300 text-xs font-semibold border border-purple-500/40 transition"
            >
              <PlusCircle className="w-3.5 h-3.5" />
              <span>Manage Exams & Subjects</span>
            </button>
          )}
          <div className="text-xs text-slate-400 hidden sm:block">
            Grading Scale: <span className="text-slate-200 font-medium">Standard 100-Point (A+ to F)</span>
          </div>
        </div>
      </div>

      {/* Gradebook Table */}
      <div className="bg-slate-850 border border-slate-800 rounded-2xl overflow-hidden shadow-sm">
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs text-slate-300">
            <thead className="bg-slate-900/90 text-slate-400 border-b border-slate-800 uppercase tracking-wider font-semibold text-[11px]">
              <tr>
                <th className="py-3 px-4 w-14">Roll</th>
                <th className="py-3 px-4">Student Name</th>
                <th className="py-3 px-4">Admission No</th>
                <th className="py-3 px-4 text-center">Score / {expectedExamTotalMax || 500}</th>
                <th className="py-3 px-4 text-center">Percentage</th>
                <th className="py-3 px-4 text-center">Grade</th>
                <th className="py-3 px-4">Performance Remark</th>
                <th className="py-3 px-4 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-800/60">
              {classStudents.length === 0 ? (
                <tr>
                  <td colSpan={8} className="py-8 text-center text-slate-500 text-xs">
                    No students registered in {selectedClass} Section {selectedSection}.
                  </td>
                </tr>
              ) : (
                classStudents.map((std) => {
                  const res = examResultsMap.get(std.id);

                  return (
                    <tr key={std.id} className="hover:bg-slate-800/40 transition">
                      <td className="py-3 px-4 font-mono font-bold text-slate-200">{std.rollNo}</td>
                      <td className="py-3 px-4 font-semibold text-white">
                        <div className="flex items-center gap-2">
                          <div className="w-6 h-6 rounded-full bg-purple-600/30 text-purple-400 flex items-center justify-center font-bold text-[10px]">
                            {std.name.charAt(0)}
                          </div>
                          <span>{std.name}</span>
                        </div>
                      </td>
                      <td className="py-3 px-4 font-mono text-slate-400">{std.admissionNo}</td>
                      <td className="py-3 px-4 text-center font-mono font-bold text-slate-200">
                        {res ? `${res.totalObtained} / ${res.totalMax}` : '—'}
                      </td>
                      <td className="py-3 px-4 text-center font-mono font-bold text-blue-400">
                        {res ? `${res.percentage.toFixed(1)}%` : '—'}
                      </td>
                      <td className="py-3 px-4 text-center">
                        {res ? (
                          <span
                            className={`px-2.5 py-0.5 rounded text-xs font-black ${
                              res.overallGrade.startsWith('A')
                                ? 'bg-emerald-500/15 text-emerald-400 border border-emerald-500/30'
                                : res.overallGrade.startsWith('B')
                                ? 'bg-blue-500/15 text-blue-400 border border-blue-500/30'
                                : res.overallGrade === 'F'
                                ? 'bg-rose-500/15 text-rose-400 border border-rose-500/30'
                                : 'bg-amber-500/15 text-amber-400 border border-amber-500/30'
                            }`}
                          >
                            {res.overallGrade}
                          </span>
                        ) : (
                          <span className="text-slate-500 text-[11px]">Unentered</span>
                        )}
                      </td>
                      <td className="py-3 px-4 text-slate-400 truncate max-w-xs italic text-[11px]">
                        {res?.teacherRemarks || 'No remarks entered'}
                      </td>
                      <td className="py-3 px-4 text-right">
                        <div className="flex items-center justify-end gap-1.5">
                          <button
                            onClick={() => handleOpenMarkEditor(std)}
                            className="px-2.5 py-1 rounded-lg bg-slate-800 hover:bg-slate-750 text-slate-200 text-xs font-medium border border-slate-700 transition"
                          >
                            {res ? 'Edit Marks' : 'Enter Marks'}
                          </button>
                          {res && (
                            <>
                              <button
                                onClick={() => {
                                  const msg = generateExamResultMessage({
                                    student: std,
                                    exam: res,
                                    settings,
                                  });
                                  openWhatsAppChat(
                                    std.guardianPhone,
                                    msg,
                                    settings.whatsappCountryCode || '91'
                                  );
                                }}
                                title="Share Marks with Parent on WhatsApp"
                                className="flex items-center gap-1 px-2.5 py-1 rounded-lg bg-emerald-600/20 hover:bg-emerald-600/30 text-emerald-300 text-xs font-semibold border border-emerald-500/30 transition active:scale-95"
                              >
                                <WhatsAppIcon className="w-3.5 h-3.5 text-emerald-400" />
                                <span className="hidden sm:inline">WhatsApp</span>
                              </button>
                              <button
                                onClick={() => onPrintReportCard(res, std)}
                                title="Print Official Term Report Card"
                                className="flex items-center gap-1 px-2.5 py-1 rounded-lg bg-blue-600/20 hover:bg-blue-600/30 text-blue-400 text-xs font-semibold border border-blue-500/30 transition"
                              >
                                <Printer className="w-3.5 h-3.5" />
                                <span>Report Card</span>
                              </button>
                            </>
                          )}
                        </div>
                      </td>
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* Modal: Mark Entry Dialog */}
      {editingResult && editingStudent && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/80 backdrop-blur-sm animate-in fade-in">
          <div className="w-full max-w-2xl bg-slate-900 border border-slate-800 rounded-2xl shadow-2xl overflow-hidden flex flex-col max-h-[92vh]">
            <div className="px-6 py-4 border-b border-slate-800 flex items-center justify-between bg-slate-850">
              <div>
                <h3 className="font-bold text-white text-sm flex items-center gap-2">
                  <Award className="w-4 h-4 text-purple-400" />
                  Enter Exam Marks: {editingStudent.name}
                </h3>
                <p className="text-[11px] text-slate-400">
                  {editingResult.examName} ({editingResult.term}) • Class {editingStudent.classGrade} ({editingStudent.section})
                </p>
              </div>
              <button
                onClick={() => {
                  setEditingResult(null);
                  setEditingStudent(null);
                }}
                className="text-slate-400 hover:text-white p-1 rounded-lg hover:bg-slate-800"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <form onSubmit={handleSaveResult} className="p-6 overflow-y-auto space-y-4 text-xs">
              <div className="space-y-3">
                <div className="flex items-center justify-between">
                  <span className="font-bold text-slate-300 uppercase tracking-wider text-[11px] block">
                    Subject Scores (Max: {editingResult.totalMax} Total):
                  </span>
                  <span className="text-[11px] text-slate-400">
                    {editingResult.scores.length} Subjects Evaluated
                  </span>
                </div>

                <div className="space-y-2">
                  {editingResult.scores.map((sc, idx) => (
                    <div
                      key={idx}
                      className="p-3 rounded-xl bg-slate-850 border border-slate-800 flex items-center justify-between gap-4"
                    >
                      <div className="flex-1 font-semibold text-slate-200 flex items-center gap-2">
                        <span>{sc.subjectName}</span>
                      </div>

                      <div className="flex items-center gap-3">
                        <div className="flex items-center gap-1.5">
                          <label className="text-slate-400 text-[11px]">Marks:</label>
                          <input
                            type="number"
                            min={0}
                            max={sc.maxMarks || 100}
                            required
                            value={sc.marksObtained}
                            onChange={(e) => handleSubjectMarkChange(idx, Number(e.target.value))}
                            className="w-16 px-2.5 py-1 text-center rounded bg-slate-900 border border-slate-700 font-mono font-bold text-white text-xs focus:border-blue-500 focus:outline-none"
                          />
                          <span className="text-slate-500 font-mono text-[11px]">/ {sc.maxMarks || 100}</span>
                        </div>

                        <div className="w-10 text-center font-bold text-blue-400 font-mono text-xs">
                          {sc.grade}
                        </div>

                        <button
                          type="button"
                          onClick={() => handleRemoveSubjectFromScorecard(idx)}
                          className="p-1 rounded text-slate-500 hover:text-rose-400 hover:bg-rose-500/20 transition"
                          title="Remove this subject from student's scorecard"
                        >
                          <X className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    </div>
                  ))}
                </div>

                {/* Quick Add Custom Subject to Report Card */}
                <div className="p-2.5 rounded-xl bg-slate-900 border border-slate-800 flex items-center gap-2">
                  <input
                    type="text"
                    placeholder="Add an elective/extra subject (e.g. Sanskrit, French, Music)..."
                    value={newSubjectName}
                    onChange={(e) => setNewSubjectName(e.target.value)}
                    className="flex-1 px-3 py-1.5 rounded-lg bg-slate-850 border border-slate-700 text-white text-xs focus:outline-none focus:border-blue-500"
                  />
                  <button
                    type="button"
                    onClick={handleAddSubjectToScorecard}
                    className="px-3 py-1.5 rounded-lg bg-slate-800 hover:bg-slate-750 text-slate-200 text-xs font-semibold border border-slate-700 flex items-center gap-1"
                  >
                    <PlusCircle className="w-3.5 h-3.5 text-purple-400" />
                    <span>Add Subject</span>
                  </button>
                </div>
              </div>

              {/* Aggregates Banner */}
              <div className="p-4 rounded-xl bg-slate-950 border border-slate-800 grid grid-cols-3 text-center">
                <div>
                  <span className="text-slate-500 text-[10px] uppercase block">Total Marks</span>
                  <span className="text-base font-black text-white font-mono">
                    {editingResult.totalObtained} / {editingResult.totalMax}
                  </span>
                </div>
                <div>
                  <span className="text-slate-500 text-[10px] uppercase block">Percentage</span>
                  <span className="text-base font-black text-blue-400 font-mono">
                    {editingResult.percentage.toFixed(1)}%
                  </span>
                </div>
                <div>
                  <span className="text-slate-500 text-[10px] uppercase block">Grade</span>
                  <span className="text-base font-black text-emerald-400 font-mono">
                    {editingResult.overallGrade}
                  </span>
                </div>
              </div>

              {/* Remarks */}
              <div>
                <label className="block text-slate-400 mb-1 font-medium">
                  Class Teacher Academic Remarks *
                </label>
                <textarea
                  rows={2}
                  required
                  value={editingResult.teacherRemarks}
                  onChange={(e) =>
                    setEditingResult({ ...editingResult, teacherRemarks: e.target.value })
                  }
                  className="w-full px-3 py-2 rounded-lg bg-slate-850 border border-slate-700 text-white focus:border-blue-500 focus:outline-none"
                />
              </div>

              <div className="pt-4 border-t border-slate-800 flex items-center justify-end gap-3">
                <button
                  type="button"
                  onClick={() => {
                    setEditingResult(null);
                    setEditingStudent(null);
                  }}
                  className="px-4 py-2 rounded-lg bg-slate-800 hover:bg-slate-750 text-slate-300 font-medium"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="px-5 py-2 rounded-lg bg-blue-600 hover:bg-blue-500 text-white font-semibold shadow-md shadow-blue-900/30"
                >
                  Save Exam Grades
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Class Bulk WhatsApp Exam Marksheets Modal */}
      <BulkWhatsAppDispatcherModal
        isOpen={isBulkModalOpen}
        onClose={() => setIsBulkModalOpen(false)}
        title={`Class Bulk Marksheets Dispatch: ${selectedClass} (${selectedSection})`}
        category="exams"
        className={`${selectedClass} (${selectedSection})`}
        recipients={bulkRecipients}
        countryCode={settings.whatsappCountryCode || '91'}
        groupDigestMessage={classDigest}
        settings={settings}
      />
    </div>
  );
};
