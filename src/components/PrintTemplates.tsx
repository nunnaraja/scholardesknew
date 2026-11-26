import React from 'react';
import {
  ExamDefinition,
  ExamResult,
  FeePayment,
  SchoolSettings,
  Student,
  StudentCustomFieldDefinition,
} from '../types';
import { Award, FileSpreadsheet, FileText, Printer, Shield, X } from 'lucide-react';
import { calculateGrade, exportToCSV } from '../services/storage';

// Printable ID Card Modal
interface StudentIDCardModalProps {
  student: Student | null;
  settings: SchoolSettings;
  customFieldDefinitions?: StudentCustomFieldDefinition[];
  isOpen: boolean;
  onClose: () => void;
}

export const StudentIDCardModal: React.FC<StudentIDCardModalProps> = ({
  student,
  settings,
  customFieldDefinitions,
  isOpen,
  onClose,
}) => {
  if (!isOpen || !student) return null;

  const handlePrint = () => {
    window.print();
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/80 backdrop-blur-sm animate-in fade-in">
      <div className="w-full max-w-md bg-slate-900 border border-slate-800 rounded-2xl shadow-2xl overflow-hidden flex flex-col">
        {/* Controls (hidden during print) */}
        <div className="no-print px-5 py-3 border-b border-slate-800 flex items-center justify-between bg-slate-850">
          <div className="flex items-center gap-2">
            <Award className="w-4 h-4 text-blue-400" />
            <span className="font-semibold text-white text-xs">Print Official Student ID Card</span>
          </div>
          <div className="flex items-center gap-2">
            <button
              onClick={handlePrint}
              className="flex items-center gap-1.5 px-3 py-1 bg-blue-600 hover:bg-blue-500 text-white rounded-lg text-xs font-semibold shadow transition"
            >
              <Printer className="w-3.5 h-3.5" />
              <span>Print Card</span>
            </button>
            <button
              onClick={onClose}
              className="text-slate-400 hover:text-white p-1 rounded-lg hover:bg-slate-800"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        </div>

        {/* Printable Card Area */}
        <div className="p-6 flex justify-center bg-slate-950">
          <div className="print-sheet w-[320px] bg-white text-slate-900 rounded-2xl shadow-xl overflow-hidden border-2 border-slate-300 relative flex flex-col">
            {/* Top School Header */}
            <div className="bg-gradient-to-r from-blue-900 via-indigo-900 to-blue-950 text-white p-3 text-center border-b-2 border-amber-400">
              <div className="flex items-center justify-center gap-2 mb-1">
                <div className="w-6 h-6 rounded-md bg-amber-400 text-blue-950 font-black flex items-center justify-center text-[10px]">
                  {settings.logoText || 'SCH'}
                </div>
                <h3 className="font-bold text-xs uppercase tracking-tight leading-tight line-clamp-1">
                  {settings.name}
                </h3>
              </div>
              <p className="text-[9px] text-blue-200 tracking-wide">
                STUDENT IDENTIFICATION CARD • {settings.academicYear}
              </p>
            </div>

            {/* Photo & Main Details */}
            <div className="p-4 flex flex-col items-center flex-1">
              <div className="w-20 h-24 rounded-lg bg-slate-100 border-2 border-blue-800 flex flex-col items-center justify-center mb-3 shadow-inner overflow-hidden">
                <span className="text-2xl">🎓</span>
                <span className="text-[8px] font-bold text-slate-400 uppercase mt-1">Photo</span>
              </div>

              <h4 className="font-extrabold text-sm text-slate-900 text-center tracking-tight leading-tight">
                {student.name}
              </h4>
              <p className="text-[11px] font-semibold text-blue-700 mt-0.5">
                {student.classGrade} — Sec {student.section}
              </p>

              <div className="w-full mt-3 space-y-1 text-[10px] border-t border-b border-slate-200 py-2">
                <div className="flex justify-between">
                  <span className="text-slate-500 font-medium">Admission No:</span>
                  <span className="font-bold text-slate-800 font-mono">{student.admissionNo}</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-slate-500 font-medium">Roll No:</span>
                  <span className="font-bold text-slate-800">{student.rollNo}</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-slate-500 font-medium">Date of Birth:</span>
                  <span className="font-bold text-slate-800">{student.dob}</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-slate-500 font-medium">Blood Group:</span>
                  <span className="font-bold text-rose-700">{student.bloodGroup || 'N/A'}</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-slate-500 font-medium">Guardian Phone:</span>
                  <span className="font-bold text-slate-800">{student.guardianPhone}</span>
                </div>

                {/* Custom Profile Fields configured for ID Card */}
                {customFieldDefinitions
                  ?.filter((f) => f.enabled && f.showOnIdCard && student.customFields?.[f.id])
                  .map((f) => (
                    <div key={f.id} className="flex justify-between">
                      <span className="text-slate-500 font-medium truncate max-w-[120px]">{f.label}:</span>
                      <span className="font-bold text-slate-800 truncate max-w-[170px] text-right">
                        {student.customFields?.[f.id]}
                      </span>
                    </div>
                  ))}
              </div>

              {/* Barcode Simulation */}
              <div className="mt-3 flex flex-col items-center w-full">
                <div className="h-6 w-44 flex items-center justify-between px-1 bg-slate-900 rounded-sm">
                  {[...Array(26)].map((_, i) => (
                    <span
                      key={i}
                      className="bg-white h-full"
                      style={{ width: i % 3 === 0 ? '3px' : i % 2 === 0 ? '1px' : '2px' }}
                    />
                  ))}
                </div>
                <span className="text-[8px] font-mono text-slate-500 tracking-widest mt-0.5">
                  *{student.admissionNo}*
                </span>
              </div>
            </div>

            {/* Footer */}
            <div className="bg-slate-100 p-2.5 px-4 flex items-center justify-between border-t border-slate-200">
              <div className="text-[8px] text-slate-500 leading-tight">
                Emergency: {settings.phone.split('/')[0]}
              </div>
              <div className="text-right">
                <div className="font-serif italic text-[9px] text-slate-800 font-semibold leading-none">
                  {settings.principalName.split(',')[0]}
                </div>
                <span className="text-[7px] text-slate-400 block uppercase font-medium">
                  Principal Signature
                </span>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};

// Printable Fee Receipt Modal
interface FeeReceiptModalProps {
  receipt: FeePayment | null;
  student: Student | null;
  settings: SchoolSettings;
  isOpen: boolean;
  onClose: () => void;
  dueAmount: number;
}

export const FeeReceiptModal: React.FC<FeeReceiptModalProps> = ({
  receipt,
  student,
  settings,
  isOpen,
  onClose,
  dueAmount,
}) => {
  if (!isOpen || !receipt || !student) return null;

  const handlePrint = () => {
    window.print();
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/80 backdrop-blur-sm animate-in fade-in">
      <div className="w-full max-w-2xl bg-slate-900 border border-slate-800 rounded-2xl shadow-2xl overflow-hidden flex flex-col max-h-[92vh]">
        {/* Modal Controls */}
        <div className="no-print px-6 py-3 border-b border-slate-800 flex items-center justify-between bg-slate-850">
          <span className="font-semibold text-white text-xs">Official Fee Receipt</span>
          <div className="flex items-center gap-2">
            <button
              onClick={handlePrint}
              className="flex items-center gap-1.5 px-3.5 py-1.5 bg-blue-600 hover:bg-blue-500 text-white rounded-lg text-xs font-semibold shadow transition"
            >
              <Printer className="w-3.5 h-3.5" />
              <span>Print Official Receipt</span>
            </button>
            <button
              onClick={onClose}
              className="text-slate-400 hover:text-white p-1 rounded-lg hover:bg-slate-800"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        </div>

        {/* Printable Receipt Paper */}
        <div className="p-6 overflow-y-auto bg-slate-950 flex justify-center">
          <div className="print-sheet w-full max-w-xl bg-white text-slate-900 p-8 rounded-xl shadow-xl border border-slate-300 relative text-xs">
            {/* Watermark / Seal */}
            <div className="absolute inset-0 flex items-center justify-center pointer-events-none opacity-[0.03]">
              <Shield className="w-80 h-80 text-blue-900" />
            </div>

            {/* School Header */}
            <div className="text-center pb-4 border-b-2 border-slate-800">
              <div className="inline-block px-2.5 py-0.5 rounded bg-blue-950 text-white text-[10px] font-bold tracking-wider uppercase mb-1">
                Official Tuition & Fee Receipt
              </div>
              <h2 className="text-lg font-black text-slate-900 tracking-tight">{settings.name}</h2>
              <p className="text-[10px] text-slate-600 mt-0.5">{settings.tagline}</p>
              <p className="text-[9px] text-slate-500 mt-0.5">
                {settings.address} • Phone: {settings.phone}
              </p>
              <p className="text-[9px] text-slate-500 font-mono">{settings.affiliation}</p>
            </div>

            {/* Receipt Meta */}
            <div className="grid grid-cols-2 gap-4 py-3 border-b border-slate-200 text-[11px]">
              <div>
                <p>
                  <span className="text-slate-500">Receipt No:</span>{' '}
                  <strong className="font-mono text-blue-900">{receipt.receiptNo}</strong>
                </p>
                <p>
                  <span className="text-slate-500">Payment Date:</span>{' '}
                  <strong>{receipt.date}</strong>
                </p>
                <p>
                  <span className="text-slate-500">Payment Mode:</span>{' '}
                  <strong>{receipt.paymentMethod}</strong>{' '}
                  {receipt.referenceNo && (
                    <span className="font-mono text-slate-500 text-[10px]">
                      ({receipt.referenceNo})
                    </span>
                  )}
                </p>
              </div>
              <div className="text-right">
                <p>
                  <span className="text-slate-500">Student Name:</span>{' '}
                  <strong className="text-slate-900">{student.name}</strong>
                </p>
                <p>
                  <span className="text-slate-500">Class & Section:</span>{' '}
                  <strong>
                    {student.classGrade} ({student.section})
                  </strong>
                </p>
                <p>
                  <span className="text-slate-500">Admission No:</span>{' '}
                  <strong className="font-mono">{student.admissionNo}</strong>
                </p>
              </div>
            </div>

            {/* Fee Items Table */}
            <div className="my-4">
              <table className="w-full border-collapse text-left text-[11px]">
                <thead>
                  <tr className="bg-slate-100 border-y border-slate-300 text-slate-700">
                    <th className="py-2 px-3">#</th>
                    <th className="py-2 px-3">Description / Fee Category</th>
                    <th className="py-2 px-3">Session</th>
                    <th className="py-2 px-3 text-right">Amount Paid</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-200">
                  <tr>
                    <td className="py-2.5 px-3 font-mono text-slate-500">01</td>
                    <td className="py-2.5 px-3">
                      <div className="font-semibold text-slate-900">{receipt.category} Fee</div>
                      <div className="text-[10px] text-slate-500">
                        {receipt.notes || 'Institutional regular tuition fee installment'}
                      </div>
                    </td>
                    <td className="py-2.5 px-3 text-slate-600">{settings.academicYear}</td>
                    <td className="py-2.5 px-3 text-right font-bold text-slate-900 font-mono">
                      {settings.currency}
                      {receipt.amount.toLocaleString(undefined, { minimumFractionDigits: 2 })}
                    </td>
                  </tr>
                </tbody>
                <tfoot>
                  <tr className="border-t-2 border-slate-800">
                    <td colSpan={3} className="py-2.5 px-3 text-right font-bold text-slate-800">
                      Total Received Amount:
                    </td>
                    <td className="py-2.5 px-3 text-right font-black text-blue-900 text-sm font-mono">
                      {settings.currency}
                      {receipt.amount.toLocaleString(undefined, { minimumFractionDigits: 2 })}
                    </td>
                  </tr>
                </tfoot>
              </table>
            </div>

            {/* Balances & Notes */}
            <div className="bg-slate-50 p-3 rounded-lg border border-slate-200 flex justify-between items-center text-[10px] mb-6">
              <div>
                <span className="text-slate-500">Remaining Outstanding Dues:</span>{' '}
                <strong className={dueAmount > 0 ? 'text-amber-700' : 'text-emerald-700'}>
                  {settings.currency}
                  {dueAmount.toLocaleString(undefined, { minimumFractionDigits: 2 })}
                </strong>
              </div>
              <div className="text-slate-400 italic">
                *Computer-generated offline receipt, verified by bursar.
              </div>
            </div>

            {/* Signatures */}
            <div className="grid grid-cols-2 pt-6 mt-4 border-t border-slate-300">
              <div>
                <div className="h-10 border-b border-slate-400 w-36" />
                <span className="text-[9px] uppercase tracking-wider text-slate-500 font-semibold block mt-1">
                  Cashier / Accounts Officer
                </span>
              </div>
              <div className="text-right flex flex-col items-end">
                <div className="h-10 border-b border-slate-400 w-36" />
                <span className="text-[9px] uppercase tracking-wider text-slate-500 font-semibold block mt-1">
                  Authorized Signatory & Seal
                </span>
              </div>
            </div>

            <div className="mt-6 text-center text-[8px] text-slate-400 uppercase tracking-widest border-t border-slate-200 pt-2">
              Student / Parent Copy • Retain for records
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};

// Printable Report Card Modal
interface ReportCardModalProps {
  exam: ExamResult | null;
  student: Student | null;
  settings: SchoolSettings;
  isOpen: boolean;
  onClose: () => void;
}

export const ReportCardModal: React.FC<ReportCardModalProps> = ({
  exam,
  student,
  settings,
  isOpen,
  onClose,
}) => {
  if (!isOpen || !exam || !student) return null;

  const handlePrint = () => {
    window.print();
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/80 backdrop-blur-sm animate-in fade-in">
      <div className="w-full max-w-3xl bg-slate-900 border border-slate-800 rounded-2xl shadow-2xl overflow-hidden flex flex-col max-h-[92vh]">
        {/* Controls */}
        <div className="no-print px-6 py-3 border-b border-slate-800 flex items-center justify-between bg-slate-850">
          <span className="font-semibold text-white text-xs">Official Academic Report Card</span>
          <div className="flex items-center gap-2">
            <button
              onClick={handlePrint}
              className="flex items-center gap-1.5 px-3.5 py-1.5 bg-blue-600 hover:bg-blue-500 text-white rounded-lg text-xs font-semibold shadow transition"
            >
              <Printer className="w-3.5 h-3.5" />
              <span>Print Report Card</span>
            </button>
            <button
              onClick={onClose}
              className="text-slate-400 hover:text-white p-1 rounded-lg hover:bg-slate-800"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        </div>

        {/* Printable Transcript Certificate */}
        <div className="p-6 overflow-y-auto bg-slate-950 flex justify-center">
          <div className="print-sheet w-full max-w-2xl bg-white text-slate-900 p-8 rounded-xl shadow-xl border-4 border-double border-blue-900 relative text-xs">
            {/* Header */}
            <div className="text-center pb-4 border-b-2 border-slate-800">
              <div className="w-12 h-12 mx-auto rounded-full bg-blue-900 text-amber-400 flex items-center justify-center font-black text-sm mb-2 shadow">
                {settings.logoText || 'SCH'}
              </div>
              <h2 className="text-xl font-black text-slate-900 uppercase tracking-wide">
                {settings.name}
              </h2>
              <p className="text-[10px] text-slate-600 font-medium">{settings.tagline}</p>
              <p className="text-[9px] text-slate-500 font-mono mt-0.5">
                {settings.address} • Affiliation: {settings.affiliation}
              </p>
              <div className="mt-3 inline-block bg-blue-900 text-white font-bold px-4 py-1 rounded text-xs uppercase tracking-wider">
                {exam.examName} — {exam.term}
              </div>
            </div>

            {/* Student Particulars */}
            <div className="grid grid-cols-2 gap-4 py-3 my-2 bg-slate-50 p-3 rounded-lg border border-slate-200 text-[11px]">
              <div className="space-y-1">
                <p>
                  <span className="text-slate-500 font-medium">Student Name:</span>{' '}
                  <strong className="text-slate-900">{student.name}</strong>
                </p>
                <p>
                  <span className="text-slate-500 font-medium">Admission No:</span>{' '}
                  <strong className="font-mono text-blue-900">{student.admissionNo}</strong>
                </p>
                <p>
                  <span className="text-slate-500 font-medium">Class & Section:</span>{' '}
                  <strong>
                    {student.classGrade} ({student.section})
                  </strong>
                </p>
              </div>
              <div className="space-y-1 text-right">
                <p>
                  <span className="text-slate-500 font-medium">Roll Number:</span>{' '}
                  <strong className="font-mono">{student.rollNo}</strong>
                </p>
                <p>
                  <span className="text-slate-500 font-medium">Date of Birth:</span>{' '}
                  <strong>{student.dob}</strong>
                </p>
                <p>
                  <span className="text-slate-500 font-medium">Academic Session:</span>{' '}
                  <strong>{settings.academicYear}</strong>
                </p>
              </div>
            </div>

            {/* Subject Marks Table */}
            <div className="my-4">
              <table className="w-full border-collapse text-left text-[11px]">
                <thead>
                  <tr className="bg-blue-900 text-white border border-blue-900">
                    <th className="py-2 px-3">Subject Name</th>
                    <th className="py-2 px-3 text-center">Maximum Marks</th>
                    <th className="py-2 px-3 text-center">Marks Obtained</th>
                    <th className="py-2 px-3 text-center">Subject Grade</th>
                    <th className="py-2 px-3 text-center">Status</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-200 border border-slate-200">
                  {exam.scores.map((sc, idx) => (
                    <tr key={idx} className={idx % 2 === 0 ? 'bg-white' : 'bg-slate-50'}>
                      <td className="py-2 px-3 font-semibold text-slate-800">{sc.subjectName}</td>
                      <td className="py-2 px-3 text-center font-mono text-slate-600">{sc.maxMarks}</td>
                      <td className="py-2 px-3 text-center font-bold font-mono text-slate-900">
                        {sc.marksObtained}
                      </td>
                      <td className="py-2 px-3 text-center font-bold text-blue-900">{sc.grade}</td>
                      <td className="py-2 px-3 text-center">
                        {(() => {
                          const subPct = sc.maxMarks > 0 ? (sc.marksObtained / sc.maxMarks) * 100 : 0;
                          const passed = subPct >= 40;
                          return (
                            <span
                              className={`px-2 py-0.5 rounded text-[9px] font-bold ${
                                passed
                                  ? 'bg-emerald-100 text-emerald-800'
                                  : 'bg-rose-100 text-rose-800'
                              }`}
                            >
                              {passed ? 'PASS' : 'FAIL'}
                            </span>
                          );
                        })()}
                      </td>
                    </tr>
                  ))}
                </tbody>
                <tfoot>
                  <tr className="bg-slate-100 border-2 border-slate-400 font-bold">
                    <td className="py-2 px-3 text-slate-900">Aggregate Performance</td>
                    <td className="py-2 px-3 text-center font-mono">{exam.totalMax}</td>
                    <td className="py-2 px-3 text-center font-mono text-blue-900 font-extrabold text-xs">
                      {exam.totalObtained}
                    </td>
                    <td className="py-2 px-3 text-center text-xs font-black text-blue-900">
                      {exam.overallGrade}
                    </td>
                    <td className="py-2 px-3 text-center text-emerald-700 font-bold">
                      {exam.percentage.toFixed(1)}%
                    </td>
                  </tr>
                </tfoot>
              </table>
            </div>

            {/* Performance Summary & Teacher Remarks */}
            <div className="p-3 bg-slate-50 rounded-lg border border-slate-200 mb-6 space-y-1">
              <span className="font-bold text-slate-700 uppercase tracking-wide text-[10px]">
                Faculty & Class Teacher Remarks:
              </span>
              <p className="text-slate-800 italic leading-relaxed text-[11px]">
                "{exam.teacherRemarks || 'Consistent performance throughout the term. Keep up the high effort.'}"
              </p>
            </div>

            {/* Grading System Legend */}
            <div className="grid grid-cols-6 gap-1 text-center text-[9px] border-t border-b border-slate-200 py-1.5 mb-6 text-slate-600">
              <div>A+ : 90-100%</div>
              <div>A : 80-89%</div>
              <div>B+ : 70-79%</div>
              <div>B : 60-69%</div>
              <div>C : 50-59%</div>
              <div>D : 40-49% (Pass)</div>
            </div>

            {/* Signatures */}
            <div className="grid grid-cols-3 pt-4 text-center">
              <div>
                <div className="h-10 border-b border-slate-400 mx-auto w-32" />
                <span className="text-[9px] uppercase tracking-wider text-slate-500 font-semibold block mt-1">
                  Class Teacher
                </span>
              </div>
              <div>
                <div className="h-10 border-b border-slate-400 mx-auto w-32" />
                <span className="text-[9px] uppercase tracking-wider text-slate-500 font-semibold block mt-1">
                  Parent / Guardian
                </span>
              </div>
              <div>
                <div className="h-10 border-b border-slate-400 mx-auto w-32" />
                <span className="text-[9px] uppercase tracking-wider text-slate-500 font-semibold block mt-1">
                  Principal / Headmaster
                </span>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};

// Printable Student Profile / Dossier Modal (Clean White Page, Pure Black Details)
export interface StudentProfilePrintModalProps {
  student: Student | null;
  settings: SchoolSettings;
  customFieldDefinitions?: StudentCustomFieldDefinition[];
  annualFee?: number;
  totalPaid?: number;
  attendancePercentage?: number;
  isOpen: boolean;
  onClose: () => void;
}

export const StudentProfilePrintModal: React.FC<StudentProfilePrintModalProps> = ({
  student,
  settings,
  customFieldDefinitions = [],
  annualFee = 24000,
  totalPaid = 0,
  attendancePercentage,
  isOpen,
  onClose,
}) => {
  React.useEffect(() => {
    if (!isOpen) return;
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [isOpen, onClose]);

  if (!isOpen || !student) return null;

  const handlePrint = () => {
    window.print();
  };

  const balanceDue = Math.max(0, annualFee - totalPaid);
  const activeFields = customFieldDefinitions.filter((f) => f.enabled);

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-2 sm:p-4 bg-slate-950/80 backdrop-blur-sm animate-in fade-in overflow-y-auto print:fixed print:inset-0 print:z-[99999] print:p-0 print:m-0 print:bg-white print:overflow-visible print:block print:w-full"
      onClick={onClose}
      role="dialog"
      aria-modal="true"
      aria-labelledby="print-profile-modal-title"
    >
      <div
        className="w-full max-w-3xl bg-slate-900 border border-slate-800 rounded-2xl shadow-2xl overflow-hidden flex flex-col max-h-[94vh] my-auto print:max-w-none print:w-full print:border-none print:bg-white print:shadow-none print:rounded-none print:max-h-none print:h-auto print:overflow-visible print:p-0 print:m-0"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Controls Bar (hidden during print) */}
        <div className="no-print px-5 py-3 border-b border-slate-800 flex items-center justify-between bg-slate-850 shrink-0 sticky top-0 z-20">
          <div className="flex items-center gap-2.5">
            <div className="w-7 h-7 rounded-lg bg-blue-600/20 text-blue-400 border border-blue-500/30 flex items-center justify-center">
              <FileText className="w-4 h-4" />
            </div>
            <div>
              <span id="print-profile-modal-title" className="font-bold text-white text-xs block">
                Official Student Profile Dossier
              </span>
              <span className="text-[10px] text-slate-400">
                100% Clean White Page with Crisp Black Details
              </span>
            </div>
          </div>
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={handlePrint}
              className="flex items-center gap-1.5 px-4 py-2 bg-blue-600 hover:bg-blue-500 text-white rounded-xl text-xs font-semibold shadow-lg shadow-blue-900/30 transition active:scale-95 cursor-pointer"
            >
              <Printer className="w-3.5 h-3.5" />
              <span>Print Profile (Clean White Page)</span>
            </button>
            <button
              type="button"
              onClick={onClose}
              className="flex items-center justify-center w-8 h-8 rounded-lg bg-slate-800 hover:bg-rose-500/20 text-slate-400 hover:text-rose-300 border border-slate-700/80 transition cursor-pointer"
              title="Close (Esc)"
              aria-label="Close"
            >
              <X className="w-4 h-4 stroke-[2.5]" />
            </button>
          </div>
        </div>

        {/* Scrollable Container with White Page */}
        <div className="p-4 sm:p-8 overflow-y-auto bg-slate-950 flex justify-center flex-1 print:p-0 print:m-0 print:bg-white print:overflow-visible print:block">
          <div className="print-sheet w-full max-w-2xl bg-white text-black p-6 sm:p-8 rounded-xl shadow-xl border-2 border-black relative text-xs print:border-none print:shadow-none print:p-4 print:pt-2 print:pb-8 print:m-0 print:max-w-none print:bg-white print:text-black">
            {/* Institutional Header - Pure white, black text & borders */}
            <div className="text-center pb-2.5 border-b-2 border-black relative">
              <div className="flex items-center justify-between gap-3 mb-1.5">
                <div className="w-12 h-12 rounded-lg border-2 border-black flex items-center justify-center font-black text-black text-lg bg-white shrink-0">
                  {settings.logoText || 'SCH'}
                </div>
                <div className="flex-1 text-center">
                  <div className="inline-block px-2.5 py-0.5 rounded border border-black bg-white text-black text-[9px] font-bold tracking-wider uppercase mb-0.5">
                    Official Student Cumulative Dossier & Admission Record
                  </div>
                  <h1 className="text-xl font-black text-black tracking-tight uppercase leading-tight">
                    {settings.name}
                  </h1>
                  <p className="text-[11px] text-black font-semibold mt-0.5">{settings.tagline}</p>
                </div>
                <div className="text-right text-[9px] text-black font-mono font-bold shrink-0 leading-tight">
                  <div>Ref: {student.admissionNo}</div>
                  <div>Session: {settings.academicYear}</div>
                </div>
              </div>
              <p className="text-[9px] text-black font-medium mt-0.5">
                {settings.address} • Tel: {settings.phone} • Email: {settings.email}
              </p>
              <p className="text-[8px] text-black font-mono mt-0.5">{settings.affiliation}</p>
            </div>

            {/* Student ID & Photo Card - Pure white background with black border & text */}
            <div className="my-2.5 p-3 bg-white border-2 border-black rounded-lg flex items-center gap-4">
              {/* Photo Box */}
              <div className="w-20 h-24 rounded border-2 border-dashed border-black bg-white flex flex-col items-center justify-center shrink-0 text-center p-1">
                <div className="w-10 h-10 rounded-full border-2 border-black bg-white text-black font-black text-lg flex items-center justify-center mb-0.5">
                  {student.name.charAt(0)}
                </div>
                <span className="text-[7px] font-bold text-black uppercase tracking-tight">
                  Student Photo
                </span>
              </div>

              {/* Student Key Information */}
              <div className="flex-1 min-w-0">
                <div className="flex items-center justify-between gap-2 mb-0.5">
                  <h2 className="text-lg font-black text-black truncate tracking-tight">
                    {student.name}
                  </h2>
                  <span className="px-2 py-0.5 rounded border border-black bg-white text-black font-bold text-[9px] uppercase shrink-0">
                    STATUS: {student.status.toUpperCase()}
                  </span>
                </div>
                <p className="text-[11px] font-bold text-black uppercase tracking-wide mb-1.5">
                  Class: {student.classGrade} — Section: {student.section}
                </p>

                <div className="grid grid-cols-2 sm:grid-cols-3 gap-2 text-[10px] pt-1.5 border-t border-black">
                  <div>
                    <span className="text-black block text-[8px] uppercase font-bold">Admission No</span>
                    <span className="font-mono font-bold text-black text-[11px]">{student.admissionNo}</span>
                  </div>
                  <div>
                    <span className="text-black block text-[8px] uppercase font-bold">Roll Number</span>
                    <span className="font-bold text-black text-[11px]">{student.rollNo}</span>
                  </div>
                  <div>
                    <span className="text-black block text-[8px] uppercase font-bold">Admission Date</span>
                    <span className="font-mono font-bold text-black text-[11px]">{student.admissionDate || 'N/A'}</span>
                  </div>
                </div>
              </div>
            </div>

            {/* Section 1: Personal & Demographic Particulars */}
            <div className="mb-2">
              <div className="border-b-2 border-black pb-0.5 pt-0.5 font-black text-black uppercase tracking-wider text-[10px] flex items-center justify-between">
                <span>1. Personal & Demographic Particulars</span>
                <span className="font-mono text-[8px] font-bold">Confidential Record</span>
              </div>
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-2 p-2 border border-black mt-1 text-[10px] bg-white text-black">
                <div>
                  <span className="text-black block text-[8px] uppercase font-bold">Date of Birth</span>
                  <span className="font-semibold text-black">{student.dob}</span>
                </div>
                <div>
                  <span className="text-black block text-[8px] uppercase font-bold">Gender</span>
                  <span className="font-semibold text-black">{student.gender}</span>
                </div>
                <div>
                  <span className="text-black block text-[8px] uppercase font-bold">Blood Group</span>
                  <span className="font-bold text-black">{student.bloodGroup || 'Not Recorded'}</span>
                </div>
                <div>
                  <span className="text-black block text-[8px] uppercase font-bold">Academic Session</span>
                  <span className="font-semibold text-black">{settings.academicYear}</span>
                </div>
              </div>
            </div>

            {/* Section 2: Parent & Guardian Details */}
            <div className="mb-2">
              <div className="border-b-2 border-black pb-0.5 pt-0.5 font-black text-black uppercase tracking-wider text-[10px]">
                2. Parent / Guardian Contact Details
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-2 p-2 border border-black mt-1 text-[10px] bg-white text-black">
                <div>
                  <span className="text-black block text-[8px] uppercase font-bold">Guardian Full Name</span>
                  <span className="font-semibold text-black">{student.guardianName}</span>
                </div>
                <div>
                  <span className="text-black block text-[8px] uppercase font-bold">Contact Phone (WhatsApp)</span>
                  <span className="font-mono font-bold text-black">{student.guardianPhone}</span>
                </div>
                <div>
                  <span className="text-black block text-[8px] uppercase font-bold">Guardian Email</span>
                  <span className="font-semibold text-black truncate block">
                    {student.guardianEmail || 'Not Recorded'}
                  </span>
                </div>
                <div className="sm:col-span-3 pt-1.5 border-t border-black">
                  <span className="text-black block text-[8px] uppercase font-bold">Residential Address</span>
                  <span className="font-semibold text-black block mt-0.5">
                    {student.address || 'Campus Resident / Local Address'}
                  </span>
                </div>
              </div>
            </div>

            {/* Section 3: Financial & Fee Status */}
            <div className="mb-2">
              <div className="border-b-2 border-black pb-0.5 pt-0.5 font-black text-black uppercase tracking-wider text-[10px] flex items-center justify-between">
                <span>3. Financial & Academic Account Standing</span>
                <span className="font-mono text-[8px] font-bold">Currency: {settings.currency}</span>
              </div>
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-2 p-2 border border-black mt-1 text-[10px] bg-white text-black">
                <div>
                  <span className="text-black block text-[8px] uppercase font-bold">Annual Target Fee</span>
                  <span className="font-bold font-mono text-black text-[11px]">
                    {settings.currency} {annualFee.toLocaleString()}
                  </span>
                </div>
                <div>
                  <span className="text-black block text-[8px] uppercase font-bold">Total Fee Paid</span>
                  <span className="font-bold font-mono text-black text-[11px]">
                    {settings.currency} {totalPaid.toLocaleString()}
                  </span>
                </div>
                <div>
                  <span className="text-black block text-[8px] uppercase font-bold">Outstanding Balance</span>
                  <span className="font-bold font-mono text-black text-[11px]">
                    {settings.currency} {balanceDue.toLocaleString()}
                  </span>
                </div>
                <div>
                  <span className="text-black block text-[8px] uppercase font-bold">Attendance Record</span>
                  <span className="font-bold text-black text-[11px]">
                    {attendancePercentage !== undefined ? `${attendancePercentage}% Attended` : 'Regular / Enrolled'}
                  </span>
                </div>
              </div>
            </div>

            {/* Section 4: Custom Profile Details (if configured) */}
            {activeFields.length > 0 && (
              <div className="mb-2">
                <div className="border-b-2 border-black pb-0.5 pt-0.5 font-black text-black uppercase tracking-wider text-[10px]">
                  4. Institutional Attributes & Custom Profile Fields
                </div>
                <div className="grid grid-cols-2 gap-2 p-2 border border-black mt-1 text-[10px] bg-white text-black">
                  {activeFields.map((field) => {
                    const val = student.customFields?.[field.id];
                    return (
                      <div
                        key={field.id}
                        className={field.type === 'textarea' ? 'col-span-2' : ''}
                      >
                        <span className="text-black block text-[8px] uppercase font-bold">
                          {field.label}
                        </span>
                        <span className="font-semibold text-black block mt-0.5">
                          {val || 'None recorded'}
                        </span>
                      </div>
                    );
                  })}
                </div>
              </div>
            )}

            {/* OFFICIAL SIGNATURE SECTION - POSITIONED HIGHER WITH AMPLE BOTTOM CLEARANCE */}
            <div className="signature-section mt-3 pt-2.5 border-t-2 border-black">
              <div className="flex items-center justify-between text-[10px] font-black uppercase tracking-wider text-black pb-0.5 mb-2 border-b border-black">
                <span>Verification & Authorized Signatures</span>
                <span className="font-mono text-[8px] font-bold">Official Seal & Approval</span>
              </div>
              <div className="grid grid-cols-3 gap-3 pt-1 text-center text-black">
                <div className="flex flex-col items-center">
                  <div className="h-8 border-b-2 border-black w-28 sm:w-36 mb-1" />
                  <span className="text-[10px] font-bold uppercase tracking-wider block leading-tight">
                    Parent / Guardian
                  </span>
                  <span className="text-[8px] text-black/80 font-medium block leading-tight">
                    Signature & Date
                  </span>
                </div>
                <div className="flex flex-col items-center">
                  <div className="h-8 border-b-2 border-black w-28 sm:w-36 mb-1" />
                  <span className="text-[10px] font-bold uppercase tracking-wider block leading-tight">
                    Class Teacher
                  </span>
                  <span className="text-[8px] text-black/80 font-medium block leading-tight">
                    Academic In-Charge
                  </span>
                </div>
                <div className="flex flex-col items-center">
                  <div className="h-8 border-b-2 border-black w-28 sm:w-36 mb-1" />
                  <span className="text-[10px] font-bold uppercase tracking-wider block leading-tight">
                    Principal / Headmaster
                  </span>
                  <span className="text-[8px] text-black/80 font-medium block leading-tight">
                    Official Seal & Sign
                  </span>
                </div>
              </div>
            </div>

            {/* Bottom Footer Record Verification & Timestamp */}
            <div className="mt-2.5 pt-1.5 border-t border-black flex items-center justify-between text-[8px] text-black font-mono font-medium">
              <span>{settings.name} — Certified Student Profile Dossier</span>
              <span>Generated: {new Date().toLocaleString()}</span>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};

// Printable Consolidated All-Exams Matrix Report Modal (Single Table: Subjects x Exams with Max Marks)
export interface StudentAllExamsReportModalProps {
  student: Student | null;
  studentExams: ExamResult[];
  examDefinitions?: ExamDefinition[];
  settings: SchoolSettings;
  isOpen: boolean;
  onClose: () => void;
}

export const StudentAllExamsReportModal: React.FC<StudentAllExamsReportModalProps> = ({
  student,
  studentExams,
  examDefinitions = [],
  settings,
  isOpen,
  onClose,
}) => {
  React.useEffect(() => {
    if (!isOpen) return;
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [isOpen, onClose]);

  if (!isOpen || !student) return null;

  // Order exams chronologically (using examDefinition date fallback or result date)
  const sortedExams = [...studentExams].sort((a, b) => {
    const defA = examDefinitions.find((ed) => ed.name === a.examName);
    const defB = examDefinitions.find((ed) => ed.name === b.examName);
    const dateA = defA?.date || a.date || '';
    const dateB = defB?.date || b.date || '';
    if (dateA && dateB && dateA !== dateB) return dateA.localeCompare(dateB);
    return a.examName.localeCompare(b.examName);
  });

  // Collect distinct subjects in appearance order across all student's exams
  const subjectNames: string[] = [];
  sortedExams.forEach((ex) => {
    ex.scores.forEach((sc) => {
      if (!subjectNames.includes(sc.subjectName)) {
        subjectNames.push(sc.subjectName);
      }
    });
  });

  // Overall cumulative totals
  const grandObtained = sortedExams.reduce((sum, ex) => sum + (ex.totalObtained || 0), 0);
  const grandMax = sortedExams.reduce((sum, ex) => sum + (ex.totalMax || 0), 0);
  const grandPercentage = grandMax > 0 ? (grandObtained / grandMax) * 100 : 0;
  const { grade: grandGrade, remark: grandRemark } = calculateGrade(grandPercentage);

  const handlePrint = () => {
    window.print();
  };

  const handleExportCSV = () => {
    if (sortedExams.length === 0) return;
    const headers = [
      'Subject',
      ...sortedExams.map((ex) => `${ex.examName} (Obt / Max)`),
      'Cumulative Total (Obt / Max)',
      'Subject %',
      'Overall Grade',
    ];

    const rows = subjectNames.map((subName) => {
      let rowObt = 0;
      let rowMax = 0;
      const examCells = sortedExams.map((ex) => {
        const sc = ex.scores.find((s) => s.subjectName === subName);
        if (!sc) return '—';
        rowObt += sc.marksObtained;
        rowMax += sc.maxMarks;
        return `${sc.marksObtained} / ${sc.maxMarks} (${sc.grade})`;
      });
      const subPct = rowMax > 0 ? (rowObt / rowMax) * 100 : 0;
      const { grade: subGrade } = calculateGrade(subPct);
      return [subName, ...examCells, `${rowObt} / ${rowMax}`, `${subPct.toFixed(1)}%`, subGrade];
    });

    const totalRow = [
      'GRAND TOTAL / AGGREGATE',
      ...sortedExams.map(
        (ex) => `${ex.totalObtained} / ${ex.totalMax} (${ex.percentage.toFixed(1)}% • ${ex.overallGrade})`
      ),
      `${grandObtained} / ${grandMax}`,
      `${grandPercentage.toFixed(1)}%`,
      grandGrade,
    ];

    exportToCSV(
      `All_Exams_Report_${student.name.replace(/\s+/g, '_')}_${student.admissionNo}.csv`,
      [headers, ...rows, totalRow]
    );
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-2 sm:p-4 bg-slate-950/80 backdrop-blur-sm animate-in fade-in overflow-y-auto print:fixed print:inset-0 print:z-[99999] print:p-0 print:m-0 print:bg-white print:overflow-visible print:block print:w-full"
      onClick={onClose}
      role="dialog"
      aria-modal="true"
      aria-labelledby="all-exams-report-title"
    >
      <div
        className="w-full max-w-5xl bg-slate-900 border border-slate-800 rounded-2xl shadow-2xl overflow-hidden flex flex-col max-h-[94vh] my-auto print:max-w-none print:w-full print:border-none print:bg-white print:shadow-none print:rounded-none print:max-h-none print:h-auto print:overflow-visible print:p-0 print:m-0"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Top Controls Bar (hidden during print) */}
        <div className="no-print px-5 py-3 border-b border-slate-800 flex flex-wrap items-center justify-between gap-2 bg-slate-850 shrink-0 sticky top-0 z-20">
          <div className="flex items-center gap-2.5">
            <div className="w-7 h-7 rounded-lg bg-purple-600/20 text-purple-400 border border-purple-500/30 flex items-center justify-center">
              <Award className="w-4 h-4" />
            </div>
            <div>
              <span id="all-exams-report-title" className="font-bold text-white text-xs block">
                Consolidated All-Exams Progress Report — {student.name}
              </span>
              <span className="text-[10px] text-slate-400">
                Single-table comparison across {sortedExams.length} {sortedExams.length === 1 ? 'exam' : 'exams'} with subject-wise maximum marks
              </span>
            </div>
          </div>
          <div className="flex items-center gap-2">
            {sortedExams.length > 0 && (
              <button
                type="button"
                onClick={handleExportCSV}
                className="flex items-center gap-1.5 px-3 py-2 bg-slate-800 hover:bg-slate-750 text-emerald-300 rounded-xl text-xs font-semibold border border-slate-700 transition cursor-pointer"
              >
                <FileSpreadsheet className="w-3.5 h-3.5 text-emerald-400" />
                <span>Export CSV</span>
              </button>
            )}
            <button
              type="button"
              onClick={handlePrint}
              className="flex items-center gap-1.5 px-4 py-2 bg-blue-600 hover:bg-blue-500 text-white rounded-xl text-xs font-semibold shadow-lg shadow-blue-900/30 transition active:scale-95 cursor-pointer"
            >
              <Printer className="w-3.5 h-3.5" />
              <span>Print All-Exams Report</span>
            </button>
            <button
              type="button"
              onClick={onClose}
              className="flex items-center justify-center w-8 h-8 rounded-lg bg-slate-800 hover:bg-rose-500/20 text-slate-400 hover:text-rose-300 border border-slate-700/80 transition cursor-pointer"
              title="Close (Esc)"
              aria-label="Close"
            >
              <X className="w-4 h-4 stroke-[2.5]" />
            </button>
          </div>
        </div>

        {/* Printable Clean White Transcript */}
        <div className="p-4 sm:p-6 overflow-y-auto bg-slate-950 flex justify-center flex-1 print:p-0 print:m-0 print:bg-white print:overflow-visible print:block">
          <div className="print-sheet w-full max-w-4xl bg-white text-black p-6 sm:p-8 rounded-xl shadow-xl border-2 border-black relative text-xs print:border-none print:shadow-none print:p-4 print:pt-2 print:pb-6 print:m-0 print:max-w-none print:bg-white print:text-black">
            {/* School Header */}
            <div className="text-center pb-3 border-b-2 border-black">
              <div className="flex items-center justify-between gap-3 mb-1.5">
                <div className="w-11 h-11 rounded-lg border-2 border-black flex items-center justify-center font-black text-black text-base bg-white shrink-0">
                  {settings.logoText || 'SCH'}
                </div>
                <div className="flex-1 text-center">
                  <div className="inline-block px-2.5 py-0.5 rounded border border-black bg-white text-black text-[9px] font-bold tracking-wider uppercase mb-0.5">
                    Cumulative Academic Progress Report (All Examinations)
                  </div>
                  <h1 className="text-xl font-black text-black tracking-tight uppercase leading-tight">
                    {settings.name}
                  </h1>
                  <p className="text-[10px] text-black font-semibold">{settings.tagline}</p>
                </div>
                <div className="text-right text-[9px] text-black font-mono font-bold shrink-0 leading-tight">
                  <div>Adm: {student.admissionNo}</div>
                  <div>Session: {settings.academicYear}</div>
                </div>
              </div>
              <p className="text-[9px] text-black font-medium">
                {settings.address} • Tel: {settings.phone} • Affiliation: {settings.affiliation}
              </p>
            </div>

            {/* Student Particulars */}
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 my-3 p-2.5 rounded-lg border border-black bg-slate-50 text-[10px]">
              <div>
                <span className="text-black/70 uppercase text-[8px] font-bold block">Student Name</span>
                <strong className="text-black text-xs">{student.name}</strong>
              </div>
              <div>
                <span className="text-black/70 uppercase text-[8px] font-bold block">Class & Section</span>
                <strong className="text-black">
                  {student.classGrade} ({student.section})
                </strong>
              </div>
              <div>
                <span className="text-black/70 uppercase text-[8px] font-bold block">Roll No / Adm No</span>
                <strong className="font-mono text-black">
                  #{student.rollNo} • {student.admissionNo}
                </strong>
              </div>
              <div>
                <span className="text-black/70 uppercase text-[8px] font-bold block">Guardian Name</span>
                <strong className="text-black">{student.guardianName || 'Parent'}</strong>
              </div>
            </div>

            {sortedExams.length === 0 ? (
              <div className="my-8 p-6 border-2 border-dashed border-slate-400 rounded-xl text-center space-y-2">
                <p className="text-sm font-bold text-slate-800">
                  No examination records recorded yet for {student.name}.
                </p>
                <p className="text-xs text-slate-600">
                  Open <strong>Exams &amp; Reports</strong> and enter marks for this student to generate their consolidated multi-exam table.
                </p>
              </div>
            ) : (
              <>
                {/* Consolidated Single Table: Subjects x Exams with Maximum Marks */}
                <div className="my-3 overflow-x-auto">
                  <table className="w-full border-collapse text-left text-[11px] border border-black">
                    <thead>
                      <tr className="bg-slate-900 text-white print:bg-slate-200 print:text-black border-b-2 border-black">
                        <th className="py-2 px-2.5 border border-black font-bold w-8 text-center">#</th>
                        <th className="py-2 px-3 border border-black font-bold min-w-[140px]">
                          Subject
                        </th>
                        {sortedExams.map((ex) => {
                          const maxValues = Array.from(new Set(ex.scores.map((s) => s.maxMarks)));
                          const uniformMax = maxValues.length === 1 ? maxValues[0] : null;
                          return (
                            <th
                              key={ex.id}
                              className="py-2 px-2.5 border border-black text-center min-w-[110px]"
                            >
                              <div className="font-bold leading-tight">{ex.examName}</div>
                              <div className="text-[9px] font-mono opacity-85 mt-0.5">
                                {uniformMax !== null
                                  ? `Max: ${uniformMax}/sub • Total ${ex.totalMax}`
                                  : `Total Max: ${ex.totalMax}`}
                              </div>
                            </th>
                          );
                        })}
                        <th className="py-2 px-2.5 border border-black text-center min-w-[100px] bg-slate-800 print:bg-slate-200">
                          <div className="font-bold">All Exams Total</div>
                          <div className="text-[9px] font-mono opacity-85">Obt / Max</div>
                        </th>
                        <th className="py-2 px-2.5 border border-black text-center min-w-[80px] bg-slate-800 print:bg-slate-200">
                          <div className="font-bold">% &amp; Grade</div>
                        </th>
                      </tr>
                    </thead>
                    <tbody>
                      {subjectNames.map((subName, idx) => {
                        let subTotalObt = 0;
                        let subTotalMax = 0;

                        return (
                          <tr
                            key={subName}
                            className={idx % 2 === 0 ? 'bg-white' : 'bg-slate-50/80'}
                          >
                            <td className="py-2 px-2 border border-black text-center font-mono text-slate-600">
                              {idx + 1}
                            </td>
                            <td className="py-2 px-3 border border-black font-bold text-black">
                              {subName}
                            </td>
                            {sortedExams.map((ex) => {
                              const sc = ex.scores.find((s) => s.subjectName === subName);
                              if (!sc) {
                                return (
                                  <td
                                    key={ex.id}
                                    className="py-2 px-2.5 border border-black text-center font-mono text-slate-400"
                                  >
                                    —
                                  </td>
                                );
                              }
                              subTotalObt += sc.marksObtained;
                              subTotalMax += sc.maxMarks;
                              const cellPct = sc.maxMarks > 0 ? (sc.marksObtained / sc.maxMarks) * 100 : 0;
                              const passed = cellPct >= 40;
                              return (
                                <td
                                  key={ex.id}
                                  className="py-2 px-2.5 border border-black text-center font-mono"
                                >
                                  <span className={`font-bold ${passed ? 'text-black' : 'text-rose-700'}`}>
                                    {sc.marksObtained}
                                  </span>
                                  <span className="text-slate-600"> / {sc.maxMarks}</span>
                                  <span className="ml-1 text-[9px] font-bold text-slate-700">
                                    ({sc.grade})
                                  </span>
                                </td>
                              );
                            })}
                            <td className="py-2 px-2.5 border border-black text-center font-mono font-bold bg-slate-50">
                              {subTotalObt} / {subTotalMax}
                            </td>
                            <td className="py-2 px-2.5 border border-black text-center font-mono font-bold bg-slate-50">
                              {(() => {
                                const subPct = subTotalMax > 0 ? (subTotalObt / subTotalMax) * 100 : 0;
                                const { grade } = calculateGrade(subPct);
                                return (
                                  <span>
                                    {subPct.toFixed(1)}% <span className="font-black">({grade})</span>
                                  </span>
                                );
                              })()}
                            </td>
                          </tr>
                        );
                      })}
                    </tbody>
                    <tfoot>
                      <tr className="bg-slate-200 border-t-2 border-black font-bold text-black">
                        <td colSpan={2} className="py-2.5 px-3 border border-black uppercase text-[10px]">
                          Grand Total &amp; Percentage
                        </td>
                        {sortedExams.map((ex) => (
                          <td
                            key={ex.id}
                            className="py-2.5 px-2.5 border border-black text-center font-mono"
                          >
                            <div className="font-black text-black">
                              {ex.totalObtained} / {ex.totalMax}
                            </div>
                            <div className="text-[9px] font-bold text-slate-800">
                              {ex.percentage.toFixed(1)}% • Grade {ex.overallGrade}
                            </div>
                          </td>
                        ))}
                        <td className="py-2.5 px-2.5 border border-black text-center font-mono font-black text-xs">
                          {grandObtained} / {grandMax}
                        </td>
                        <td className="py-2.5 px-2.5 border border-black text-center font-mono font-black text-xs">
                          {grandPercentage.toFixed(1)}% ({grandGrade})
                        </td>
                      </tr>
                    </tfoot>
                  </table>
                </div>

                {/* Overall Remarks & Grading Scale */}
                <div className="p-2.5 bg-slate-50 rounded-lg border border-black mb-3 text-[10px] space-y-1">
                  <div className="flex items-center justify-between font-bold text-black uppercase">
                    <span>Overall Cumulative Standing: {grandRemark}</span>
                    <span className="font-mono">
                      Exams Count: {sortedExams.length} • Aggregate: {grandPercentage.toFixed(1)}% (Grade {grandGrade})
                    </span>
                  </div>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-1 pt-1 border-t border-slate-300">
                    {sortedExams.map((ex) => (
                      <div key={ex.id} className="text-slate-800 truncate">
                        <strong>{ex.examName}:</strong>{' '}
                        <span className="italic">{ex.teacherRemarks || 'Good academic progress.'}</span>
                      </div>
                    ))}
                  </div>
                </div>

                <div className="grid grid-cols-6 gap-1 text-center text-[9px] border-t border-b border-black py-1 mb-4 text-black font-medium">
                  <div>A+ : 90-100%</div>
                  <div>A : 80-89%</div>
                  <div>B+ : 70-79%</div>
                  <div>B : 60-69%</div>
                  <div>C : 50-59%</div>
                  <div>D : 40-49% (Pass)</div>
                </div>
              </>
            )}

            {/* Signatures */}
            <div className="grid grid-cols-3 gap-4 pt-3 text-center text-black">
              <div>
                <div className="h-8 border-b border-black mx-auto w-32" />
                <span className="text-[9px] uppercase tracking-wider font-bold block mt-1">
                  Class Teacher
                </span>
              </div>
              <div>
                <div className="h-8 border-b border-black mx-auto w-32" />
                <span className="text-[9px] uppercase tracking-wider font-bold block mt-1">
                  Parent / Guardian
                </span>
              </div>
              <div>
                <div className="h-8 border-b border-black mx-auto w-32" />
                <span className="text-[9px] uppercase tracking-wider font-bold block mt-1">
                  Principal / Headmaster
                </span>
              </div>
            </div>

            <div className="mt-3 pt-1.5 border-t border-black flex items-center justify-between text-[8px] text-black font-mono">
              <span>{settings.name} — Consolidated All-Exams Academic Record</span>
              <span>Generated: {new Date().toLocaleString()}</span>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};


