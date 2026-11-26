import React, { useState, useMemo, useEffect } from 'react';
import { SchoolDatabase, Student, StudentCustomFieldDefinition } from '../types';
import {
  Award,
  Download,
  Edit,
  Eye,
  FileSpreadsheet,
  GraduationCap,
  IdCard,
  PlusCircle,
  Search,
  Trash2,
  Receipt,
  X,
  Pencil,
  Sliders,
  CheckCircle2,
  Palette,
  Layers,
  Settings2,
  Printer,
} from 'lucide-react';
import { exportToCSV } from '../services/storage';
import { WhatsAppIcon } from './WhatsAppIcon';
import { openWhatsAppChat } from '../services/whatsapp';
import { StudentProfileDesignerModal } from './StudentProfileDesignerModal';

interface StudentsViewProps {
  db: SchoolDatabase;
  onSaveStudent: (student: Student, annualFee?: number) => void;
  onDeleteStudent: (id: string) => void;
  onPrintIDCard: (student: Student) => void;
  onPrintProfile?: (student: Student) => void;
  onPrintAllExamsReport?: (student: Student) => void;
  onSeedMoreStudents?: () => void;
  onUpdateStudentFee?: (studentId: string, annualTarget: number) => void;
  onBatchUpdateClassFees?: (className: string, annualTarget: number) => void;
  onNavigateToFees?: () => void;
  onUpdateProfileFields?: (fields: StudentCustomFieldDefinition[]) => void;
}

export const StudentsView: React.FC<StudentsViewProps> = ({
  db,
  onSaveStudent,
  onDeleteStudent,
  onPrintIDCard,
  onPrintProfile,
  onPrintAllExamsReport,
  onUpdateStudentFee,
  onBatchUpdateClassFees,
  onNavigateToFees,
  onUpdateProfileFields,
}) => {
  const { students } = db;
  const [searchTerm, setSearchTerm] = useState('');
  const [selectedClass, setSelectedClass] = useState('ALL');
  const [selectedSection, setSelectedSection] = useState('ALL');
  const [modalMode, setModalMode] = useState<'create' | 'edit' | 'view' | null>(null);
  const [activeStudent, setActiveStudent] = useState<Student | null>(null);
  const [formAnnualFee, setFormAnnualFee] = useState<number>(24000);

  // Student Profile Designer Modal State
  const [isDesignerModalOpen, setIsDesignerModalOpen] = useState(false);

  // Active custom fields defined by school
  const activeCustomFields = useMemo(() => {
    return (db.studentProfileFields || []).filter((f) => f.enabled);
  }, [db.studentProfileFields]);

  // Fields flagged to show as columns in directory table
  const tableCustomFields = useMemo(() => {
    return activeCustomFields.filter((f) => f.showInTable);
  }, [activeCustomFields]);

  // Quick Student Fee Target Modal State
  const [targetFeeStudent, setTargetFeeStudent] = useState<Student | null>(null);
  const [quickTargetFee, setQuickTargetFee] = useState<number>(24000);
  const [targetFeeToast, setTargetFeeToast] = useState<string | null>(null);
  const [feeModalClassFilter, setFeeModalClassFilter] = useState<string>('ALL');
  const [feeModalStudentSearch, setFeeModalStudentSearch] = useState<string>('');

  // Close open modals on Escape key
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        if (modalMode) setModalMode(null);
        if (targetFeeStudent) setTargetFeeStudent(null);
        if (isDesignerModalOpen) setIsDesignerModalOpen(false);
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [modalMode, targetFeeStudent, isDesignerModalOpen]);

  const targetFeeModalFilteredStudents = useMemo(() => {
    return students.filter((s) => {
      const matchClass = feeModalClassFilter === 'ALL' || s.classGrade === feeModalClassFilter;
      const matchSearch =
        !feeModalStudentSearch ||
        s.name.toLowerCase().includes(feeModalStudentSearch.toLowerCase()) ||
        s.rollNo.toLowerCase().includes(feeModalStudentSearch.toLowerCase()) ||
        s.admissionNo.toLowerCase().includes(feeModalStudentSearch.toLowerCase());
      return matchClass && matchSearch;
    });
  }, [students, feeModalClassFilter, feeModalStudentSearch]);

  const handleSelectTargetFeeModalClass = (cls: string) => {
    setFeeModalClassFilter(cls);
    const matching = cls === 'ALL' ? students : students.filter((s) => s.classGrade === cls);
    if (matching.length > 0 && (!targetFeeStudent || !matching.some((s) => s.id === targetFeeStudent.id))) {
      const targetStd = matching[0];
      const cur = db.studentFeeConfigs?.[targetStd.id] || 24000;
      setTargetFeeStudent(targetStd);
      setQuickTargetFee(cur);
    }
  };

  const handleOpenSetFee = (student: Student) => {
    setFeeModalClassFilter(student.classGrade);
    setFeeModalStudentSearch('');
    setTargetFeeStudent(student);
    setQuickTargetFee(db.studentFeeConfigs?.[student.id] || 24000);
  };

  // Form State
  const [formData, setFormData] = useState<Partial<Student>>({
    name: '',
    admissionNo: '',
    rollNo: '',
    classGrade: 'Grade 10',
    section: 'A',
    gender: 'Male',
    dob: '2010-01-01',
    bloodGroup: 'O+',
    guardianName: '',
    guardianPhone: '',
    guardianEmail: '',
    address: '',
    status: 'Active',
  });

  // Extract unique classes from admin config or students
  const classOptions = useMemo(() => {
    if (db.classes && db.classes.length > 0) {
      return db.classes.map((c) => c.name);
    }
    const list = Array.from(new Set(students.map((s) => s.classGrade))).sort();
    return list.length ? list : ['Grade 5', 'Grade 8', 'Grade 9', 'Grade 10', 'Grade 11', 'Grade 12'];
  }, [db.classes, students]);

  // Dynamic sections available for chosen class in modal
  const formSectionsList = useMemo(() => {
    const matchedClass = db.classes?.find((c) => c.name === formData.classGrade);
    return matchedClass?.sections && matchedClass.sections.length > 0
      ? matchedClass.sections
      : ['A', 'B', 'C', 'D'];
  }, [db.classes, formData.classGrade]);

  // Filter students
  const filteredStudents = useMemo(() => {
    return students.filter((s) => {
      const matchSearch =
        s.name.toLowerCase().includes(searchTerm.toLowerCase()) ||
        s.admissionNo.toLowerCase().includes(searchTerm.toLowerCase()) ||
        s.rollNo.includes(searchTerm) ||
        s.guardianPhone.includes(searchTerm);
      const matchClass = selectedClass === 'ALL' || s.classGrade === selectedClass;
      const matchSection = selectedSection === 'ALL' || s.section === selectedSection;
      return matchSearch && matchClass && matchSection;
    });
  }, [students, searchTerm, selectedClass, selectedSection]);

  const handleOpenCreate = () => {
    const nextNum = students.length + 1;
    setFormData({
      id: `std-${Date.now()}`,
      admissionNo: `ADM-2026-${String(nextNum).padStart(3, '0')}`,
      rollNo: String(nextNum),
      name: '',
      classGrade: selectedClass === 'ALL' ? 'Grade 10' : selectedClass,
      section: selectedSection === 'ALL' ? 'A' : selectedSection,
      gender: 'Male',
      dob: '2010-05-15',
      bloodGroup: 'O+',
      guardianName: '',
      guardianPhone: '+91 98765 ',
      guardianEmail: '',
      address: '',
      admissionDate: new Date().toISOString().split('T')[0],
      status: 'Active',
      customFields: {},
    });
    setFormAnnualFee(24000);
    setModalMode('create');
  };

  const handleOpenEdit = (student: Student) => {
    setFormData({
      ...student,
      customFields: student.customFields ? { ...student.customFields } : {},
    });
    setFormAnnualFee(db.studentFeeConfigs?.[student.id] || 24000);
    setModalMode('edit');
  };

  const handleOpenView = (student: Student) => {
    setActiveStudent(student);
    setModalMode('view');
  };

  const handleSaveTargetFee = (e: React.FormEvent) => {
    e.preventDefault();
    if (!targetFeeStudent) return;
    if (onUpdateStudentFee) {
      onUpdateStudentFee(targetFeeStudent.id, quickTargetFee);
    } else {
      onSaveStudent(targetFeeStudent, quickTargetFee);
    }
    setTargetFeeToast(
      `Updated annual target fee for ${targetFeeStudent.name} to ${db.settings.currency}${quickTargetFee.toLocaleString()}`
    );
    setTargetFeeStudent(null);
    setTimeout(() => setTargetFeeToast(null), 4000);
  };

  const handleSaveForm = (e: React.FormEvent) => {
    e.preventDefault();
    if (!formData.name || !formData.admissionNo) return;

    const studentToSave: Student = {
      id: formData.id || `std-${Date.now()}`,
      admissionNo: formData.admissionNo || '',
      rollNo: formData.rollNo || '01',
      name: formData.name || '',
      classGrade: formData.classGrade || 'Grade 10',
      section: formData.section || 'A',
      gender: (formData.gender as 'Male' | 'Female' | 'Other') || 'Male',
      dob: formData.dob || '2010-01-01',
      bloodGroup: formData.bloodGroup || 'O+',
      guardianName: formData.guardianName || '',
      guardianPhone: formData.guardianPhone || '',
      guardianEmail: formData.guardianEmail || '',
      address: formData.address || '',
      admissionDate: formData.admissionDate || new Date().toISOString().split('T')[0],
      status: (formData.status as 'Active' | 'Alumni' | 'Transferred') || 'Active',
      customFields: formData.customFields || {},
    };

    onSaveStudent(studentToSave, formAnnualFee);
    setModalMode(null);
  };

  const handleExportCSV = () => {
    const headers = [
      'Admission No',
      'Roll No',
      'Student Name',
      'Class',
      'Section',
      'Gender',
      'DOB',
      'Blood Group',
      'Guardian Name',
      'Guardian Phone',
      'Guardian Email',
      ...activeCustomFields.map((f) => f.label),
      'Address',
      'Admission Date',
      'Status',
    ];
    const rows = filteredStudents.map((s) => [
      s.admissionNo,
      s.rollNo,
      s.name,
      s.classGrade,
      s.section,
      s.gender,
      s.dob,
      s.bloodGroup,
      s.guardianName,
      s.guardianPhone,
      s.guardianEmail,
      ...activeCustomFields.map((f) => s.customFields?.[f.id] || ''),
      s.address,
      s.admissionDate,
      s.status,
    ]);

    exportToCSV(`ScholarDesk_Students_${new Date().toISOString().split('T')[0]}.csv`, [
      headers,
      ...rows,
    ]);
  };

  return (
    <div className="space-y-5">
      {/* Top Action Header */}
      <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
        <div>
          <h2 className="text-lg font-bold text-white tracking-tight flex items-center gap-2">
            <GraduationCap className="w-5 h-5 text-blue-400" />
            Student Admissions & Directory
          </h2>
          <p className="text-xs text-slate-400">
            {students.length} students enrolled in local desktop database
          </p>
        </div>

        <div className="flex items-center gap-2 flex-wrap">
          <button
            type="button"
            onClick={() => setIsDesignerModalOpen(true)}
            className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-indigo-600/20 hover:bg-indigo-600/35 text-indigo-300 hover:text-indigo-200 text-xs font-semibold border border-indigo-500/40 hover:border-indigo-500/60 shadow-sm transition active:scale-95 cursor-pointer"
            title="Design student profile form fields and add custom text requirements"
          >
            <Palette className="w-3.5 h-3.5 text-indigo-400" />
            <span>Profile Designer</span>
          </button>
          <button
            onClick={handleExportCSV}
            className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-slate-800 hover:bg-slate-750 text-slate-300 text-xs font-medium border border-slate-700 transition"
          >
            <FileSpreadsheet className="w-3.5 h-3.5 text-emerald-400" />
            <span>Export CSV</span>
          </button>
          <button
            onClick={() => {
              const initialClass = selectedClass === 'ALL' ? 'ALL' : selectedClass;
              setFeeModalClassFilter(initialClass);
              setFeeModalStudentSearch('');
              const matching = initialClass === 'ALL' ? students : students.filter((s) => s.classGrade === initialClass);
              const first = matching[0] || students[0];
              if (first) {
                setTargetFeeStudent(first);
                setQuickTargetFee(db.studentFeeConfigs?.[first.id] || 24000);
              }
            }}
            className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-slate-800 hover:bg-slate-750 text-teal-300 text-xs font-semibold border border-teal-700/60 hover:border-teal-500/80 transition cursor-pointer shadow-sm"
            title="Set annual target fee for students"
          >
            <Receipt className="w-3.5 h-3.5 text-teal-400" />
            <span>Set Target Fee</span>
          </button>
          <button
            onClick={handleOpenCreate}
            className="flex items-center gap-1.5 px-3.5 py-1.5 rounded-lg bg-blue-600 hover:bg-blue-500 text-white text-xs font-semibold shadow-md shadow-blue-900/30 transition active:scale-95"
          >
            <PlusCircle className="w-4 h-4" />
            <span>New Admission</span>
          </button>
        </div>
      </div>

      {/* Target Fee Toast */}
      {targetFeeToast && (
        <div className="p-3 rounded-xl bg-teal-950/80 border border-teal-500/50 text-teal-200 text-xs flex items-center justify-between shadow-lg animate-in fade-in">
          <div className="flex items-center gap-2">
            <CheckCircle2 className="w-4 h-4 text-teal-400 shrink-0" />
            <span>{targetFeeToast}</span>
          </div>
          <button
            onClick={() => setTargetFeeToast(null)}
            className="text-teal-400 hover:text-white p-1"
          >
            <X className="w-3.5 h-3.5" />
          </button>
        </div>
      )}

      {/* Filter & Search Bar */}
      <div className="p-3.5 rounded-xl bg-slate-850 border border-slate-800 flex flex-col md:flex-row items-center gap-3">
        {/* Search */}
        <div className="relative flex-1 w-full">
          <Search className="w-4 h-4 absolute left-3 top-2.5 text-slate-400" />
          <input
            type="text"
            placeholder="Search by student name, roll no, admission ID, or parent phone..."
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
            className="w-full pl-9 pr-4 py-1.5 rounded-lg bg-slate-900 border border-slate-700 text-slate-200 placeholder-slate-500 text-xs focus:outline-none focus:border-blue-500"
          />
        </div>

        {/* Class Filter */}
        <div className="flex items-center gap-2 w-full md:w-auto">
          <select
            value={selectedClass}
            onChange={(e) => setSelectedClass(e.target.value)}
            className="px-3 py-1.5 rounded-lg bg-slate-900 border border-slate-700 text-slate-300 text-xs focus:outline-none focus:border-blue-500"
          >
            <option value="ALL">All Classes</option>
            {classOptions.map((c) => (
              <option key={c} value={c}>
                {c}
              </option>
            ))}
          </select>

          {/* Section Filter */}
          <select
            value={selectedSection}
            onChange={(e) => setSelectedSection(e.target.value)}
            className="px-3 py-1.5 rounded-lg bg-slate-900 border border-slate-700 text-slate-300 text-xs focus:outline-none focus:border-blue-500"
          >
            <option value="ALL">All Sections</option>
            <option value="A">Section A</option>
            <option value="B">Section B</option>
            <option value="C">Section C</option>
          </select>
        </div>
      </div>

      {/* Students Data Table */}
      <div className="bg-slate-850 border border-slate-800 rounded-2xl overflow-hidden shadow-sm">
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs text-slate-300">
            <thead className="bg-slate-900/90 text-slate-400 border-b border-slate-800 uppercase tracking-wider font-semibold text-[11px]">
              <tr>
                <th className="py-3 px-4">Adm No</th>
                <th className="py-3 px-4">Roll</th>
                <th className="py-3 px-4">Student Name</th>
                <th className="py-3 px-4">Class & Sec</th>
                <th className="py-3 px-4">Annual Target Fee</th>
                {tableCustomFields.map((f) => (
                  <th key={f.id} className="py-3 px-4 text-indigo-300">
                    {f.label}
                  </th>
                ))}
                <th className="py-3 px-4">Gender</th>
                <th className="py-3 px-4">Guardian & Phone</th>
                <th className="py-3 px-4">Status</th>
                <th className="py-3 px-4 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-800/60">
              {filteredStudents.length === 0 ? (
                <tr>
                  <td colSpan={9 + tableCustomFields.length} className="py-8 text-center text-slate-500 text-xs">
                    No student records found matching filters.
                  </td>
                </tr>
              ) : (
                filteredStudents.map((std) => (
                  <tr key={std.id} className="hover:bg-slate-800/40 transition">
                    <td className="py-3 px-4 font-mono font-medium text-blue-400">
                      {std.admissionNo}
                    </td>
                    <td className="py-3 px-4 font-bold text-slate-200">{std.rollNo}</td>
                    <td className="py-3 px-4 font-semibold text-white">
                      <div className="flex items-center gap-2">
                        <div className="w-6 h-6 rounded-full bg-blue-600/30 text-blue-400 flex items-center justify-center font-bold text-[10px]">
                          {std.name.charAt(0)}
                        </div>
                        <span>{std.name}</span>
                      </div>
                    </td>
                    <td className="py-3 px-4 font-medium text-slate-300">
                      {std.classGrade} - {std.section}
                    </td>
                    <td className="py-3 px-4">
                      <div className="flex items-center gap-1.5">
                        <span className="font-mono font-bold text-teal-400">
                          {db.settings.currency}
                          {(db.studentFeeConfigs?.[std.id] || 24000).toLocaleString()}
                        </span>
                        <button
                          type="button"
                          onClick={() => handleOpenSetFee(std)}
                          className="p-1 rounded-md bg-slate-800 hover:bg-teal-600/20 text-slate-400 hover:text-teal-300 border border-slate-700/60 hover:border-teal-500/40 transition cursor-pointer"
                          title={`Set / update annual target fee for ${std.name}`}
                        >
                          <Pencil className="w-3 h-3" />
                        </button>
                      </div>
                    </td>
                    {tableCustomFields.map((f) => {
                      const val = std.customFields?.[f.id];
                      return (
                        <td key={f.id} className="py-3 px-4 font-medium text-slate-300">
                          {val ? (
                            <span className="truncate max-w-[140px] block font-mono text-[11px] text-indigo-300">
                              {val}
                            </span>
                          ) : (
                            <span className="text-slate-600 font-mono text-[11px]">—</span>
                          )}
                        </td>
                      );
                    })}
                    <td className="py-3 px-4 text-slate-400">{std.gender}</td>
                    <td className="py-3 px-4">
                      <div className="text-slate-200">{std.guardianName}</div>
                      <div className="text-[10px] text-slate-400 font-mono">{std.guardianPhone}</div>
                    </td>
                    <td className="py-3 px-4">
                      <span
                        className={`px-2 py-0.5 rounded text-[10px] font-semibold ${
                          std.status === 'Active'
                            ? 'bg-emerald-500/15 text-emerald-400'
                            : 'bg-slate-700 text-slate-300'
                        }`}
                      >
                        {std.status}
                      </span>
                    </td>
                    <td className="py-3 px-4 text-right">
                      <div className="flex items-center justify-end gap-1">
                        <button
                          onClick={() => handleOpenSetFee(std)}
                          title={`Set / Edit Annual Target Fee for ${std.name}`}
                          className="p-1.5 rounded-lg hover:bg-teal-500/20 text-teal-400 hover:text-teal-300 transition"
                        >
                          <Receipt className="w-4 h-4" />
                        </button>
                        <button
                          onClick={() => {
                            const msg = `Dear ${std.guardianName || 'Parent'},\nGreetings from ${db.settings.name}. Regarding your ward ${std.name} (Class: ${std.classGrade} - ${std.section}, Roll: ${std.rollNo}):\n\n`;
                            openWhatsAppChat(
                              std.guardianPhone,
                              msg,
                              db.settings.whatsappCountryCode || '91',
                              'scholar_whatsapp_tab',
                              db.settings.whatsappRoute || 'web'
                            );
                          }}
                          title="Message Parent on WhatsApp"
                          className="p-1.5 rounded-lg hover:bg-emerald-500/20 text-emerald-400 hover:text-emerald-300 transition"
                        >
                          <WhatsAppIcon className="w-4 h-4" />
                        </button>
                        <button
                          onClick={() => onPrintIDCard(std)}
                          title="Print Student ID Card"
                          className="p-1.5 rounded-lg hover:bg-slate-750 text-blue-400 hover:text-blue-300 transition cursor-pointer"
                        >
                          <IdCard className="w-4 h-4" />
                        </button>
                        <button
                          onClick={() => onPrintAllExamsReport && onPrintAllExamsReport(std)}
                          title={`View & Print All Exams Report for ${std.name}`}
                          className="p-1.5 rounded-lg hover:bg-purple-500/20 text-purple-400 hover:text-purple-300 transition cursor-pointer"
                        >
                          <Award className="w-4 h-4" />
                        </button>
                        <button
                          onClick={() => onPrintProfile && onPrintProfile(std)}
                          title={`Print Profile Dossier for ${std.name} (Clean White Page)`}
                          className="p-1.5 rounded-lg hover:bg-blue-500/20 text-indigo-400 hover:text-indigo-300 transition cursor-pointer"
                        >
                          <Printer className="w-4 h-4" />
                        </button>
                        <button
                          onClick={() => handleOpenView(std)}
                          title="View Profile Details"
                          className="p-1.5 rounded-lg hover:bg-slate-750 text-slate-400 hover:text-slate-200 transition"
                        >
                          <Eye className="w-4 h-4" />
                        </button>
                        <button
                          onClick={() => handleOpenEdit(std)}
                          title="Edit Student Information"
                          className="p-1.5 rounded-lg hover:bg-slate-750 text-slate-400 hover:text-slate-200 transition"
                        >
                          <Edit className="w-4 h-4" />
                        </button>
                        <button
                          onClick={() => {
                            if (confirm(`Are you sure you want to remove ${std.name}?`)) {
                              onDeleteStudent(std.id);
                            }
                          }}
                          title="Delete Student"
                          className="p-1.5 rounded-lg hover:bg-rose-500/20 text-slate-500 hover:text-rose-400 transition"
                        >
                          <Trash2 className="w-4 h-4" />
                        </button>
                      </div>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* Modal: Create or Edit Student */}
      {(modalMode === 'create' || modalMode === 'edit') && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/80 backdrop-blur-sm animate-in fade-in">
          <div className="w-full max-w-2xl bg-slate-900 border border-slate-800 rounded-2xl shadow-2xl overflow-hidden flex flex-col max-h-[92vh]">
            <div className="px-6 py-4 border-b border-slate-800 flex items-center justify-between bg-slate-850">
              <h3 className="font-bold text-white text-sm flex items-center gap-2">
                <GraduationCap className="w-4 h-4 text-blue-400" />
                {modalMode === 'create' ? 'Admit New Student' : 'Edit Student Record'}
              </h3>
              <button
                onClick={() => setModalMode(null)}
                className="text-slate-400 hover:text-white p-1 rounded-lg hover:bg-slate-800"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <form onSubmit={handleSaveForm} className="p-6 overflow-y-auto space-y-4 text-xs">
              <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
                <div>
                  <label className="block text-slate-400 mb-1 font-medium">Admission No *</label>
                  <input
                    type="text"
                    required
                    value={formData.admissionNo || ''}
                    onChange={(e) => setFormData({ ...formData, admissionNo: e.target.value })}
                    className="w-full px-3 py-2 rounded-lg bg-slate-850 border border-slate-700 text-white font-mono focus:border-blue-500 focus:outline-none"
                  />
                </div>
                <div>
                  <label className="block text-slate-400 mb-1 font-medium">Roll Number *</label>
                  <input
                    type="text"
                    required
                    value={formData.rollNo || ''}
                    onChange={(e) => setFormData({ ...formData, rollNo: e.target.value })}
                    className="w-full px-3 py-2 rounded-lg bg-slate-850 border border-slate-700 text-white focus:border-blue-500 focus:outline-none"
                  />
                </div>
                <div>
                  <label className="block text-slate-400 mb-1 font-medium">Full Name *</label>
                  <input
                    type="text"
                    required
                    placeholder="e.g. John Doe"
                    value={formData.name || ''}
                    onChange={(e) => setFormData({ ...formData, name: e.target.value })}
                    className="w-full px-3 py-2 rounded-lg bg-slate-850 border border-slate-700 text-white focus:border-blue-500 focus:outline-none"
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-4 gap-3">
                <div>
                  <label className="block text-slate-400 mb-1 font-medium">Class / Grade *</label>
                  <select
                    value={formData.classGrade || classOptions[0] || 'Grade 10'}
                    onChange={(e) => setFormData({ ...formData, classGrade: e.target.value })}
                    className="w-full px-3 py-2 rounded-lg bg-slate-850 border border-slate-700 text-white focus:border-blue-500 focus:outline-none"
                  >
                    {classOptions.map((g) => (
                      <option key={g} value={g}>
                        {g}
                      </option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="block text-slate-400 mb-1 font-medium">Section *</label>
                  <select
                    value={formData.section || formSectionsList[0] || 'A'}
                    onChange={(e) => setFormData({ ...formData, section: e.target.value })}
                    className="w-full px-3 py-2 rounded-lg bg-slate-850 border border-slate-700 text-white focus:border-blue-500 focus:outline-none"
                  >
                    {formSectionsList.map((sec) => (
                      <option key={sec} value={sec}>
                        Section {sec}
                      </option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="block text-slate-400 mb-1 font-medium">Gender</label>
                  <select
                    value={formData.gender || 'Male'}
                    onChange={(e) =>
                      setFormData({ ...formData, gender: e.target.value as 'Male' | 'Female' | 'Other' })
                    }
                    className="w-full px-3 py-2 rounded-lg bg-slate-850 border border-slate-700 text-white focus:border-blue-500 focus:outline-none"
                  >
                    <option value="Male">Male</option>
                    <option value="Female">Female</option>
                    <option value="Other">Other</option>
                  </select>
                </div>
                <div>
                  <label className="block text-slate-400 mb-1 font-medium">Blood Group</label>
                  <input
                    type="text"
                    placeholder="e.g. O+, A+, B+"
                    value={formData.bloodGroup || ''}
                    onChange={(e) => setFormData({ ...formData, bloodGroup: e.target.value })}
                    className="w-full px-3 py-2 rounded-lg bg-slate-850 border border-slate-700 text-white focus:border-blue-500 focus:outline-none"
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                <div>
                  <label className="block text-slate-400 mb-1 font-medium">Date of Birth</label>
                  <input
                    type="date"
                    value={formData.dob || '2010-01-01'}
                    onChange={(e) => setFormData({ ...formData, dob: e.target.value })}
                    className="w-full px-3 py-2 rounded-lg bg-slate-850 border border-slate-700 text-white focus:border-blue-500 focus:outline-none"
                  />
                </div>
                <div>
                  <label className="block text-slate-400 mb-1 font-medium">Admission Date</label>
                  <input
                    type="date"
                    value={formData.admissionDate || ''}
                    onChange={(e) => setFormData({ ...formData, admissionDate: e.target.value })}
                    className="w-full px-3 py-2 rounded-lg bg-slate-850 border border-slate-700 text-white focus:border-blue-500 focus:outline-none"
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
                <div>
                  <label className="block text-slate-400 mb-1 font-medium">Guardian Name</label>
                  <input
                    type="text"
                    placeholder="Parent / Guardian Name"
                    value={formData.guardianName || ''}
                    onChange={(e) => setFormData({ ...formData, guardianName: e.target.value })}
                    className="w-full px-3 py-2 rounded-lg bg-slate-850 border border-slate-700 text-white focus:border-blue-500 focus:outline-none"
                  />
                </div>
                <div>
                  <label className="block text-slate-400 mb-1 font-medium">Guardian Phone *</label>
                  <input
                    type="text"
                    required
                    placeholder="+91 98765 00000"
                    value={formData.guardianPhone || ''}
                    onChange={(e) => setFormData({ ...formData, guardianPhone: e.target.value })}
                    className="w-full px-3 py-2 rounded-lg bg-slate-850 border border-slate-700 text-white focus:border-blue-500 focus:outline-none"
                  />
                </div>
                <div>
                  <label className="block text-slate-400 mb-1 font-medium">Guardian Email</label>
                  <input
                    type="email"
                    placeholder="parent@example.com"
                    value={formData.guardianEmail || ''}
                    onChange={(e) => setFormData({ ...formData, guardianEmail: e.target.value })}
                    className="w-full px-3 py-2 rounded-lg bg-slate-850 border border-slate-700 text-white focus:border-blue-500 focus:outline-none"
                  />
                </div>
              </div>

              {/* Financial: Annual Target Fee */}
              <div className="p-3.5 rounded-xl bg-slate-850 border border-slate-750 space-y-2">
                <div className="flex items-center justify-between">
                  <label className="text-white font-semibold text-xs flex items-center gap-1.5">
                    <Receipt className="w-3.5 h-3.5 text-teal-400" />
                    <span>Annual Target Tuition Fee ({db.settings.currency})</span>
                  </label>
                  <span className="text-[10px] text-slate-400">Total expected fee for academic session</span>
                </div>
                <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-2">
                  <div className="relative flex-1">
                    <span className="absolute left-3 top-1/2 -translate-y-1/2 font-mono text-slate-400 font-bold text-xs">
                      {db.settings.currency}
                    </span>
                    <input
                      type="number"
                      min={0}
                      step={100}
                      value={formAnnualFee}
                      onChange={(e) => setFormAnnualFee(Math.max(0, Number(e.target.value) || 0))}
                      className="w-full pl-8 pr-3 py-2 rounded-lg bg-slate-900 border border-slate-700 text-white font-mono font-semibold focus:border-teal-500 focus:outline-none text-xs"
                      placeholder="e.g. 24000"
                    />
                  </div>
                  <div className="flex items-center gap-1.5 flex-wrap">
                    {[15000, 20000, 24000, 30000, 40000].map((preset) => (
                      <button
                        key={preset}
                        type="button"
                        onClick={() => setFormAnnualFee(preset)}
                        className={`px-2 py-1.5 rounded-lg text-[10px] font-mono border transition cursor-pointer ${
                          formAnnualFee === preset
                            ? 'bg-teal-600 text-white border-teal-500 font-bold'
                            : 'bg-slate-800 text-slate-300 border-slate-700 hover:text-white'
                        }`}
                      >
                        {db.settings.currency}{preset.toLocaleString()}
                      </button>
                    ))}
                  </div>
                </div>
              </div>

              <div>
                <label className="block text-slate-400 mb-1 font-medium">Residential Address</label>
                <textarea
                  rows={2}
                  placeholder="Street, City, Postal Code"
                  value={formData.address || ''}
                  onChange={(e) => setFormData({ ...formData, address: e.target.value })}
                  className="w-full px-3 py-2 rounded-lg bg-slate-850 border border-slate-700 text-white focus:border-blue-500 focus:outline-none"
                />
              </div>

              {/* Institutional Custom Profile Fields Section */}
              <div className="p-4 rounded-2xl bg-slate-850/90 border border-slate-750 space-y-3">
                <div className="flex items-center justify-between border-b border-slate-750 pb-2.5">
                  <div className="flex items-center gap-2">
                    <Palette className="w-4 h-4 text-indigo-400" />
                    <div>
                      <h4 className="font-bold text-white text-xs">
                        Custom Profile Requirements
                      </h4>
                      <p className="text-[10px] text-slate-400">
                        {activeCustomFields.length} custom institutional field{activeCustomFields.length === 1 ? '' : 's'} configured
                      </p>
                    </div>
                  </div>
                  <button
                    type="button"
                    onClick={() => setIsDesignerModalOpen(true)}
                    className="flex items-center gap-1 px-2.5 py-1 rounded-lg bg-indigo-600/20 hover:bg-indigo-600/30 text-indigo-300 text-[11px] font-semibold border border-indigo-500/30 transition cursor-pointer"
                    title="Add or modify student profile custom fields"
                  >
                    <Sliders className="w-3 h-3 text-indigo-400" />
                    <span>Profile Designer</span>
                  </button>
                </div>

                {activeCustomFields.length === 0 ? (
                  <div className="py-3 text-center text-slate-500 text-xs">
                    <span>No custom profile fields active. </span>
                    <button
                      type="button"
                      onClick={() => setIsDesignerModalOpen(true)}
                      className="text-indigo-400 underline hover:text-indigo-300 font-medium cursor-pointer"
                    >
                      Click here to add text fields as per your requirement.
                    </button>
                  </div>
                ) : (
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                    {activeCustomFields.map((field) => (
                      <div
                        key={field.id}
                        className={field.type === 'textarea' ? 'md:col-span-2' : ''}
                      >
                        <label className="block text-slate-300 mb-1 font-medium text-xs flex items-center justify-between">
                          <span>
                            {field.label} {field.required && <span className="text-rose-400 font-bold">*</span>}
                          </span>
                          <span className="text-[10px] text-slate-500 font-mono">
                            {field.category}
                          </span>
                        </label>

                        {field.type === 'text' && (
                          <input
                            type="text"
                            required={field.required}
                            placeholder={field.placeholder || `Enter ${field.label}`}
                            value={formData.customFields?.[field.id] || ''}
                            onChange={(e) =>
                              setFormData({
                                ...formData,
                                customFields: {
                                  ...(formData.customFields || {}),
                                  [field.id]: e.target.value,
                                },
                              })
                            }
                            className="w-full px-3 py-2 rounded-lg bg-slate-900 border border-slate-700 text-white placeholder:text-slate-600 focus:border-indigo-500 focus:outline-none text-xs"
                          />
                        )}

                        {field.type === 'number' && (
                          <input
                            type="number"
                            required={field.required}
                            placeholder={field.placeholder || `Enter ${field.label}`}
                            value={formData.customFields?.[field.id] || ''}
                            onChange={(e) =>
                              setFormData({
                                ...formData,
                                customFields: {
                                  ...(formData.customFields || {}),
                                  [field.id]: e.target.value,
                                },
                              })
                            }
                            className="w-full px-3 py-2 rounded-lg bg-slate-900 border border-slate-700 text-white placeholder:text-slate-600 focus:border-indigo-500 focus:outline-none text-xs"
                          />
                        )}

                        {field.type === 'date' && (
                          <input
                            type="date"
                            required={field.required}
                            value={formData.customFields?.[field.id] || ''}
                            onChange={(e) =>
                              setFormData({
                                ...formData,
                                customFields: {
                                  ...(formData.customFields || {}),
                                  [field.id]: e.target.value,
                                },
                              })
                            }
                            className="w-full px-3 py-2 rounded-lg bg-slate-900 border border-slate-700 text-white focus:border-indigo-500 focus:outline-none text-xs"
                          />
                        )}

                        {field.type === 'select' && (
                          <select
                            required={field.required}
                            value={formData.customFields?.[field.id] || ''}
                            onChange={(e) =>
                              setFormData({
                                ...formData,
                                customFields: {
                                  ...(formData.customFields || {}),
                                  [field.id]: e.target.value,
                                },
                              })
                            }
                            className="w-full px-3 py-2 rounded-lg bg-slate-900 border border-slate-700 text-white focus:border-indigo-500 focus:outline-none text-xs"
                          >
                            <option value="">{field.placeholder || `-- Select ${field.label} --`}</option>
                            {(field.options || []).map((opt) => (
                              <option key={opt} value={opt}>
                                {opt}
                              </option>
                            ))}
                          </select>
                        )}

                        {field.type === 'textarea' && (
                          <textarea
                            rows={2}
                            required={field.required}
                            placeholder={field.placeholder || `Enter ${field.label}`}
                            value={formData.customFields?.[field.id] || ''}
                            onChange={(e) =>
                              setFormData({
                                ...formData,
                                customFields: {
                                  ...(formData.customFields || {}),
                                  [field.id]: e.target.value,
                                },
                              })
                            }
                            className="w-full px-3 py-2 rounded-lg bg-slate-900 border border-slate-700 text-white placeholder:text-slate-600 focus:border-indigo-500 focus:outline-none text-xs"
                          />
                        )}
                      </div>
                    ))}
                  </div>
                )}
              </div>

              <div className="pt-4 border-t border-slate-800 flex items-center justify-end gap-3">
                <button
                  type="button"
                  onClick={() => setModalMode(null)}
                  className="px-4 py-2 rounded-lg bg-slate-800 hover:bg-slate-750 text-slate-300 font-medium"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="px-5 py-2 rounded-lg bg-blue-600 hover:bg-blue-500 text-white font-semibold shadow-md shadow-blue-900/30"
                >
                  {modalMode === 'create' ? 'Complete Admission' : 'Save Changes'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Modal: View Student Profile */}
      {modalMode === 'view' && activeStudent && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-4 bg-slate-950/80 backdrop-blur-sm animate-in fade-in overflow-y-auto"
          onClick={() => setModalMode(null)}
          role="dialog"
          aria-modal="true"
          aria-labelledby="student-dossier-title"
        >
          <div
            className="w-full max-w-xl bg-slate-900 border border-slate-800 rounded-2xl sm:rounded-3xl shadow-2xl overflow-hidden flex flex-col max-h-[88vh] my-auto animate-in zoom-in-95 duration-150"
            onClick={(e) => e.stopPropagation()}
          >
            {/* Pinned Sticky Header - Guaranteed to stay visible at all times */}
            <div className="px-5 sm:px-6 py-3.5 border-b border-slate-800 flex items-center justify-between bg-slate-850 shrink-0 sticky top-0 z-20 shadow-sm">
              <div className="flex items-center gap-3 min-w-0">
                <div className="w-8 h-8 rounded-xl bg-blue-600/20 text-blue-400 border border-blue-500/30 flex items-center justify-center shrink-0">
                  <GraduationCap className="w-4 h-4" />
                </div>
                <div className="min-w-0">
                  <h3 id="student-dossier-title" className="font-bold text-white text-sm truncate">
                    Student Dossier & Profile
                  </h3>
                  <p className="text-[11px] text-slate-400 truncate">
                    {activeStudent.classGrade} ({activeStudent.section}) • Roll #{activeStudent.rollNo}
                  </p>
                </div>
              </div>
              <div className="flex items-center gap-2 shrink-0">
                <button
                  type="button"
                  onClick={() => {
                    if (onPrintProfile) {
                      onPrintProfile(activeStudent);
                    }
                  }}
                  className="flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-blue-600 hover:bg-blue-500 text-white text-xs font-semibold shadow-sm transition active:scale-95 cursor-pointer"
                  title="Print Profile Dossier (Clean White Page)"
                >
                  <Printer className="w-3.5 h-3.5" />
                  <span className="hidden sm:inline">Print Profile</span>
                </button>
                <button
                  type="button"
                  onClick={() => setModalMode(null)}
                  className="flex items-center justify-center w-8 h-8 rounded-xl bg-slate-800 hover:bg-rose-500/25 text-slate-300 hover:text-rose-400 border border-slate-700/80 hover:border-rose-500/50 text-xs font-semibold transition active:scale-95 cursor-pointer"
                  title="Close Profile (Esc)"
                  aria-label="Close Profile"
                >
                  <X className="w-4 h-4 stroke-[2.5]" />
                </button>
              </div>
            </div>

            {/* Scrollable Content Body - Smooth internal scroll without pushing header offscreen */}
            <div className="p-5 sm:p-6 overflow-y-auto space-y-4 text-xs text-slate-300 flex-1">
              <div className="flex items-center gap-4 pb-4 border-b border-slate-800">
                <div className="w-14 h-14 rounded-2xl bg-blue-600/30 text-blue-400 flex items-center justify-center text-xl font-black shrink-0 shadow-inner">
                  {activeStudent.name.charAt(0)}
                </div>
                <div className="min-w-0 flex-1">
                  <div className="flex items-center gap-2 flex-wrap">
                    <h4 className="text-base font-bold text-white truncate">{activeStudent.name}</h4>
                    <span
                      className={`px-2 py-0.5 rounded-full text-[10px] font-semibold border ${
                        activeStudent.status === 'Active'
                          ? 'bg-emerald-500/20 text-emerald-400 border-emerald-500/30'
                          : 'bg-slate-700/50 text-slate-300 border-slate-600'
                      }`}
                    >
                      {activeStudent.status}
                    </span>
                  </div>
                  <p className="text-slate-400 text-xs mt-0.5">
                    {activeStudent.classGrade} ({activeStudent.section}) • Roll #{activeStudent.rollNo} • Gender: {activeStudent.gender}
                  </p>
                  <p className="font-mono text-blue-400 text-[11px] mt-0.5">
                    Admission ID: {activeStudent.admissionNo} • Adm Date: {activeStudent.admissionDate}
                  </p>
                </div>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div className="p-3 rounded-xl bg-slate-850 border border-slate-800">
                  <span className="text-slate-500 block text-[10px] uppercase font-bold tracking-wider">Date of Birth</span>
                  <span className="font-semibold text-slate-200 text-xs mt-0.5 block">{activeStudent.dob}</span>
                </div>
                <div className="p-3 rounded-xl bg-slate-850 border border-slate-800">
                  <span className="text-slate-500 block text-[10px] uppercase font-bold tracking-wider">Blood Group</span>
                  <span className="font-semibold text-rose-400 text-xs mt-0.5 block">{activeStudent.bloodGroup || 'Not Recorded'}</span>
                </div>
                <div className="p-3 rounded-xl bg-slate-850 border border-slate-800">
                  <span className="text-slate-500 block text-[10px] uppercase font-bold tracking-wider">Guardian Name</span>
                  <span className="font-semibold text-slate-200 text-xs mt-0.5 block">{activeStudent.guardianName}</span>
                </div>
                <div className="p-3 rounded-xl bg-slate-850 border border-slate-800">
                  <span className="text-slate-500 block text-[10px] uppercase font-bold tracking-wider">Contact Phone</span>
                  <span className="font-semibold font-mono text-slate-200 text-xs mt-0.5 block">{activeStudent.guardianPhone}</span>
                </div>
                <div className="p-3 rounded-xl bg-slate-850 border border-slate-800 flex items-center justify-between col-span-2 sm:col-span-1">
                  <div>
                    <span className="text-slate-500 block text-[10px] uppercase font-bold tracking-wider">Annual Target Fee</span>
                    <span className="font-semibold font-mono text-teal-400 text-sm block mt-0.5">
                      {db.settings.currency}
                      {(db.studentFeeConfigs?.[activeStudent.id] || 24000).toLocaleString()}
                    </span>
                  </div>
                  <button
                    type="button"
                    onClick={() => {
                      setModalMode(null);
                      handleOpenSetFee(activeStudent);
                    }}
                    className="flex items-center gap-1 px-2.5 py-1.5 rounded-lg bg-teal-600/20 hover:bg-teal-600/30 text-teal-300 text-[11px] font-semibold border border-teal-500/30 transition cursor-pointer"
                    title="Change annual target fee"
                  >
                    <Pencil className="w-3 h-3" />
                    <span>Edit Fee</span>
                  </button>
                </div>
                <div className="p-3 rounded-xl bg-slate-850 border border-slate-800 col-span-2 sm:col-span-1">
                  <span className="text-slate-500 block text-[10px] uppercase font-bold tracking-wider">Guardian Email</span>
                  <span className="text-slate-200 text-xs mt-0.5 block truncate">{activeStudent.guardianEmail || 'Not provided'}</span>
                </div>
              </div>

              <div className="p-3 rounded-xl bg-slate-850 border border-slate-800">
                <span className="text-slate-500 block text-[10px] uppercase font-bold tracking-wider">Residential Address</span>
                <span className="text-slate-200 text-xs mt-0.5 block">{activeStudent.address || 'Campus resident'}</span>
              </div>

              {/* Custom Institutional Attributes */}
              {activeCustomFields.length > 0 && (
                <div className="p-3.5 rounded-xl bg-slate-850 border border-slate-800 space-y-2.5">
                  <div className="flex items-center justify-between border-b border-slate-800 pb-2">
                    <span className="text-[11px] font-bold text-slate-300 uppercase tracking-wider flex items-center gap-1.5">
                      <Palette className="w-3.5 h-3.5 text-indigo-400" />
                      <span>Custom Profile Details</span>
                    </span>
                    <button
                      type="button"
                      onClick={() => {
                        setModalMode(null);
                        handleOpenEdit(activeStudent);
                      }}
                      className="text-[10px] text-indigo-400 hover:text-indigo-300 underline cursor-pointer"
                    >
                      Edit Details
                    </button>
                  </div>
                  <div className="grid grid-cols-2 gap-2">
                    {activeCustomFields.map((field) => {
                      const val = activeStudent.customFields?.[field.id];
                      return (
                        <div
                          key={field.id}
                          className={`p-2.5 rounded-xl bg-slate-900 border border-slate-800/80 ${
                            field.type === 'textarea' ? 'col-span-2' : ''
                          }`}
                        >
                          <span className="text-slate-500 block text-[9px] uppercase font-bold tracking-wider">
                            {field.label}
                          </span>
                          <span className="font-semibold text-slate-200 text-xs mt-0.5 block">
                            {val ? val : <span className="text-slate-600 font-normal italic">Not recorded</span>}
                          </span>
                        </div>
                      );
                    })}
                  </div>
                </div>
              )}
              {/* Academic Examinations Quick Preview */}
              {(() => {
                const studentExams = (db.exams || []).filter((e) => e.studentId === activeStudent.id);
                return (
                  <div className="p-3.5 rounded-xl bg-slate-850 border border-slate-800 flex flex-col sm:flex-row sm:items-center justify-between gap-2.5">
                    <div>
                      <span className="text-[11px] font-bold text-slate-200 flex items-center gap-1.5">
                        <Award className="w-3.5 h-3.5 text-purple-400" />
                        <span>Consolidated Academic Exams Record</span>
                      </span>
                      <span className="text-[11px] text-slate-400 block mt-0.5">
                        {studentExams.length > 0
                          ? `${studentExams.length} ${studentExams.length === 1 ? 'exam' : 'exams'} recorded — view all subjects & max marks in a single printable table`
                          : 'No exam records entered yet for this student'}
                      </span>
                    </div>
                    <button
                      type="button"
                      onClick={() => onPrintAllExamsReport && onPrintAllExamsReport(activeStudent)}
                      className="px-3 py-1.5 rounded-lg bg-purple-600/20 hover:bg-purple-600/35 text-purple-300 hover:text-white text-xs font-semibold border border-purple-500/40 transition flex items-center gap-1.5 shrink-0 cursor-pointer"
                    >
                      <Award className="w-3.5 h-3.5 text-purple-400" />
                      <span>All Exams Table ({studentExams.length})</span>
                    </button>
                  </div>
                );
              })()}
            </div>

            {/* Pinned Sticky Bottom Actions Bar - Always visible */}
            <div className="px-5 sm:px-6 py-3 border-t border-slate-800 bg-slate-850/95 flex items-center justify-between gap-2 shrink-0 sticky bottom-0 z-20">
              <button
                type="button"
                onClick={() => setModalMode(null)}
                className="px-3.5 py-2 rounded-xl bg-slate-800 hover:bg-rose-500/20 text-slate-300 hover:text-rose-300 font-semibold text-xs border border-slate-700 hover:border-rose-500/40 transition active:scale-95 cursor-pointer flex items-center gap-1.5"
              >
                <X className="w-3.5 h-3.5 text-slate-400 stroke-[2.5]" />
                <span>Close</span>
              </button>
              <div className="flex items-center gap-2 flex-wrap justify-end">
                <button
                  type="button"
                  onClick={() => {
                    if (onPrintAllExamsReport) {
                      onPrintAllExamsReport(activeStudent);
                    }
                  }}
                  className="px-3.5 py-2 rounded-xl bg-purple-600 hover:bg-purple-500 text-white font-semibold text-xs flex items-center gap-1.5 transition active:scale-95 cursor-pointer shadow-md shadow-purple-900/30"
                  title="Open All-Exams Consolidated Subjects & Max Marks Report"
                >
                  <Award className="w-3.5 h-3.5" />
                  <span>All Exams Report</span>
                </button>
                <button
                  type="button"
                  onClick={() => {
                    if (onPrintProfile) {
                      onPrintProfile(activeStudent);
                    }
                  }}
                  className="px-3.5 py-2 rounded-xl bg-blue-600 hover:bg-blue-500 text-white font-semibold text-xs flex items-center gap-1.5 transition active:scale-95 cursor-pointer shadow-md shadow-blue-900/30"
                  title="Print Student Profile on Clean White Page"
                >
                  <Printer className="w-3.5 h-3.5" />
                  <span>Print Profile (White Page)</span>
                </button>
                <button
                  type="button"
                  onClick={() => {
                    onPrintIDCard(activeStudent);
                  }}
                  className="px-3 py-2 rounded-xl bg-slate-800 hover:bg-slate-750 text-blue-300 hover:text-white font-semibold text-xs flex items-center gap-1.5 border border-slate-700 transition active:scale-95 cursor-pointer shadow-sm"
                  title="Print Student ID Badge Card"
                >
                  <IdCard className="w-3.5 h-3.5 text-blue-400" />
                  <span className="hidden sm:inline">ID Card</span>
                </button>
                <button
                  type="button"
                  onClick={() => {
                    const msg = `Dear ${activeStudent.guardianName || 'Parent'},\nGreetings from ${db.settings.name}. Regarding your ward ${activeStudent.name} (Class: ${activeStudent.classGrade} - ${activeStudent.section}, Roll: ${activeStudent.rollNo}):\n\n`;
                    openWhatsAppChat(
                      activeStudent.guardianPhone,
                      msg,
                      db.settings.whatsappCountryCode || '91',
                      'scholar_whatsapp_tab',
                      db.settings.whatsappRoute || 'web'
                    );
                  }}
                  className="px-3 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white font-semibold text-xs flex items-center gap-1.5 transition active:scale-95 shadow-sm cursor-pointer"
                  title="Message Guardian on WhatsApp"
                >
                  <WhatsAppIcon className="w-3.5 h-3.5" />
                  <span className="hidden sm:inline">WhatsApp</span>
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Modal: Set Student Annual Target Fee */}
      {targetFeeStudent && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/80 backdrop-blur-sm animate-in fade-in">
          <div className="w-full max-w-lg bg-slate-900 border border-slate-800 rounded-2xl shadow-2xl overflow-hidden flex flex-col max-h-[92vh]">
            <div className="px-6 py-4 border-b border-slate-800 flex items-center justify-between bg-slate-850">
              <h3 className="font-bold text-white text-sm flex items-center gap-2">
                <Receipt className="w-4 h-4 text-teal-400" />
                <span>Set Student Annual Target Fee</span>
              </h3>
              <button
                onClick={() => setTargetFeeStudent(null)}
                className="text-slate-400 hover:text-white p-1 rounded-lg hover:bg-slate-800"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <form onSubmit={handleSaveTargetFee} className="p-6 overflow-y-auto space-y-4 text-xs">
              {/* 1. Class Selection */}
              <div>
                <div className="flex items-center justify-between mb-1.5">
                  <label className="text-slate-300 font-semibold text-xs flex items-center gap-1.5">
                    <span>1. Select Class / Grade *</span>
                  </label>
                  <span className="text-[11px] text-teal-400 font-medium">
                    {targetFeeModalFilteredStudents.length} {targetFeeModalFilteredStudents.length === 1 ? 'student' : 'students'} shown
                  </span>
                </div>

                {/* Class Filter Pills */}
                <div className="flex flex-wrap items-center gap-1.5 mb-2">
                  <button
                    type="button"
                    onClick={() => handleSelectTargetFeeModalClass('ALL')}
                    className={`px-2.5 py-1 rounded-lg text-xs font-medium border transition cursor-pointer ${
                      feeModalClassFilter === 'ALL'
                        ? 'bg-teal-600 text-white border-teal-500 shadow-sm shadow-teal-900/40'
                        : 'bg-transparent text-slate-400 border-slate-700 hover:text-white hover:border-teal-500/50 hover:bg-teal-600/10'
                    }`}
                  >
                    All Classes ({students.length})
                  </button>
                  {classOptions.map((cls) => {
                    const count = students.filter((s) => s.classGrade === cls).length;
                    const isSelected = feeModalClassFilter === cls;
                    return (
                      <button
                        key={cls}
                        type="button"
                        onClick={() => handleSelectTargetFeeModalClass(cls)}
                        className={`px-2.5 py-1 rounded-lg text-xs font-medium border transition cursor-pointer ${
                          isSelected
                            ? 'bg-teal-600 text-white border-teal-500 shadow-sm shadow-teal-900/40'
                            : 'bg-transparent text-slate-400 border-slate-700 hover:text-white hover:border-teal-500/50 hover:bg-teal-600/10'
                        }`}
                      >
                        {cls} ({count})
                      </button>
                    );
                  })}
                </div>
              </div>

              {/* 2. Student Selection List Box (Like Payment Record) */}
              <div>
                <div className="flex items-center justify-between mb-1">
                  <label className="text-slate-300 font-semibold text-xs">
                    2. Select Student *
                  </label>
                  <span className="text-[10px] text-slate-400">
                    Click a student to set their annual fee target
                  </span>
                </div>

                {/* List Box Container */}
                <div className="w-full bg-transparent border border-slate-700 rounded-xl overflow-hidden shadow-inner focus-within:border-teal-500 focus-within:ring-1 focus-within:ring-teal-500">
                  {/* Search inside listbox */}
                  {students.length > 3 && (
                    <div className="p-2 border-b border-slate-800 bg-transparent flex items-center gap-2">
                      <Search className="w-3.5 h-3.5 text-slate-400 shrink-0" />
                      <input
                        type="text"
                        placeholder="Search student by name, roll no, or admission no..."
                        value={feeModalStudentSearch}
                        onChange={(e) => setFeeModalStudentSearch(e.target.value)}
                        className="w-full bg-transparent border-0 text-white text-xs placeholder-slate-500 focus:outline-none"
                      />
                      {feeModalStudentSearch && (
                        <button
                          type="button"
                          onClick={() => setFeeModalStudentSearch('')}
                          className="text-slate-400 hover:text-white"
                        >
                          <X className="w-3.5 h-3.5" />
                        </button>
                      )}
                    </div>
                  )}

                  {/* Scrollable Student List */}
                  <div className="max-h-44 overflow-y-auto divide-y divide-slate-800/60 bg-transparent">
                    {targetFeeModalFilteredStudents.length === 0 ? (
                      <div className="p-4 text-center text-slate-500 text-xs bg-transparent">
                        No students found for {feeModalClassFilter === 'ALL' ? 'the search' : feeModalClassFilter}.
                      </div>
                    ) : (
                      targetFeeModalFilteredStudents.map((s) => {
                        const isSelected = targetFeeStudent.id === s.id;
                        const curFee = db.studentFeeConfigs?.[s.id] || 24000;
                        return (
                          <div
                            key={s.id}
                            role="option"
                            aria-selected={isSelected}
                            onClick={() => {
                              setTargetFeeStudent(s);
                              setQuickTargetFee(curFee);
                            }}
                            className={`px-3 py-2 text-xs flex items-center justify-between cursor-pointer transition select-none ${
                              isSelected
                                ? 'bg-teal-600 text-white font-medium border-l-4 border-l-teal-300 shadow-sm shadow-teal-900/30'
                                : 'bg-transparent text-slate-300 hover:bg-teal-600/20 hover:text-white'
                            }`}
                          >
                            <div className="flex items-center gap-2.5 min-w-0">
                              <span
                                className={`w-6 h-6 rounded-full flex items-center justify-center text-[10px] font-bold shrink-0 ${
                                  isSelected
                                    ? 'bg-white text-teal-700'
                                    : 'bg-slate-800/80 text-slate-300 border border-slate-700/60'
                                }`}
                              >
                                {s.rollNo}
                              </span>
                              <div className="truncate">
                                <div className={`truncate font-medium ${isSelected ? 'text-white font-semibold' : 'text-slate-200'}`}>
                                  {s.name}
                                </div>
                                <div className={`text-[10px] ${isSelected ? 'text-teal-100' : 'text-slate-400'}`}>
                                  {s.classGrade} ({s.section}) • Adm: {s.admissionNo}
                                </div>
                              </div>
                            </div>

                            <div className="flex items-center gap-2 shrink-0 ml-2">
                              <span
                                className={`text-[10px] px-2 py-0.5 rounded-full font-mono font-medium ${
                                  isSelected
                                    ? 'bg-teal-700 text-white border border-teal-400/50'
                                    : 'bg-teal-950/70 text-teal-300 border border-teal-800/60'
                                }`}
                              >
                                Target: {db.settings.currency}{curFee.toLocaleString()}
                              </span>
                              {isSelected && (
                                <CheckCircle2 className="w-4 h-4 text-white shrink-0" />
                              )}
                            </div>
                          </div>
                        );
                      })
                    )}
                  </div>
                </div>
              </div>

              {/* Student Identification Banner */}
              <div className="p-3.5 rounded-xl bg-slate-850 border border-slate-750 space-y-1">
                <div className="flex items-center justify-between">
                  <span className="font-bold text-white text-sm">{targetFeeStudent.name}</span>
                  <span className="px-2 py-0.5 rounded bg-blue-600/20 text-blue-300 font-mono text-[10px] border border-blue-500/30">
                    Roll #{targetFeeStudent.rollNo}
                  </span>
                </div>
                <p className="text-[11px] text-slate-400">
                  {targetFeeStudent.classGrade} ({targetFeeStudent.section}) • Admission #{targetFeeStudent.admissionNo}
                </p>
                <p className="text-[10px] text-teal-400 font-mono">
                  Current Target Fee: {db.settings.currency}{(db.studentFeeConfigs?.[targetFeeStudent.id] || 24000).toLocaleString()}
                </p>
              </div>

              {/* Annual Target Fee Input */}
              <div>
                <label className="text-slate-300 font-semibold block mb-1.5">
                  Annual Target Tuition Fee ({db.settings.currency}) *
                </label>
                <div className="relative">
                  <span className="absolute left-3 top-1/2 -translate-y-1/2 font-mono text-slate-400 font-bold text-sm">
                    {db.settings.currency}
                  </span>
                  <input
                    type="number"
                    required
                    min={0}
                    step={100}
                    value={quickTargetFee}
                    onChange={(e) => setQuickTargetFee(Math.max(0, Number(e.target.value) || 0))}
                    className="w-full pl-8 pr-3 py-2.5 rounded-xl bg-slate-950 border border-slate-700 text-white font-mono text-sm font-bold focus:border-teal-500 focus:outline-none"
                    placeholder="e.g. 24000"
                  />
                </div>
                <p className="text-[10px] text-slate-500 mt-1">
                  Expected academic session fee for this student. Updates billing calculations and fee receipts automatically.
                </p>
              </div>

              {/* Presets */}
              <div>
                <span className="text-[10px] text-slate-400 block mb-1.5">Quick Presets:</span>
                <div className="grid grid-cols-5 gap-1.5">
                  {[15000, 20000, 24000, 30000, 40000].map((preset) => (
                    <button
                      key={preset}
                      type="button"
                      onClick={() => setQuickTargetFee(preset)}
                      className={`py-1.5 px-1 rounded-lg text-center font-mono text-[10px] border transition cursor-pointer ${
                        quickTargetFee === preset
                          ? 'bg-teal-600 text-white border-teal-500 font-bold'
                          : 'bg-slate-800 text-slate-300 border-slate-700 hover:text-white'
                      }`}
                    >
                      {db.settings.currency}{preset.toLocaleString()}
                    </button>
                  ))}
                </div>
              </div>

              {/* Action buttons */}
              <div className="pt-3 border-t border-slate-800 flex items-center justify-between">
                {onNavigateToFees ? (
                  <button
                    type="button"
                    onClick={() => {
                      setTargetFeeStudent(null);
                      onNavigateToFees();
                    }}
                    className="text-[11px] text-indigo-400 hover:text-indigo-300 underline cursor-pointer"
                  >
                    Open Fees Ledger →
                  </button>
                ) : (
                  <div />
                )}
                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={() => setTargetFeeStudent(null)}
                    className="px-4 py-2 rounded-lg bg-slate-800 hover:bg-slate-750 text-slate-300 font-medium"
                  >
                    Cancel
                  </button>
                  <button
                    type="submit"
                    className="px-5 py-2 rounded-lg bg-teal-600 hover:bg-teal-500 text-white font-semibold shadow-md shadow-teal-900/30 cursor-pointer"
                  >
                    Save Target Fee
                  </button>
                </div>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Modal: Student Profile Field Designer */}
      <StudentProfileDesignerModal
        isOpen={isDesignerModalOpen}
        onClose={() => setIsDesignerModalOpen(false)}
        fields={db.studentProfileFields || []}
        onSaveFields={(updatedFields) => {
          if (onUpdateProfileFields) {
            onUpdateProfileFields(updatedFields);
          }
        }}
        currency={db.settings.currency}
      />
    </div>
  );
};
