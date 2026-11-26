import React, { useState, useMemo } from 'react';
import { FeeCategory, FeePayment, PaymentMethod, SchoolDatabase, Student } from '../types';
import {
  AlertCircle,
  Check,
  CheckCircle2,
  Clock,
  Download,
  FileSpreadsheet,
  Pencil,
  PlusCircle,
  Printer,
  Receipt,
  Search,
  Sliders,
  X,
} from 'lucide-react';
import { exportToCSV } from '../services/storage';
import { WhatsAppIcon } from './WhatsAppIcon';
import {
  cleanPhoneNumber,
  createWhatsAppUrl,
  generateClassFeeDigest,
  generateFeeReminderMessage,
  openWhatsAppChat,
} from '../services/whatsapp';
import { BulkWhatsAppDispatcherModal, BulkRecipient } from './BulkWhatsAppDispatcherModal';

interface FeesViewProps {
  db: SchoolDatabase;
  onRecordPayment: (payment: FeePayment) => void;
  onPrintReceipt: (payment: FeePayment, student: Student, dueAmount: number) => void;
  isRecordModalOpen: boolean;
  setIsRecordModalOpen: (open: boolean) => void;
  onUpdateStudentFee?: (studentId: string, annualTarget: number) => void;
  onBatchUpdateClassFees?: (className: string, annualTarget: number) => void;
}

export const FeesView: React.FC<FeesViewProps> = ({
  db,
  onRecordPayment,
  onPrintReceipt,
  isRecordModalOpen,
  setIsRecordModalOpen,
  onUpdateStudentFee,
  onBatchUpdateClassFees,
}) => {
  const { students, fees, settings, studentFeeConfigs } = db;

  const [activeTab, setActiveTab] = useState<'ledger' | 'transactions'>('ledger');
  const [searchTerm, setSearchTerm] = useState('');
  const [statusFilter, setStatusFilter] = useState<'ALL' | 'PAID' | 'PARTIAL' | 'UNPAID'>('ALL');
  const [classFilter, setClassFilter] = useState('ALL');
  const [isBulkModalOpen, setIsBulkModalOpen] = useState(false);

  // Annual Target Fee Editing State
  const [editingStudentFee, setEditingStudentFee] = useState<{ student: Student; currentTarget: number } | null>(null);
  const [tempTargetFee, setTempTargetFee] = useState<number>(24000);
  const [isBatchFeeModalOpen, setIsBatchFeeModalOpen] = useState<boolean>(false);
  const [batchTargetClass, setBatchTargetClass] = useState<string>('Grade 10');
  const [batchTargetAmount, setBatchTargetAmount] = useState<number>(24000);
  const [feeSuccessToast, setFeeSuccessToast] = useState<string | null>(null);

  // Classes list
  const classesList = useMemo(() => {
    if (db.classes && db.classes.length > 0) {
      return db.classes.map((c) => c.name);
    }
    const set = new Set(students.map((s) => s.classGrade));
    return set.size ? Array.from(set) : ['Grade 10', 'Grade 9', 'Grade 8', 'Grade 5'];
  }, [db.classes, students]);

  // Form State for new payment
  const [formStudentId, setFormStudentId] = useState(students[0]?.id || '');
  const [formCategory, setFormCategory] = useState<FeeCategory>('Tuition');
  const [formAmount, setFormAmount] = useState<number>(1000);
  const [formDate, setFormDate] = useState(new Date().toISOString().split('T')[0]);
  const [formMethod, setFormMethod] = useState<PaymentMethod>('Cash');
  const [formReference, setFormReference] = useState('');
  const [formNotes, setFormNotes] = useState('');
  const [modalClassFilter, setModalClassFilter] = useState<string>('ALL');
  const [studentSearchInModal, setStudentSearchInModal] = useState<string>('');

  // Filtered students for Record Payment modal based on selected class and search
  const modalFilteredStudents = useMemo(() => {
    return students.filter((s) => {
      const matchClass = modalClassFilter === 'ALL' || s.classGrade === modalClassFilter;
      const matchSearch =
        !studentSearchInModal ||
        s.name.toLowerCase().includes(studentSearchInModal.toLowerCase()) ||
        s.rollNo.toLowerCase().includes(studentSearchInModal.toLowerCase()) ||
        s.admissionNo.toLowerCase().includes(studentSearchInModal.toLowerCase());
      return matchClass && matchSearch;
    });
  }, [students, modalClassFilter, studentSearchInModal]);

  const handleSelectModalClass = (cls: string) => {
    setModalClassFilter(cls);
    const matching = cls === 'ALL' ? students : students.filter((s) => s.classGrade === cls);
    if (matching.length > 0 && !matching.some((s) => s.id === formStudentId)) {
      setFormStudentId(matching[0].id);
      const ledger = studentLedger.find((l) => l.student.id === matching[0].id);
      if (ledger && ledger.due > 0) setFormAmount(ledger.due);
    }
  };

  // Selected student in form
  const currentFormStudent = students.find((s) => s.id === formStudentId) || students[0];

  // Set Student Target Fee Modal Filtering State (Class Pills & Student Search)
  const [feeModalClassFilter, setFeeModalClassFilter] = useState<string>('ALL');
  const [feeModalStudentSearch, setFeeModalStudentSearch] = useState<string>('');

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
    if (matching.length > 0 && (!editingStudentFee || !matching.some((s) => s.id === editingStudentFee.student.id))) {
      const targetStd = matching[0];
      const cur = studentFeeConfigs[targetStd.id] || 24000;
      setEditingStudentFee({ student: targetStd, currentTarget: cur });
      setTempTargetFee(cur);
    }
  };

  // Financial calculations
  const totalCollected = useMemo(() => {
    return fees.reduce((sum, f) => sum + f.amount, 0);
  }, [fees]);

  const studentLedger = useMemo(() => {
    return students.map((std) => {
      const annualTarget = studentFeeConfigs[std.id] || 24000;
      const studentPayments = fees.filter((f) => f.studentId === std.id);
      const paidTotal = studentPayments.reduce((sum, f) => sum + f.amount, 0);
      const due = Math.max(0, annualTarget - paidTotal);

      let status: 'PAID' | 'PARTIAL' | 'UNPAID' = 'UNPAID';
      if (paidTotal >= annualTarget) status = 'PAID';
      else if (paidTotal > 0) status = 'PARTIAL';

      return {
        student: std,
        annualTarget,
        paidTotal,
        due,
        status,
        paymentsCount: studentPayments.length,
      };
    });
  }, [students, fees, studentFeeConfigs]);

  const totalExpected = studentLedger.reduce((sum, item) => sum + item.annualTarget, 0);
  const totalOutstanding = Math.max(0, totalExpected - totalCollected);

  // Filter ledger
  const filteredLedger = useMemo(() => {
    return studentLedger.filter((item) => {
      const matchSearch =
        item.student.name.toLowerCase().includes(searchTerm.toLowerCase()) ||
        item.student.admissionNo.toLowerCase().includes(searchTerm.toLowerCase()) ||
        item.student.classGrade.toLowerCase().includes(searchTerm.toLowerCase());
      const matchStatus = statusFilter === 'ALL' || item.status === statusFilter;
      const matchClass = classFilter === 'ALL' || item.student.classGrade === classFilter;
      return matchSearch && matchStatus && matchClass;
    });
  }, [studentLedger, searchTerm, statusFilter, classFilter]);

  const defaulters = useMemo(() => {
    return filteredLedger.filter((item) => item.due > 0);
  }, [filteredLedger]);

  const bulkRecipients: BulkRecipient[] = useMemo(() => {
    return defaulters.map((item) => {
      const msg = generateFeeReminderMessage({
        student: item.student,
        dueAmount: item.due,
        settings,
        dueDate: new Date(Date.now() + 7 * 86400000).toISOString().split('T')[0],
        feeTitle: 'Academic Tuition & Term Fees',
      });
      const validPhone = cleanPhoneNumber(item.student.guardianPhone, settings.whatsappCountryCode || '91');
      const url = createWhatsAppUrl(item.student.guardianPhone, msg, settings.whatsappCountryCode || '91', settings.whatsappRoute || 'web');
      return {
        id: item.student.id,
        student: item.student,
        guardianName: item.student.guardianName || 'Parent',
        guardianPhone: item.student.guardianPhone,
        titleBadge: `Due: ${settings.currency}${item.due.toLocaleString()}`,
        statusDetail: `${item.student.classGrade} (${item.student.section}) • Roll #${item.student.rollNo} • Paid ${settings.currency}${item.paidTotal}/${item.annualTarget}`,
        message: msg,
        url,
        validPhone,
      };
    });
  }, [defaulters, settings]);

  const classDigest = useMemo(() => {
    return generateClassFeeDigest({
      className: classFilter === 'ALL' ? 'All Classes' : classFilter,
      defaultersCount: defaulters.length,
      settings,
      dueDate: new Date(Date.now() + 7 * 86400000).toISOString().split('T')[0],
    });
  }, [classFilter, defaulters.length, settings]);

  // Handle submit payment
  const handleSavePayment = (e: React.FormEvent) => {
    e.preventDefault();
    if (!formStudentId || formAmount <= 0) return;

    const receiptNum = `REC-2026-${String(fees.length + 1001).padStart(4, '0')}`;
    const newPayment: FeePayment = {
      id: `fee-rec-${Date.now()}`,
      receiptNo: receiptNum,
      studentId: formStudentId,
      category: formCategory,
      amount: Number(formAmount),
      date: formDate,
      paymentMethod: formMethod,
      referenceNo: formReference || undefined,
      notes: formNotes || undefined,
    };

    onRecordPayment(newPayment);
    setIsRecordModalOpen(false);

    // Auto prompt print receipt
    const targetStudent = students.find((s) => s.id === formStudentId);
    if (targetStudent) {
      const ledgerItem = studentLedger.find((l) => l.student.id === formStudentId);
      const remainingDue = Math.max(0, (ledgerItem?.due || 0) - Number(formAmount));
      onPrintReceipt(newPayment, targetStudent, remainingDue);
    }
  };

  const handleExportCSV = () => {
    if (activeTab === 'ledger') {
      const headers = [
        'Admission No',
        'Student Name',
        'Class',
        'Section',
        'Annual Fee Target',
        'Total Paid',
        'Due Balance',
        'Status',
      ];
      const rows = filteredLedger.map((l) => [
        l.student.admissionNo,
        l.student.name,
        l.student.classGrade,
        l.student.section,
        l.annualTarget,
        l.paidTotal,
        l.due,
        l.status,
      ]);
      exportToCSV(
        `ScholarDesk_Fee_Ledger_${new Date().toISOString().split('T')[0]}.csv`,
        [headers, ...rows]
      );
    } else {
      const headers = [
        'Receipt No',
        'Date',
        'Admission No',
        'Student Name',
        'Category',
        'Payment Method',
        'Amount',
        'Reference No',
        'Notes',
      ];
      const rows = fees.map((f) => {
        const std = students.find((s) => s.id === f.studentId);
        return [
          f.receiptNo,
          f.date,
          std?.admissionNo || '',
          std?.name || '',
          f.category,
          f.paymentMethod,
          f.amount,
          f.referenceNo || '',
          f.notes || '',
        ];
      });
      exportToCSV(
        `ScholarDesk_Fee_Transactions_${new Date().toISOString().split('T')[0]}.csv`,
        [headers, ...rows]
      );
    }
  };

  return (
    <div className="space-y-5">
      {/* Top Header */}
      <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
        <div>
          <h2 className="text-lg font-bold text-white tracking-tight flex items-center gap-2">
            <Receipt className="w-5 h-5 text-teal-400" />
            Fee Management & Accounts
          </h2>
          <p className="text-xs text-slate-400">
            Offline billing ledger, fee receipts, and payment accounts
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <button
            onClick={handleExportCSV}
            className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-slate-800 hover:bg-slate-750 text-slate-300 text-xs font-medium border border-slate-700 transition"
          >
            <FileSpreadsheet className="w-3.5 h-3.5 text-emerald-400" />
            <span>Export CSV</span>
          </button>
          <button
            onClick={() => {
              const initialClass = classFilter === 'ALL' ? 'ALL' : classFilter;
              setFeeModalClassFilter(initialClass);
              setFeeModalStudentSearch('');
              const matching = initialClass === 'ALL' ? students : students.filter((s) => s.classGrade === initialClass);
              const first = matching[0] || students[0];
              if (first) {
                const cur = studentFeeConfigs[first.id] || 24000;
                setEditingStudentFee({
                  student: first,
                  currentTarget: cur,
                });
                setTempTargetFee(cur);
              }
            }}
            className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-slate-800 hover:bg-slate-750 text-teal-300 text-xs font-semibold border border-teal-700/60 hover:border-teal-500/80 transition cursor-pointer shadow-sm"
            title="Set annual target fee for individual students"
          >
            <Pencil className="w-3.5 h-3.5 text-teal-400" />
            <span>Set Student Target Fee</span>
          </button>
          <button
            onClick={() => {
              setBatchTargetClass(classFilter === 'ALL' ? (classesList[0] || 'Grade 10') : classFilter);
              setIsBatchFeeModalOpen(true);
            }}
            className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-slate-800 hover:bg-slate-750 text-indigo-300 text-xs font-semibold border border-indigo-700/60 hover:border-indigo-500/80 transition cursor-pointer shadow-sm"
            title="Set annual target fee for all students in a class"
          >
            <Sliders className="w-3.5 h-3.5 text-indigo-400" />
            <span>Set Class Target Fee</span>
          </button>
          <button
            onClick={() => {
              const initialClass = classFilter === 'ALL' ? 'ALL' : classFilter;
              setModalClassFilter(initialClass);
              setStudentSearchInModal('');
              const matching = initialClass === 'ALL' ? students : students.filter((s) => s.classGrade === initialClass);
              if (matching.length > 0 && (!formStudentId || !matching.some((s) => s.id === formStudentId))) {
                setFormStudentId(matching[0].id);
                const ledger = studentLedger.find((l) => l.student.id === matching[0].id);
                if (ledger && ledger.due > 0) setFormAmount(ledger.due);
              }
              setIsRecordModalOpen(true);
            }}
            className="flex items-center gap-1.5 px-3.5 py-1.5 rounded-lg bg-blue-600 hover:bg-blue-500 text-white text-xs font-semibold shadow-md shadow-blue-900/30 transition active:scale-95"
          >
            <PlusCircle className="w-4 h-4" />
            <span>Record Payment</span>
          </button>
        </div>
      </div>

      {/* Success Notification Toast */}
      {feeSuccessToast && (
        <div className="p-3 rounded-xl bg-emerald-950/80 border border-emerald-500/50 text-emerald-200 text-xs flex items-center justify-between shadow-lg animate-in fade-in">
          <div className="flex items-center gap-2">
            <CheckCircle2 className="w-4 h-4 text-emerald-400 shrink-0" />
            <span>{feeSuccessToast}</span>
          </div>
          <button
            onClick={() => setFeeSuccessToast(null)}
            className="text-emerald-400 hover:text-white p-1"
          >
            <X className="w-3.5 h-3.5" />
          </button>
        </div>
      )}

      {/* Financial KPIs */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-3.5">
        <div className="p-4 rounded-xl bg-slate-850 border border-emerald-500/30">
          <span className="text-xs text-emerald-400 font-medium">Total Fees Collected</span>
          <div className="text-2xl font-black text-white mt-1 font-mono">
            {settings.currency}
            {totalCollected.toLocaleString(undefined, { minimumFractionDigits: 2 })}
          </div>
          <p className="text-[11px] text-slate-400 mt-1">Across {fees.length} verified receipts</p>
        </div>

        <div className="p-4 rounded-xl bg-slate-850 border border-amber-500/30">
          <span className="text-xs text-amber-400 font-medium">Outstanding Balances</span>
          <div className="text-2xl font-black text-amber-400 mt-1 font-mono">
            {settings.currency}
            {totalOutstanding.toLocaleString(undefined, { minimumFractionDigits: 2 })}
          </div>
          <p className="text-[11px] text-slate-400 mt-1">Pending parent fee collections</p>
        </div>

        <div className="p-4 rounded-xl bg-slate-850 border border-slate-800">
          <span className="text-xs text-slate-400 font-medium">Expected Total Turnover</span>
          <div className="text-2xl font-black text-slate-200 mt-1 font-mono">
            {settings.currency}
            {totalExpected.toLocaleString(undefined, { minimumFractionDigits: 2 })}
          </div>
          <p className="text-[11px] text-slate-400 mt-1">
            Collection rate: {totalExpected > 0 ? Math.round((totalCollected / totalExpected) * 100) : 0}%
          </p>
        </div>
      </div>

      {/* Navigation Sub-Tabs */}
      <div className="flex border-b border-slate-800 gap-4">
        <button
          onClick={() => setActiveTab('ledger')}
          className={`pb-2.5 text-xs font-semibold border-b-2 transition ${
            activeTab === 'ledger'
              ? 'border-blue-500 text-blue-400'
              : 'border-transparent text-slate-400 hover:text-slate-200'
          }`}
        >
          Student Fee Ledger ({students.length})
        </button>
        <button
          onClick={() => setActiveTab('transactions')}
          className={`pb-2.5 text-xs font-semibold border-b-2 transition ${
            activeTab === 'transactions'
              ? 'border-blue-500 text-blue-400'
              : 'border-transparent text-slate-400 hover:text-slate-200'
          }`}
        >
          Receipts & Payment History ({fees.length})
        </button>
      </div>

      {/* Filter and Search Bar */}
      <div className="p-3.5 rounded-xl bg-slate-850 border border-slate-800 flex flex-col md:flex-row items-center gap-3">
        <div className="relative flex-1 w-full">
          <Search className="w-4 h-4 absolute left-3 top-2.5 text-slate-400" />
          <input
            type="text"
            placeholder="Search by student name, admission number, or receipt..."
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
            className="w-full pl-9 pr-4 py-1.5 rounded-lg bg-slate-900 border border-slate-700 text-slate-200 placeholder-slate-500 text-xs focus:outline-none focus:border-blue-500"
          />
        </div>

        {activeTab === 'ledger' && (
          <div className="flex flex-wrap items-center gap-2">
            <div className="flex items-center gap-1.5">
              <span className="text-xs text-slate-400">Class:</span>
              <select
                value={classFilter}
                onChange={(e) => setClassFilter(e.target.value)}
                className="px-3 py-1.5 rounded-lg bg-slate-900 border border-slate-700 text-slate-300 text-xs focus:outline-none focus:border-blue-500 font-medium"
              >
                <option value="ALL">All Classes</option>
                {classesList.map((c) => (
                  <option key={c} value={c}>
                    {c}
                  </option>
                ))}
              </select>
            </div>

            <div className="flex items-center gap-1.5">
              <span className="text-xs text-slate-400">Status:</span>
              <select
                value={statusFilter}
                onChange={(e) => setStatusFilter(e.target.value as any)}
                className="px-3 py-1.5 rounded-lg bg-slate-900 border border-slate-700 text-slate-300 text-xs focus:outline-none focus:border-blue-500"
              >
                <option value="ALL">All Statuses</option>
                <option value="PAID">Fully Paid</option>
                <option value="PARTIAL">Partial Balance</option>
                <option value="UNPAID">Unpaid</option>
              </select>
            </div>

            {defaulters.length > 0 && (
              <button
                onClick={() => setIsBulkModalOpen(true)}
                className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-semibold shadow-sm transition active:scale-95 ml-auto"
                title={`Send bulk fee reminder messages via WhatsApp to ${defaulters.length} parents with pending dues`}
              >
                <WhatsAppIcon className="w-3.5 h-3.5" />
                <span>Bulk WhatsApp Fees ({defaulters.length})</span>
              </button>
            )}
          </div>
        )}
      </div>

      {/* Target Fee Quick Guidance Callout */}
      <div className="px-4 py-2.5 rounded-xl bg-slate-850/70 border border-slate-800 text-[11px] text-slate-400 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-2">
        <div className="flex items-center gap-2">
          <span className="w-2 h-2 rounded-full bg-teal-400 shrink-0" />
          <span>
            <strong className="text-slate-200">Annual Target Fees:</strong> Configure student target fees via the <strong className="text-teal-300">Set Student Target Fee</strong> button above, the <strong className="text-teal-300">Target Fee</strong> button on each row, or click <strong className="text-indigo-300">Set Class Target Fee</strong> for class-wide updates.
          </span>
        </div>
      </div>

      {/* Tab 1: Ledger Table */}
      {activeTab === 'ledger' ? (
        <div className="bg-slate-850 border border-slate-800 rounded-2xl overflow-hidden shadow-sm">
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs text-slate-300">
              <thead className="bg-slate-900/90 text-slate-400 border-b border-slate-800 uppercase tracking-wider font-semibold text-[11px]">
                <tr>
                  <th className="py-3 px-4">Adm No</th>
                  <th className="py-3 px-4">Student</th>
                  <th className="py-3 px-4">Class</th>
                  <th className="py-3 px-4 text-right">Annual Target</th>
                  <th className="py-3 px-4 text-right">Total Paid</th>
                  <th className="py-3 px-4 text-right">Remaining Due</th>
                  <th className="py-3 px-4 text-center">Status</th>
                  <th className="py-3 px-4 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-800/60">
                {filteredLedger.length === 0 ? (
                  <tr>
                    <td colSpan={8} className="py-8 text-center text-slate-500 text-xs">
                      No student records found.
                    </td>
                  </tr>
                ) : (
                  filteredLedger.map((item) => (
                    <tr key={item.student.id} className="hover:bg-slate-800/40 transition">
                      <td className="py-3 px-4 font-mono font-medium text-blue-400">
                        {item.student.admissionNo}
                      </td>
                      <td className="py-3 px-4 font-semibold text-white">
                        {item.student.name}
                      </td>
                      <td className="py-3 px-4 text-slate-300">
                        {item.student.classGrade} ({item.student.section})
                      </td>
                      <td className="py-3 px-4 text-right font-mono text-slate-300">
                        <div className="flex items-center justify-end gap-1.5">
                          <span className="font-semibold text-white">
                            {settings.currency}
                            {item.annualTarget.toLocaleString()}
                          </span>
                          <button
                            type="button"
                            onClick={() => {
                              setFeeModalClassFilter(item.student.classGrade);
                              setFeeModalStudentSearch('');
                              setEditingStudentFee({
                                student: item.student,
                                currentTarget: item.annualTarget,
                              });
                              setTempTargetFee(item.annualTarget);
                            }}
                            className="p-1 rounded-md bg-slate-800 hover:bg-teal-600/20 text-slate-400 hover:text-teal-300 border border-slate-700/60 hover:border-teal-500/40 transition cursor-pointer"
                            title={`Set/edit annual target fee for ${item.student.name}`}
                          >
                            <Pencil className="w-3 h-3" />
                          </button>
                        </div>
                      </td>
                      <td className="py-3 px-4 text-right font-mono font-bold text-emerald-400">
                        {settings.currency}
                        {item.paidTotal.toLocaleString()}
                      </td>
                      <td className="py-3 px-4 text-right font-mono font-bold text-amber-400">
                        {settings.currency}
                        {item.due.toLocaleString()}
                      </td>
                      <td className="py-3 px-4 text-center">
                        <span
                          className={`px-2 py-0.5 rounded text-[10px] font-bold ${
                            item.status === 'PAID'
                              ? 'bg-emerald-500/15 text-emerald-400 border border-emerald-500/30'
                              : item.status === 'PARTIAL'
                              ? 'bg-amber-500/15 text-amber-400 border border-amber-500/30'
                              : 'bg-rose-500/15 text-rose-400 border border-rose-500/30'
                          }`}
                        >
                          {item.status}
                        </span>
                      </td>
                      <td className="py-3 px-4 text-right">
                        <div className="flex items-center justify-end gap-1.5">
                          {item.due > 0 && (
                            <button
                              onClick={() => {
                                const msg = generateFeeReminderMessage({
                                  student: item.student,
                                  dueAmount: item.due,
                                  settings,
                                });
                                openWhatsAppChat(
                                  item.student.guardianPhone,
                                  msg,
                                  settings.whatsappCountryCode || '91'
                                );
                              }}
                              className="flex items-center gap-1 px-2 py-1 rounded-lg bg-emerald-600/20 hover:bg-emerald-600/30 text-emerald-300 text-xs font-semibold border border-emerald-500/30 transition active:scale-95"
                              title={`Send WhatsApp fee reminder to ${item.student.guardianName || 'Parent'} (${item.student.guardianPhone})`}
                            >
                              <WhatsAppIcon className="w-3.5 h-3.5 text-emerald-400" />
                              <span className="hidden sm:inline">WhatsApp</span>
                            </button>
                          )}
                          <button
                            type="button"
                            onClick={() => {
                              setFeeModalClassFilter(item.student.classGrade);
                              setFeeModalStudentSearch('');
                              setEditingStudentFee({
                                student: item.student,
                                currentTarget: item.annualTarget,
                              });
                              setTempTargetFee(item.annualTarget);
                            }}
                            className="px-2 py-1 rounded-lg bg-teal-600/20 hover:bg-teal-600/30 text-teal-300 text-xs font-semibold border border-teal-500/30 transition cursor-pointer"
                            title={`Set/edit annual target fee for ${item.student.name}`}
                          >
                            Target Fee
                          </button>
                          <button
                            onClick={() => {
                              setModalClassFilter(item.student.classGrade);
                              setStudentSearchInModal('');
                              setFormStudentId(item.student.id);
                              setFormAmount(item.due > 0 ? item.due : 500);
                              setIsRecordModalOpen(true);
                            }}
                            className="px-2.5 py-1 rounded-lg bg-blue-600/20 hover:bg-blue-600/30 text-blue-400 text-xs font-semibold border border-blue-500/30 transition"
                          >
                            Collect Fee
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
      ) : (
        /* Tab 2: Transactions / Receipts History */
        <div className="bg-slate-850 border border-slate-800 rounded-2xl overflow-hidden shadow-sm">
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs text-slate-300">
              <thead className="bg-slate-900/90 text-slate-400 border-b border-slate-800 uppercase tracking-wider font-semibold text-[11px]">
                <tr>
                  <th className="py-3 px-4">Receipt No</th>
                  <th className="py-3 px-4">Date</th>
                  <th className="py-3 px-4">Student Name</th>
                  <th className="py-3 px-4">Fee Category</th>
                  <th className="py-3 px-4">Payment Method</th>
                  <th className="py-3 px-4 text-right">Amount</th>
                  <th className="py-3 px-4 text-right">Print Receipt</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-800/60">
                {fees.map((f) => {
                  const std = students.find((s) => s.id === f.studentId);
                  const ledgerItem = studentLedger.find((l) => l.student.id === f.studentId);
                  const due = ledgerItem?.due || 0;

                  return (
                    <tr key={f.id} className="hover:bg-slate-800/40 transition">
                      <td className="py-3 px-4 font-mono font-bold text-blue-400">{f.receiptNo}</td>
                      <td className="py-3 px-4 text-slate-400">{f.date}</td>
                      <td className="py-3 px-4 font-semibold text-white">
                        {std?.name || 'Unknown Student'}
                      </td>
                      <td className="py-3 px-4 text-slate-300">{f.category} Fee</td>
                      <td className="py-3 px-4">
                        <span className="px-2 py-0.5 rounded bg-slate-800 border border-slate-700 text-[10px] text-slate-300">
                          {f.paymentMethod}
                        </span>
                      </td>
                      <td className="py-3 px-4 text-right font-mono font-bold text-emerald-400">
                        {settings.currency}
                        {f.amount.toLocaleString(undefined, { minimumFractionDigits: 2 })}
                      </td>
                      <td className="py-3 px-4 text-right">
                        <button
                          onClick={() => {
                            if (std) onPrintReceipt(f, std, due);
                          }}
                          className="flex items-center gap-1.5 px-2.5 py-1 rounded-lg bg-slate-800 hover:bg-slate-750 text-slate-200 text-xs font-medium border border-slate-700 transition ml-auto"
                        >
                          <Printer className="w-3.5 h-3.5 text-blue-400" />
                          <span>Receipt</span>
                        </button>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* Modal: Record Fee Payment */}
      {isRecordModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/80 backdrop-blur-sm animate-in fade-in">
          <div className="w-full max-w-lg bg-slate-900 border border-slate-800 rounded-2xl shadow-2xl overflow-hidden flex flex-col max-h-[92vh]">
            <div className="px-6 py-4 border-b border-slate-800 flex items-center justify-between bg-slate-850">
              <h3 className="font-bold text-white text-sm flex items-center gap-2">
                <Receipt className="w-4 h-4 text-teal-400" />
                Record Fee Payment & Issue Receipt
              </h3>
              <button
                onClick={() => setIsRecordModalOpen(false)}
                className="text-slate-400 hover:text-white p-1 rounded-lg hover:bg-slate-800"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <form onSubmit={handleSavePayment} className="p-6 overflow-y-auto space-y-4 text-xs">
              {/* 1. Class Selection */}
              <div>
                <div className="flex items-center justify-between mb-1.5">
                  <label className="text-slate-300 font-semibold text-xs flex items-center gap-1.5">
                    <span>1. Select Class / Grade *</span>
                  </label>
                  <span className="text-[11px] text-blue-400 font-medium">
                    {modalFilteredStudents.length} {modalFilteredStudents.length === 1 ? 'student' : 'students'} shown
                  </span>
                </div>

                {/* Class Filter Pills */}
                <div className="flex flex-wrap items-center gap-1.5 mb-2">
                  <button
                    type="button"
                    onClick={() => handleSelectModalClass('ALL')}
                    className={`px-2.5 py-1 rounded-lg text-xs font-medium border transition cursor-pointer ${
                      modalClassFilter === 'ALL'
                        ? 'bg-blue-600 text-white border-blue-500 shadow-sm shadow-blue-900/40'
                        : 'bg-transparent text-slate-400 border-slate-700 hover:text-white hover:border-blue-500/50 hover:bg-blue-600/10'
                    }`}
                  >
                    All Classes ({students.length})
                  </button>
                  {classesList.map((cls) => {
                    const count = students.filter((s) => s.classGrade === cls).length;
                    const isSelected = modalClassFilter === cls;
                    return (
                      <button
                        key={cls}
                        type="button"
                        onClick={() => handleSelectModalClass(cls)}
                        className={`px-2.5 py-1 rounded-lg text-xs font-medium border transition cursor-pointer ${
                          isSelected
                            ? 'bg-blue-600 text-white border-blue-500 shadow-sm shadow-blue-900/40'
                            : 'bg-transparent text-slate-400 border-slate-700 hover:text-white hover:border-blue-500/50 hover:bg-blue-600/10'
                        }`}
                      >
                        {cls} ({count})
                      </button>
                    );
                  })}
                </div>
              </div>

              {/* 2. Student Selection List Box (Transparent with Blue Highlight) */}
              <div>
                <div className="flex items-center justify-between mb-1">
                  <label className="text-slate-300 font-semibold text-xs">
                    2. Select Student *
                  </label>
                  <span className="text-[10px] text-slate-400">
                    Click a student to select
                  </span>
                </div>

                {/* Transparent List Box Container */}
                <div className="w-full bg-transparent border border-slate-700 rounded-xl overflow-hidden shadow-inner focus-within:border-blue-500 focus-within:ring-1 focus-within:ring-blue-500">
                  {/* Search inside listbox if multiple students */}
                  {students.length > 3 && (
                    <div className="p-2 border-b border-slate-800 bg-transparent flex items-center gap-2">
                      <Search className="w-3.5 h-3.5 text-slate-400 shrink-0" />
                      <input
                        type="text"
                        placeholder="Search student by name, roll no, or admission no..."
                        value={studentSearchInModal}
                        onChange={(e) => setStudentSearchInModal(e.target.value)}
                        className="w-full bg-transparent border-0 text-white text-xs placeholder-slate-500 focus:outline-none"
                      />
                      {studentSearchInModal && (
                        <button
                          type="button"
                          onClick={() => setStudentSearchInModal('')}
                          className="text-slate-400 hover:text-white"
                        >
                          <X className="w-3.5 h-3.5" />
                        </button>
                      )}
                    </div>
                  )}

                  {/* Scrollable Transparent List with Blue Highlight on Selected */}
                  <div className="max-h-48 overflow-y-auto divide-y divide-slate-800/60 bg-transparent">
                    {modalFilteredStudents.length === 0 ? (
                      <div className="p-4 text-center text-slate-500 text-xs bg-transparent">
                        No students found for {modalClassFilter === 'ALL' ? 'the search' : modalClassFilter}.
                      </div>
                    ) : (
                      modalFilteredStudents.map((s) => {
                        const isSelected = formStudentId === s.id;
                        const ledgerItem = studentLedger.find((l) => l.student.id === s.id);
                        return (
                          <div
                            key={s.id}
                            role="option"
                            aria-selected={isSelected}
                            onClick={() => {
                              setFormStudentId(s.id);
                              if (ledgerItem && ledgerItem.due > 0) {
                                setFormAmount(ledgerItem.due);
                              }
                            }}
                            className={`px-3 py-2 text-xs flex items-center justify-between cursor-pointer transition select-none ${
                              isSelected
                                ? 'bg-blue-600 text-white font-medium border-l-4 border-l-blue-300 shadow-sm shadow-blue-900/30'
                                : 'bg-transparent text-slate-300 hover:bg-blue-600/20 hover:text-white'
                            }`}
                          >
                            <div className="flex items-center gap-2.5 min-w-0">
                              <span
                                className={`w-6 h-6 rounded-full flex items-center justify-center text-[10px] font-bold shrink-0 ${
                                  isSelected
                                    ? 'bg-white text-blue-700'
                                    : 'bg-slate-800/80 text-slate-300 border border-slate-700/60'
                                }`}
                              >
                                {s.rollNo}
                              </span>
                              <div className="truncate">
                                <div className={`truncate font-medium ${isSelected ? 'text-white font-semibold' : 'text-slate-200'}`}>
                                  {s.name}
                                </div>
                                <div className={`text-[10px] ${isSelected ? 'text-blue-100' : 'text-slate-400'}`}>
                                  {s.classGrade} ({s.section}) • Adm: {s.admissionNo}
                                </div>
                              </div>
                            </div>

                            <div className="flex items-center gap-2 shrink-0 ml-2">
                              <span
                                className={`text-[10px] px-2 py-0.5 rounded-full font-mono font-medium ${
                                  isSelected
                                    ? 'bg-blue-700 text-white border border-blue-400/50'
                                    : ledgerItem?.due && ledgerItem.due > 0
                                    ? 'bg-amber-950/70 text-amber-300 border border-amber-800/60'
                                    : 'bg-emerald-950/70 text-emerald-300 border border-emerald-800/60'
                                }`}
                              >
                                Due: {settings.currency}{ledgerItem ? ledgerItem.due.toLocaleString() : 0}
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

              {/* Student quick snapshot */}
              {currentFormStudent && (
                <div className="p-3 rounded-xl bg-slate-900/60 border border-slate-800 text-[11px] grid grid-cols-1 sm:grid-cols-3 gap-2.5 items-center">
                  <div>
                    <span className="text-slate-500 block">Class & Roll</span>
                    <strong className="text-slate-300 font-semibold truncate block">
                      {currentFormStudent.classGrade} ({currentFormStudent.section}) • #{currentFormStudent.rollNo}
                    </strong>
                  </div>
                  <div>
                    <span className="text-slate-500 block">Annual Target Fee</span>
                    <div className="flex items-center gap-1.5 mt-0.5">
                      <strong className="text-teal-300 font-mono font-bold">
                        {settings.currency}
                        {(studentFeeConfigs[currentFormStudent.id] || 24000).toLocaleString()}
                      </strong>
                      <button
                        type="button"
                        onClick={() => {
                          const current = studentFeeConfigs[currentFormStudent.id] || 24000;
                          setFeeModalClassFilter(currentFormStudent.classGrade);
                          setFeeModalStudentSearch('');
                          setEditingStudentFee({ student: currentFormStudent, currentTarget: current });
                          setTempTargetFee(current);
                        }}
                        className="inline-flex items-center gap-0.5 px-1.5 py-0.5 rounded bg-slate-800 hover:bg-slate-700 text-[10px] text-blue-400 border border-slate-700 cursor-pointer"
                        title="Edit annual target fee for this student"
                      >
                        <Pencil className="w-2.5 h-2.5" />
                        <span>Edit</span>
                      </button>
                    </div>
                  </div>
                  <div className="sm:text-right">
                    <span className="text-slate-500 block">Guardian Phone</span>
                    <strong className="text-slate-300 font-mono truncate block">
                      {currentFormStudent.guardianPhone}
                    </strong>
                  </div>
                </div>
              )}

              {/* Amount & Category */}
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-slate-400 mb-1 font-medium">
                    Payment Amount ({settings.currency}) *
                  </label>
                  <input
                    type="number"
                    required
                    min={1}
                    value={formAmount}
                    onChange={(e) => setFormAmount(Number(e.target.value))}
                    className="w-full px-3 py-2 rounded-lg bg-transparent border border-slate-700 text-white font-mono font-bold text-sm focus:border-blue-500 focus:ring-1 focus:ring-blue-500 focus:outline-none"
                  />
                </div>
                <div>
                  <label className="block text-slate-400 mb-1 font-medium">Fee Category *</label>
                  <select
                    value={formCategory}
                    onChange={(e) => setFormCategory(e.target.value as FeeCategory)}
                    className="w-full px-3 py-2 rounded-lg bg-transparent border border-slate-700 text-white focus:border-blue-500 focus:ring-1 focus:ring-blue-500 focus:outline-none"
                  >
                    <option value="Tuition" className="bg-slate-900 text-white">Tuition Fee</option>
                    <option value="Admission" className="bg-slate-900 text-white">Admission Fee</option>
                    <option value="Exam" className="bg-slate-900 text-white">Examination Fee</option>
                    <option value="Transport" className="bg-slate-900 text-white">Transport Bus Fee</option>
                    <option value="Lab & Science" className="bg-slate-900 text-white">Lab & Science Fee</option>
                    <option value="Library" className="bg-slate-900 text-white">Library Fee</option>
                    <option value="Sports" className="bg-slate-900 text-white">Sports Fee</option>
                    <option value="Miscellaneous" className="bg-slate-900 text-white">Miscellaneous</option>
                  </select>
                </div>
              </div>

              {/* Date & Payment Method */}
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-slate-400 mb-1 font-medium">Payment Date *</label>
                  <input
                    type="date"
                    required
                    value={formDate}
                    onChange={(e) => setFormDate(e.target.value)}
                    className="w-full px-3 py-2 rounded-lg bg-transparent border border-slate-700 text-white focus:border-blue-500 focus:ring-1 focus:ring-blue-500 focus:outline-none"
                  />
                </div>
                <div>
                  <label className="block text-slate-400 mb-1 font-medium">Payment Method *</label>
                  <select
                    value={formMethod}
                    onChange={(e) => setFormMethod(e.target.value as PaymentMethod)}
                    className="w-full px-3 py-2 rounded-lg bg-transparent border border-slate-700 text-white focus:border-blue-500 focus:ring-1 focus:ring-blue-500 focus:outline-none"
                  >
                    <option value="Cash" className="bg-slate-900 text-white">Cash (Campus Counter)</option>
                    <option value="Bank Transfer" className="bg-slate-900 text-white">Bank Transfer / NEFT</option>
                    <option value="Card / POS" className="bg-slate-900 text-white">Debit / Credit Card (POS)</option>
                    <option value="Cheque" className="bg-slate-900 text-white">Bank Cheque / DD</option>
                    <option value="UPI / Online" className="bg-slate-900 text-white">UPI / QR Code</option>
                  </select>
                </div>
              </div>

              {/* Reference / Cheque No */}
              <div>
                <label className="block text-slate-400 mb-1 font-medium">
                  Transaction / Cheque / Bank Reference No (Optional)
                </label>
                <input
                  type="text"
                  placeholder="e.g. TXN-89421 or Cheque #10294"
                  value={formReference}
                  onChange={(e) => setFormReference(e.target.value)}
                  className="w-full px-3 py-2 rounded-lg bg-transparent border border-slate-700 text-white focus:border-blue-500 focus:ring-1 focus:ring-blue-500 focus:outline-none"
                />
              </div>

              {/* Notes */}
              <div>
                <label className="block text-slate-400 mb-1 font-medium">Receipt Remarks</label>
                <input
                  type="text"
                  placeholder="e.g. Term 1 clearance, paid in full"
                  value={formNotes}
                  onChange={(e) => setFormNotes(e.target.value)}
                  className="w-full px-3 py-2 rounded-lg bg-transparent border border-slate-700 text-white focus:border-blue-500 focus:ring-1 focus:ring-blue-500 focus:outline-none"
                />
              </div>

              <div className="pt-4 border-t border-slate-800 flex items-center justify-end gap-3">
                <button
                  type="button"
                  onClick={() => setIsRecordModalOpen(false)}
                  className="px-4 py-2 rounded-lg bg-slate-800 hover:bg-slate-750 text-slate-300 font-medium"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="px-5 py-2 rounded-lg bg-emerald-600 hover:bg-emerald-500 text-white font-semibold shadow-md shadow-emerald-900/30 flex items-center gap-1.5"
                >
                  <Receipt className="w-4 h-4" />
                  <span>Save & Print Receipt</span>
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Class Bulk WhatsApp Fee Reminders Modal */}
      <BulkWhatsAppDispatcherModal
        isOpen={isBulkModalOpen}
        onClose={() => setIsBulkModalOpen(false)}
        title={`Class Bulk Fee Due Reminders: ${classFilter === 'ALL' ? 'All Classes' : classFilter}`}
        category="fees"
        className={classFilter === 'ALL' ? 'All Classes' : classFilter}
        recipients={bulkRecipients}
        countryCode={settings.whatsappCountryCode || '91'}
        groupDigestMessage={classDigest}
        settings={settings}
      />

      {/* Modal 1: Edit Single Student Annual Target Fee */}
      {editingStudentFee && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/80 backdrop-blur-sm animate-in fade-in">
          <div className="w-full max-w-lg bg-slate-900 border border-slate-800 rounded-2xl shadow-2xl overflow-hidden flex flex-col max-h-[92vh]">
            <div className="px-6 py-4 border-b border-slate-800 flex items-center justify-between bg-slate-850">
              <h3 className="font-bold text-white text-sm flex items-center gap-2">
                <Pencil className="w-4 h-4 text-teal-400" />
                <span>Set Student Annual Target Fee</span>
              </h3>
              <button
                onClick={() => setEditingStudentFee(null)}
                className="text-slate-400 hover:text-white p-1 rounded-lg hover:bg-slate-800"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <form
              onSubmit={(e) => {
                e.preventDefault();
                if (onUpdateStudentFee) {
                  onUpdateStudentFee(editingStudentFee.student.id, tempTargetFee);
                }
                setFeeSuccessToast(
                  `Updated annual target fee for ${editingStudentFee.student.name} to ${settings.currency}${tempTargetFee.toLocaleString()}`
                );
                setEditingStudentFee(null);
                setTimeout(() => setFeeSuccessToast(null), 4000);
              }}
              className="p-6 overflow-y-auto space-y-4 text-xs"
            >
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
                  {classesList.map((cls) => {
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
                        const isSelected = editingStudentFee.student.id === s.id;
                        const curFee = studentFeeConfigs[s.id] || 24000;
                        return (
                          <div
                            key={s.id}
                            role="option"
                            aria-selected={isSelected}
                            onClick={() => {
                              setEditingStudentFee({ student: s, currentTarget: curFee });
                              setTempTargetFee(curFee);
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
                                Target: {settings.currency}{curFee.toLocaleString()}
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
                  <span className="font-bold text-white text-sm">
                    {editingStudentFee.student.name}
                  </span>
                  <span className="px-2 py-0.5 rounded bg-blue-600/20 text-blue-300 font-mono text-[10px] border border-blue-500/30">
                    Roll #{editingStudentFee.student.rollNo}
                  </span>
                </div>
                <p className="text-[11px] text-slate-400">
                  {editingStudentFee.student.classGrade} ({editingStudentFee.student.section}) • Admission #{editingStudentFee.student.admissionNo}
                </p>
              </div>

              {/* Annual Target Fee Input */}
              <div>
                <label className="text-slate-300 font-semibold block mb-1.5">
                  Annual Target Fee ({settings.currency}) *
                </label>
                <div className="relative">
                  <span className="absolute left-3 top-1/2 -translate-y-1/2 font-mono text-slate-400 font-bold text-sm">
                    {settings.currency}
                  </span>
                  <input
                    type="number"
                    required
                    min={0}
                    step={100}
                    value={tempTargetFee}
                    onChange={(e) => setTempTargetFee(Math.max(0, Number(e.target.value) || 0))}
                    className="w-full pl-8 pr-3 py-2.5 rounded-xl bg-slate-950 border border-slate-700 text-white font-mono text-sm font-bold focus:border-teal-500 focus:outline-none"
                  />
                </div>
                <p className="text-[10px] text-slate-500 mt-1">
                  Total expected academic session fee. Dues will automatically adjust based on payments made.
                </p>
              </div>

              {/* Quick Presets */}
              <div>
                <span className="text-[10px] text-slate-400 block mb-1.5 font-medium">Quick Presets:</span>
                <div className="flex flex-wrap gap-1.5">
                  {[12000, 18000, 24000, 30000, 36000, 48000, 60000].map((preset) => (
                    <button
                      key={preset}
                      type="button"
                      onClick={() => setTempTargetFee(preset)}
                      className={`px-2.5 py-1 rounded-lg text-[11px] font-mono transition cursor-pointer border ${
                        tempTargetFee === preset
                          ? 'bg-teal-600 text-white border-teal-500 font-bold shadow-sm'
                          : 'bg-slate-800 text-slate-300 border-slate-700 hover:text-white hover:border-slate-600'
                      }`}
                    >
                      {settings.currency}{preset.toLocaleString()}
                    </button>
                  ))}
                </div>
              </div>

              {/* Realtime Impact Preview */}
              {(() => {
                const paid = fees
                  .filter((f) => f.studentId === editingStudentFee.student.id)
                  .reduce((sum, f) => sum + f.amount, 0);
                const projectedDue = Math.max(0, tempTargetFee - paid);

                return (
                  <div className="p-3 rounded-xl bg-slate-950/80 border border-slate-800 grid grid-cols-2 gap-2 text-[11px]">
                    <div>
                      <span className="text-slate-500 block">Total Already Paid</span>
                      <strong className="text-emerald-400 font-mono font-bold">
                        {settings.currency}{paid.toLocaleString()}
                      </strong>
                    </div>
                    <div>
                      <span className="text-slate-500 block">Projected Balance Due</span>
                      <strong className={`font-mono font-bold ${projectedDue > 0 ? 'text-amber-400' : 'text-emerald-400'}`}>
                        {settings.currency}{projectedDue.toLocaleString()}
                      </strong>
                    </div>
                  </div>
                );
              })()}

              <div className="pt-3 border-t border-slate-800 flex items-center justify-end gap-2.5">
                <button
                  type="button"
                  onClick={() => setEditingStudentFee(null)}
                  className="px-4 py-2 rounded-xl bg-slate-800 hover:bg-slate-750 text-slate-300 font-medium cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="px-5 py-2 rounded-xl bg-teal-600 hover:bg-teal-500 text-white font-bold shadow-md shadow-teal-950/40 transition active:scale-95 cursor-pointer flex items-center gap-1.5"
                >
                  <Check className="w-4 h-4" />
                  <span>Save Target Fee</span>
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Modal 2: Batch Class Annual Target Fee Setter */}
      {isBatchFeeModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/80 backdrop-blur-sm animate-in fade-in">
          <div className="w-full max-w-md bg-slate-900 border border-slate-800 rounded-2xl shadow-2xl overflow-hidden flex flex-col">
            <div className="px-6 py-4 border-b border-slate-800 flex items-center justify-between bg-slate-850">
              <h3 className="font-bold text-white text-sm flex items-center gap-2">
                <Sliders className="w-4 h-4 text-indigo-400" />
                <span>Set Class-Wide Annual Target Fee</span>
              </h3>
              <button
                onClick={() => setIsBatchFeeModalOpen(false)}
                className="text-slate-400 hover:text-white p-1 rounded-lg hover:bg-slate-800"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <form
              onSubmit={(e) => {
                e.preventDefault();
                const count = students.filter((s) => s.classGrade === batchTargetClass).length;
                if (onBatchUpdateClassFees) {
                  onBatchUpdateClassFees(batchTargetClass, batchTargetAmount);
                }
                setFeeSuccessToast(
                  `Updated annual target fee for all ${count} students in ${batchTargetClass} to ${settings.currency}${batchTargetAmount.toLocaleString()}`
                );
                setIsBatchFeeModalOpen(false);
                setTimeout(() => setFeeSuccessToast(null), 4000);
              }}
              className="p-6 space-y-4 text-xs"
            >
              <p className="text-slate-300 leading-relaxed">
                Quickly set the standard annual tuition fee for every student in a specific class grade in one single click.
              </p>

              {/* Class Selector */}
              <div>
                <label className="text-slate-300 font-semibold block mb-1.5">
                  1. Select Target Class Grade *
                </label>
                <select
                  value={batchTargetClass}
                  onChange={(e) => setBatchTargetClass(e.target.value)}
                  className="w-full px-3 py-2.5 rounded-xl bg-slate-950 border border-slate-700 text-white font-medium focus:border-indigo-500 focus:outline-none cursor-pointer"
                >
                  {classesList.map((cls) => {
                    const count = students.filter((s) => s.classGrade === cls).length;
                    return (
                      <option key={cls} value={cls} className="bg-slate-900 text-white">
                        {cls} ({count} {count === 1 ? 'student' : 'students'})
                      </option>
                    );
                  })}
                </select>
              </div>

              {/* Target Fee Input */}
              <div>
                <label className="text-slate-300 font-semibold block mb-1.5">
                  2. Standard Annual Target Fee ({settings.currency}) *
                </label>
                <div className="relative">
                  <span className="absolute left-3 top-1/2 -translate-y-1/2 font-mono text-slate-400 font-bold text-sm">
                    {settings.currency}
                  </span>
                  <input
                    type="number"
                    required
                    min={0}
                    step={100}
                    value={batchTargetAmount}
                    onChange={(e) => setBatchTargetAmount(Math.max(0, Number(e.target.value) || 0))}
                    className="w-full pl-8 pr-3 py-2.5 rounded-xl bg-slate-950 border border-slate-700 text-white font-mono text-sm font-bold focus:border-indigo-500 focus:outline-none"
                  />
                </div>
              </div>

              {/* Quick Presets */}
              <div>
                <span className="text-[10px] text-slate-400 block mb-1.5 font-medium">Standard Class Presets:</span>
                <div className="flex flex-wrap gap-1.5">
                  {[15000, 20000, 24000, 28000, 32000, 45000].map((preset) => (
                    <button
                      key={preset}
                      type="button"
                      onClick={() => setBatchTargetAmount(preset)}
                      className={`px-2.5 py-1 rounded-lg text-[11px] font-mono transition cursor-pointer border ${
                        batchTargetAmount === preset
                          ? 'bg-indigo-600 text-white border-indigo-500 font-bold shadow-sm'
                          : 'bg-slate-800 text-slate-300 border-slate-700 hover:text-white hover:border-slate-600'
                      }`}
                    >
                      {settings.currency}{preset.toLocaleString()}
                    </button>
                  ))}
                </div>
              </div>

              {/* Class Summary Box */}
              {(() => {
                const classStudents = students.filter((s) => s.classGrade === batchTargetClass);
                return (
                  <div className="p-3 rounded-xl bg-indigo-950/30 border border-indigo-800/50 text-[11px] text-indigo-200">
                    Will update <strong>{classStudents.length} students</strong> enrolled in <strong>{batchTargetClass}</strong> to <strong>{settings.currency}{batchTargetAmount.toLocaleString()}</strong> each (Total class expected: {settings.currency}{(classStudents.length * batchTargetAmount).toLocaleString()}).
                  </div>
                );
              })()}

              <div className="pt-3 border-t border-slate-800 flex items-center justify-end gap-2.5">
                <button
                  type="button"
                  onClick={() => setIsBatchFeeModalOpen(false)}
                  className="px-4 py-2 rounded-xl bg-slate-800 hover:bg-slate-750 text-slate-300 font-medium cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="px-5 py-2 rounded-xl bg-indigo-600 hover:bg-indigo-500 text-white font-bold shadow-md shadow-indigo-950/40 transition active:scale-95 cursor-pointer flex items-center gap-1.5"
                >
                  <Check className="w-4 h-4" />
                  <span>Apply to Entire Class</span>
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};
