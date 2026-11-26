import React, { useState, useMemo } from 'react';
import { AttendanceRecord, AttendanceStatus, SchoolDatabase } from '../types';
import {
  BarChart3,
  Calendar,
  CalendarCheck2,
  Check,
  CheckCircle2,
  Clock,
  Download,
  FileSpreadsheet,
  Printer,
  Search,
  UserCheck,
  UserX,
  X,
} from 'lucide-react';
import { exportToCSV } from '../services/storage';
import { WhatsAppIcon } from './WhatsAppIcon';
import {
  cleanPhoneNumber,
  createWhatsAppUrl,
  generateAbsenteeMessage,
  generateClassAbsenteeDigest,
  generateDailyAttendanceMessage,
  generateTotalAttendanceSummaryMessage,
  generateClassTotalAttendanceDigest,
  openWhatsAppChat,
} from '../services/whatsapp';
import { BulkWhatsAppDispatcherModal, BulkRecipient } from './BulkWhatsAppDispatcherModal';

interface AttendanceViewProps {
  db: SchoolDatabase;
  onUpdateAttendance: (records: AttendanceRecord[]) => void;
}

export const AttendanceView: React.FC<AttendanceViewProps> = ({
  db,
  onUpdateAttendance,
}) => {
  const { students, attendance, settings } = db;
  const todayStr = new Date().toISOString().split('T')[0];

  const [selectedDate, setSelectedDate] = useState(todayStr);
  const [selectedClass, setSelectedClass] = useState('Grade 10');
  const [selectedSection, setSelectedSection] = useState('A');
  const [activeSubTab, setActiveSubTab] = useState<'daily' | 'monthly'>('daily');
  const [summarySearch, setSummarySearch] = useState('');

  // Available classes
  const classesList = useMemo(() => {
    if (db.classes && db.classes.length > 0) {
      return db.classes.map((c) => c.name);
    }
    const list = Array.from(new Set(students.map((s) => s.classGrade))).sort();
    return list.length ? list : ['Grade 10', 'Grade 9', 'Grade 8', 'Grade 5'];
  }, [db.classes, students]);

  // Available sections for chosen class
  const availableSections = useMemo(() => {
    if (db.classes && db.classes.length > 0) {
      const cls = db.classes.find((c) => c.name === selectedClass);
      if (cls && cls.sections.length > 0) return cls.sections;
    }
    return ['A', 'B', 'C', 'D'];
  }, [db.classes, selectedClass]);

  // Students in selected class and section
  const classStudents = useMemo(() => {
    return students
      .filter((s) => s.classGrade === selectedClass && s.section === selectedSection)
      .sort((a, b) => Number(a.rollNo) - Number(b.rollNo));
  }, [students, selectedClass, selectedSection]);

  // Existing attendance records for this date, class, section
  const dateRecords = useMemo(() => {
    return attendance.filter(
      (a) =>
        a.date === selectedDate &&
        a.classGrade === selectedClass &&
        a.section === selectedSection
    );
  }, [attendance, selectedDate, selectedClass, selectedSection]);

  // Map studentId -> AttendanceRecord
  const recordMap = useMemo(() => {
    const map = new Map<string, AttendanceRecord>();
    dateRecords.forEach((r) => map.set(r.studentId, r));
    return map;
  }, [dateRecords]);

  // Stats for current class view
  const stats = useMemo(() => {
    let present = 0;
    let absent = 0;
    let late = 0;
    let excused = 0;
    let unmarked = 0;

    const hasStartedRollCall = dateRecords.length > 0;

    classStudents.forEach((s) => {
      const rec = recordMap.get(s.id);
      if (!rec) {
        if (hasStartedRollCall) {
          absent++;
        } else {
          unmarked++;
        }
      } else if (rec.status === 'Present') present++;
      else if (rec.status === 'Absent') absent++;
      else if (rec.status === 'Late') late++;
      else if (rec.status === 'Excused') excused++;
    });

    const total = classStudents.length;
    const effectivePresent = present + late;
    const pct = total > 0 ? Math.round((effectivePresent / total) * 100) : 0;

    return { total, present, absent, late, excused, unmarked, pct };
  }, [classStudents, recordMap, dateRecords.length]);

  // Bulk Absentee WhatsApp Modal State & Data
  const [isBulkModalOpen, setIsBulkModalOpen] = useState(false);

  const classAbsentees = useMemo(() => {
    const hasStartedRollCall = dateRecords.length > 0;
    return classStudents.filter((std) => {
      const rec = recordMap.get(std.id);
      return rec?.status === 'Absent' || (hasStartedRollCall && !rec);
    });
  }, [classStudents, recordMap, dateRecords.length]);

  const bulkRecipients: BulkRecipient[] = useMemo(() => {
    // If there are absent students, default to absent students; otherwise all class students
    const targetStudents = classAbsentees.length > 0 ? classAbsentees : classStudents;

    return targetStudents.map((std) => {
      const rec = recordMap.get(std.id);
      const status = rec?.status || 'Absent';
      const isAbsent = status === 'Absent';
      const msg = isAbsent
        ? generateAbsenteeMessage({
            student: std,
            date: selectedDate,
            settings,
          })
        : generateDailyAttendanceMessage({
            student: std,
            date: selectedDate,
            status,
            notes: rec?.notes,
            settings,
          });
      const validPhone = cleanPhoneNumber(std.guardianPhone, settings.whatsappCountryCode || '91');
      const url = createWhatsAppUrl(std.guardianPhone, msg, settings.whatsappCountryCode || '91', settings.whatsappRoute || 'web');
      return {
        id: std.id,
        student: std,
        guardianName: std.guardianName || 'Parent',
        guardianPhone: std.guardianPhone,
        titleBadge: `${status} on ${selectedDate}${rec?.notes ? ` (${rec.notes})` : ''}`,
        statusDetail: `${std.classGrade} (${std.section}) • Roll #${std.rollNo}`,
        message: msg,
        url,
        validPhone,
      };
    });
  }, [classAbsentees, classStudents, recordMap, selectedDate, settings]);

  const classDigest = useMemo(() => {
    return generateClassAbsenteeDigest({
      className: `${selectedClass} - Section ${selectedSection}`,
      date: selectedDate,
      absentees: classAbsentees.map((std) => ({
        student: std,
        reason: recordMap.get(std.id)?.notes,
      })),
      totalStudents: classStudents.length,
      settings,
    });
  }, [classAbsentees, classStudents.length, recordMap, selectedClass, selectedSection, selectedDate, settings]);

  // Handler for setting a student's status
  const handleSetStatus = (studentId: string, status: AttendanceStatus, notes?: string) => {
    const existing = recordMap.get(studentId);
    let updatedList = [...attendance];

    if (existing) {
      updatedList = updatedList.map((r) =>
        r.id === existing.id ? { ...r, status, notes: notes !== undefined ? notes : r.notes } : r
      );
    } else {
      const newRec: AttendanceRecord = {
        id: `att-${Date.now()}-${Math.random().toString(36).substring(2, 6)}`,
        date: selectedDate,
        studentId,
        classGrade: selectedClass,
        section: selectedSection,
        status,
        notes,
      };
      updatedList.push(newRec);
    }

    onUpdateAttendance(updatedList);
  };

  // Batch mark all
  const handleBatchMark = (status: AttendanceStatus) => {
    let updatedList = [...attendance];

    classStudents.forEach((student) => {
      const existingIdx = updatedList.findIndex(
        (r) =>
          r.date === selectedDate &&
          r.studentId === student.id &&
          r.classGrade === selectedClass &&
          r.section === selectedSection
      );

      if (existingIdx >= 0) {
        updatedList[existingIdx] = { ...updatedList[existingIdx], status };
      } else {
        updatedList.push({
          id: `att-${Date.now()}-${Math.random().toString(36).substring(2, 7)}`,
          date: selectedDate,
          studentId: student.id,
          classGrade: selectedClass,
          section: selectedSection,
          status,
        });
      }
    });

    onUpdateAttendance(updatedList);
  };

  // Total summary metrics computed across classStudents
  const totalSummaryMetrics = useMemo(() => {
    let totalSessionsHeld = 0;
    let totalPresent = 0;
    let totalAbsent = 0;
    let totalLate = 0;
    let totalExcused = 0;
    let totalEffective = 0;
    let qualifiedCount = 0;

    const studentRows = classStudents.map((std) => {
      const studentRecords = attendance.filter((a) => a.studentId === std.id);
      const pCount = studentRecords.filter((a) => a.status === 'Present').length;
      const aCount = studentRecords.filter((a) => a.status === 'Absent').length;
      const lCount = studentRecords.filter((a) => a.status === 'Late').length;
      const eCount = studentRecords.filter((a) => a.status === 'Excused').length;
      const totalRecorded = studentRecords.length;
      const effectivePresent = pCount + lCount;
      const pct = totalRecorded > 0 ? Math.round((effectivePresent / totalRecorded) * 100) : 0;
      const isQualified = pct >= 75;

      if (isQualified) qualifiedCount++;
      totalSessionsHeld += totalRecorded;
      totalPresent += pCount;
      totalAbsent += aCount;
      totalLate += lCount;
      totalExcused += eCount;
      totalEffective += effectivePresent;

      return {
        student: std,
        totalRecorded,
        pCount,
        aCount,
        lCount,
        eCount,
        effectivePresent,
        pct,
        isQualified,
      };
    });

    const studentCount = classStudents.length;
    const avgSessions = studentCount > 0 ? Math.round(totalSessionsHeld / studentCount) : 0;
    const classAvgPct = totalSessionsHeld > 0 ? Math.round((totalEffective / totalSessionsHeld) * 100) : 0;
    const shortAttendanceCount = studentCount - qualifiedCount;

    return {
      studentRows,
      studentCount,
      avgSessions,
      classAvgPct,
      qualifiedCount,
      shortAttendanceCount,
      totalPresent,
      totalAbsent,
      totalLate,
      totalExcused,
    };
  }, [classStudents, attendance]);

  const filteredSummaryRows = useMemo(() => {
    if (!summarySearch.trim()) return totalSummaryMetrics.studentRows;
    const q = summarySearch.toLowerCase().trim();
    return totalSummaryMetrics.studentRows.filter(
      (r) =>
        r.student.name.toLowerCase().includes(q) ||
        r.student.rollNo.toLowerCase().includes(q) ||
        r.student.admissionNo.toLowerCase().includes(q)
    );
  }, [totalSummaryMetrics.studentRows, summarySearch]);

  // Bulk Total Summary WhatsApp Modal State & Data
  const [isTotalSummaryBulkModalOpen, setIsTotalSummaryBulkModalOpen] = useState(false);

  const totalSummaryRecipients: BulkRecipient[] = useMemo(() => {
    return totalSummaryMetrics.studentRows.map((r) => {
      const std = r.student;
      const msg = generateTotalAttendanceSummaryMessage({
        student: std,
        totalSessions: r.totalRecorded,
        presentCount: r.pCount,
        absentCount: r.aCount,
        lateCount: r.lCount,
        excusedCount: r.eCount,
        percentage: r.pct,
        isQualified: r.isQualified,
        settings,
      });
      const validPhone = cleanPhoneNumber(std.guardianPhone, settings.whatsappCountryCode || '91');
      const url = createWhatsAppUrl(
        std.guardianPhone,
        msg,
        settings.whatsappCountryCode || '91',
        settings.whatsappRoute || 'web'
      );
      const eligibilityLabel = r.isQualified ? 'Qualified (>=75%)' : 'Short Attendance (<75%)';
      return {
        id: std.id,
        student: std,
        guardianName: std.guardianName || 'Parent',
        guardianPhone: std.guardianPhone,
        titleBadge: `${r.pct}% (${r.pCount}/${r.totalRecorded} Days) • ${eligibilityLabel}`,
        statusDetail: `${std.classGrade} (${std.section}) • Roll #${std.rollNo} • ${r.pCount} Present, ${r.aCount} Absent`,
        message: msg,
        url,
        validPhone,
      };
    });
  }, [totalSummaryMetrics.studentRows, settings]);

  const totalSummaryClassDigest = useMemo(() => {
    const shortStudents = totalSummaryMetrics.studentRows
      .filter((r) => !r.isQualified)
      .map((r) => ({
        name: r.student.name,
        rollNo: r.student.rollNo,
        pct: r.pct,
      }));

    return generateClassTotalAttendanceDigest({
      className: `${selectedClass} - Section ${selectedSection}`,
      totalStudents: totalSummaryMetrics.studentCount,
      avgSessions: totalSummaryMetrics.avgSessions,
      classAvgPct: totalSummaryMetrics.classAvgPct,
      qualifiedCount: totalSummaryMetrics.qualifiedCount,
      shortAttendanceCount: totalSummaryMetrics.shortAttendanceCount,
      shortAttendanceStudents: shortStudents,
      settings,
    });
  }, [totalSummaryMetrics, selectedClass, selectedSection, settings]);

  // Export Daily CSV
  const handleExportDailyCSV = () => {
    const headers = [
      'Date',
      'Class',
      'Section',
      'Roll No',
      'Admission No',
      'Student Name',
      'Status',
      'Remarks / Reason',
      'Guardian Name',
      'Guardian Phone',
    ];
    const rows = classStudents.map((s) => {
      const rec = recordMap.get(s.id);
      return [
        selectedDate,
        selectedClass,
        selectedSection,
        s.rollNo,
        s.admissionNo,
        s.name,
        rec?.status || 'Unmarked',
        rec?.notes || '',
        s.guardianName || '',
        s.guardianPhone || '',
      ];
    });

    exportToCSV(
      `Daily_Attendance_${selectedClass}_${selectedSection}_${selectedDate}.csv`,
      [headers, ...rows]
    );
  };

  // Export Total Summary CSV
  const handleExportTotalSummaryCSV = () => {
    const headers = [
      'Roll No',
      'Student Name',
      'Admission No',
      'Class',
      'Section',
      'Total Sessions Held',
      'Days Present',
      'Days Absent',
      'Days Late',
      'Days Excused',
      'Effective Present (Present + Late)',
      'Attendance %',
      'Eligibility Status',
      'Guardian Name',
      'Guardian Phone',
      'Academic Session',
      'Report Type',
      'Generated Date',
    ];

    const rows = totalSummaryMetrics.studentRows.map((r) => [
      r.student.rollNo,
      r.student.name,
      r.student.admissionNo,
      r.student.classGrade,
      r.student.section,
      r.totalRecorded,
      r.pCount,
      r.aCount,
      r.lCount,
      r.eCount,
      r.effectivePresent,
      `${r.pct}%`,
      r.isQualified ? 'Qualified (>=75%)' : 'Short Attendance (<75%)',
      r.student.guardianName || '',
      r.student.guardianPhone || '',
      settings.academicYear || '',
      'Total Summary',
      todayStr,
    ]);

    const summaryRow = [
      'TOTAL / CLASS AVERAGE',
      `${totalSummaryMetrics.studentCount} Students Enrolled`,
      '',
      selectedClass,
      selectedSection,
      totalSummaryMetrics.avgSessions,
      totalSummaryMetrics.totalPresent,
      totalSummaryMetrics.totalAbsent,
      totalSummaryMetrics.totalLate,
      totalSummaryMetrics.totalExcused,
      totalSummaryMetrics.totalPresent + totalSummaryMetrics.totalLate,
      `${totalSummaryMetrics.classAvgPct}%`,
      `${totalSummaryMetrics.qualifiedCount} of ${totalSummaryMetrics.studentCount} Qualified`,
      '',
      '',
      settings.academicYear || '',
      'Total Summary',
      todayStr,
    ];

    exportToCSV(
      `Total_Attendance_Summary_${selectedClass}_${selectedSection}_${todayStr}.csv`,
      [headers, ...rows, summaryRow]
    );
  };

  // Export CSV (dispatches to daily or total summary based on active subtab)
  const handleExportCSV = () => {
    if (activeSubTab === 'monthly') {
      handleExportTotalSummaryCSV();
    } else {
      handleExportDailyCSV();
    }
  };

  const handlePrint = () => {
    window.print();
  };

  return (
    <div className="space-y-5">
      {/* Top Header */}
      <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
        <div>
          <h2 className="text-lg font-bold text-white tracking-tight flex items-center gap-2">
            <CalendarCheck2 className="w-5 h-5 text-emerald-400" />
            Attendance Register
          </h2>
          <p className="text-xs text-slate-400">
            Offline date-wise roll call and total summary
          </p>
        </div>

        <div className="flex items-center gap-2 flex-wrap">
          <div className="flex bg-slate-800 p-0.5 rounded-lg border border-slate-700">
            <button
              onClick={() => setActiveSubTab('daily')}
              className={`px-3 py-1 text-xs font-semibold rounded-md transition ${
                activeSubTab === 'daily'
                  ? 'bg-blue-600 text-white shadow-sm'
                  : 'text-slate-400 hover:text-slate-200'
              }`}
            >
              Daily Roll Call
            </button>
            <button
              onClick={() => setActiveSubTab('monthly')}
              className={`px-3 py-1 text-xs font-semibold rounded-md transition ${
                activeSubTab === 'monthly'
                  ? 'bg-blue-600 text-white shadow-sm'
                  : 'text-slate-400 hover:text-slate-200'
              }`}
            >
              Total Summary
            </button>
          </div>

          <button
            onClick={handleExportCSV}
            className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-slate-800 hover:bg-slate-750 text-slate-300 text-xs font-medium border border-slate-700 transition"
            title={
              activeSubTab === 'monthly'
                ? 'Export complete cumulative Total Summary attendance data to CSV'
                : 'Export daily attendance roll-call records for selected date to CSV'
            }
          >
            <FileSpreadsheet className="w-3.5 h-3.5 text-emerald-400" />
            <span className="hidden sm:inline">
              {activeSubTab === 'monthly' ? 'Export Total Summary CSV' : 'Export Daily CSV'}
            </span>
            <span className="sm:hidden">Export CSV</span>
          </button>

          {activeSubTab === 'daily' ? (
            <button
              onClick={() => setIsBulkModalOpen(true)}
              className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-semibold shadow-sm shadow-emerald-900/30 transition active:scale-95 cursor-pointer"
              title={
                classAbsentees.length > 0
                  ? `Send WhatsApp absentee alerts in bulk to ${classAbsentees.length} absent students or class group`
                  : `Send WhatsApp attendance update to ${classStudents.length} students or class group`
              }
            >
              <WhatsAppIcon className="w-3.5 h-3.5" />
              <span>
                {classAbsentees.length > 0
                  ? `Bulk WhatsApp (${classAbsentees.length} Absent)`
                  : `Bulk WhatsApp (${classStudents.length})`}
              </span>
            </button>
          ) : (
            <button
              onClick={() => setIsTotalSummaryBulkModalOpen(true)}
              className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-semibold shadow-sm shadow-emerald-900/30 transition active:scale-95 cursor-pointer"
              title={`Send Total Attendance Summary WhatsApp reports to ${classStudents.length} students or class group`}
            >
              <WhatsAppIcon className="w-3.5 h-3.5" />
              <span>Bulk WhatsApp Total Summary</span>
            </button>
          )}

          <button
            onClick={handlePrint}
            className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-blue-600 hover:bg-blue-500 text-white text-xs font-semibold shadow transition"
          >
            <Printer className="w-3.5 h-3.5" />
            <span>Print Sheet</span>
          </button>
        </div>
      </div>

      {/* Control Bar: Date + Class + Section + Quick Batch */}
      <div className="p-4 rounded-xl bg-slate-850 border border-slate-800 flex flex-wrap items-center justify-between gap-4">
        <div className="flex flex-wrap items-center gap-3">
          {/* Date Picker (Only in Daily View) */}
          {activeSubTab === 'daily' && (
            <div className="flex items-center gap-2">
              <span className="text-xs font-medium text-slate-400">Date:</span>
              <input
                type="date"
                value={selectedDate}
                onChange={(e) => setSelectedDate(e.target.value)}
                className="px-3 py-1.5 rounded-lg bg-slate-900 border border-slate-700 text-white text-xs focus:border-blue-500 focus:outline-none"
              />
            </div>
          )}

          {/* Class Select */}
          <div className="flex items-center gap-2">
            <span className="text-xs font-medium text-slate-400">Class:</span>
            <select
              value={selectedClass}
              onChange={(e) => setSelectedClass(e.target.value)}
              className="px-3 py-1.5 rounded-lg bg-slate-900 border border-slate-700 text-white text-xs focus:border-blue-500 focus:outline-none"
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
              {availableSections.map((sec) => (
                <option key={sec} value={sec}>
                  Section {sec}
                </option>
              ))}
            </select>
          </div>

          {/* Search filter for Total Summary */}
          {activeSubTab === 'monthly' && (
            <div className="relative">
              <Search className="w-3.5 h-3.5 text-slate-500 absolute left-2.5 top-1/2 -translate-y-1/2" />
              <input
                type="text"
                placeholder="Filter student / roll no..."
                value={summarySearch}
                onChange={(e) => setSummarySearch(e.target.value)}
                className="pl-8 pr-3 py-1.5 rounded-lg bg-slate-900 border border-slate-700 text-white text-xs focus:border-blue-500 focus:outline-none w-48 sm:w-60"
              />
            </div>
          )}
        </div>

        {/* Quick Batch Buttons & Bulk WhatsApp (Daily Roll Call) */}
        {activeSubTab === 'daily' && (
          <div className="flex flex-wrap items-center gap-2">
            <span className="text-[11px] text-slate-400 font-semibold uppercase tracking-wider mr-1">
              Batch:
            </span>
            <button
              onClick={() => handleBatchMark('Present')}
              className="flex items-center gap-1 px-2.5 py-1 rounded-lg bg-emerald-600/20 hover:bg-emerald-600/30 text-emerald-400 text-xs font-semibold border border-emerald-500/30 transition cursor-pointer"
            >
              <UserCheck className="w-3.5 h-3.5" />
              <span>All Present</span>
            </button>
            <button
              onClick={() => handleBatchMark('Absent')}
              className="flex items-center gap-1 px-2.5 py-1 rounded-lg bg-rose-600/20 hover:bg-rose-600/30 text-rose-400 text-xs font-semibold border border-rose-500/30 transition cursor-pointer"
            >
              <UserX className="w-3.5 h-3.5" />
              <span>All Absent</span>
            </button>
            <button
              onClick={() => setIsBulkModalOpen(true)}
              className="flex items-center gap-1.5 px-3 py-1 rounded-lg bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-semibold shadow-sm transition active:scale-95 cursor-pointer ml-1"
              title="Open Bulk WhatsApp Attendance Alerts"
            >
              <WhatsAppIcon className="w-3.5 h-3.5" />
              <span>Bulk WhatsApp {classAbsentees.length > 0 ? `(${classAbsentees.length})` : ''}</span>
            </button>
          </div>
        )}


      </div>

      {/* Statistics Chips: Daily vs Total Summary */}
      {activeSubTab === 'daily' ? (
        <div className="grid grid-cols-2 sm:grid-cols-5 gap-3">
          <div className="p-3 rounded-xl bg-slate-850 border border-slate-800 flex items-center justify-between">
            <span className="text-xs text-slate-400">Students in Class</span>
            <span className="text-base font-bold text-white">{stats.total}</span>
          </div>
          <div className="p-3 rounded-xl bg-slate-850 border border-emerald-500/30 flex items-center justify-between">
            <span className="text-xs text-emerald-400 font-medium">Present Today</span>
            <span className="text-base font-bold text-emerald-400">{stats.present}</span>
          </div>
          <div
            className={`p-3 rounded-xl bg-slate-850 border ${
              stats.absent > 0 ? 'border-rose-500/50 bg-rose-950/20' : 'border-rose-500/30'
            } flex items-center justify-between`}
          >
            <div>
              <span className="text-xs text-rose-400 font-medium block">Absent Today</span>
              {stats.absent > 0 && (
                <button
                  type="button"
                  onClick={() => setIsBulkModalOpen(true)}
                  className="text-[10px] text-emerald-400 hover:text-emerald-300 font-medium underline flex items-center gap-1 mt-0.5 cursor-pointer"
                >
                  <WhatsAppIcon className="w-2.5 h-2.5" />
                  <span>Bulk WhatsApp</span>
                </button>
              )}
            </div>
            <span className="text-base font-bold text-rose-400">{stats.absent}</span>
          </div>
          <div className="p-3 rounded-xl bg-slate-850 border border-amber-500/30 flex items-center justify-between">
            <span className="text-xs text-amber-400 font-medium">Late / Excused</span>
            <span className="text-base font-bold text-amber-400">{stats.late + stats.excused}</span>
          </div>
          <div className="p-3 rounded-xl bg-slate-850 border border-blue-500/30 flex items-center justify-between col-span-2 sm:col-span-1">
            <span className="text-xs text-blue-400 font-medium">Daily Attendance %</span>
            <span className="text-base font-bold text-blue-400">{stats.pct}%</span>
          </div>
        </div>
      ) : (
        <div className="grid grid-cols-2 sm:grid-cols-5 gap-3">
          <div className="p-3 rounded-xl bg-slate-850 border border-slate-800 flex items-center justify-between">
            <span className="text-xs text-slate-400">Total Enrolled</span>
            <span className="text-base font-bold text-white">{totalSummaryMetrics.studentCount}</span>
          </div>
          <div className="p-3 rounded-xl bg-slate-850 border border-slate-800 flex items-center justify-between">
            <span className="text-xs text-slate-400 font-medium">Avg Sessions Recorded</span>
            <span className="text-base font-bold text-indigo-400">{totalSummaryMetrics.avgSessions} Days</span>
          </div>
          <div className="p-3 rounded-xl bg-slate-850 border border-blue-500/30 flex items-center justify-between">
            <span className="text-xs text-blue-400 font-medium">Class Attendance %</span>
            <span className="text-base font-bold text-blue-400">{totalSummaryMetrics.classAvgPct}%</span>
          </div>
          <div className="p-3 rounded-xl bg-slate-850 border border-emerald-500/30 flex items-center justify-between">
            <span className="text-xs text-emerald-400 font-medium">Qualified (&gt;=75%)</span>
            <span className="text-base font-bold text-emerald-400">{totalSummaryMetrics.qualifiedCount}</span>
          </div>
          <div
            className={`p-3 rounded-xl bg-slate-850 border ${
              totalSummaryMetrics.shortAttendanceCount > 0
                ? 'border-rose-500/50 bg-rose-950/20'
                : 'border-slate-800'
            } flex items-center justify-between col-span-2 sm:col-span-1`}
          >
            <span className="text-xs text-rose-400 font-medium">Short Attendance (&lt;75%)</span>
            <span className="text-base font-bold text-rose-400">
              {totalSummaryMetrics.shortAttendanceCount}
            </span>
          </div>
        </div>
      )}

      {/* Absentee Quick Action Alert Banner */}
      {stats.absent > 0 && activeSubTab === 'daily' && (
        <div className="p-3 rounded-xl bg-rose-950/30 border border-rose-800/60 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3 text-xs animate-in fade-in">
          <div className="flex items-center gap-2">
            <span className="w-2 h-2 rounded-full bg-rose-500 animate-pulse shrink-0" />
            <span className="text-rose-200">
              <strong className="text-white font-semibold">{stats.absent} {stats.absent === 1 ? 'student is' : 'students are'} marked Absent</strong> on {selectedDate} in {selectedClass} ({selectedSection}).
            </span>
          </div>
          <button
            onClick={() => setIsBulkModalOpen(true)}
            className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-semibold shadow-md shadow-emerald-900/30 transition active:scale-95 cursor-pointer shrink-0"
          >
            <WhatsAppIcon className="w-3.5 h-3.5" />
            <span>Send Bulk WhatsApp to {stats.absent} Absentees</span>
          </button>
        </div>
      )}

      {/* View Content: Daily vs Monthly */}
      {activeSubTab === 'daily' ? (
        <div className="bg-slate-850 border border-slate-800 rounded-2xl overflow-hidden shadow-sm">
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs text-slate-300">
              <thead className="bg-slate-900/90 text-slate-400 border-b border-slate-800 uppercase tracking-wider font-semibold text-[11px]">
                <tr>
                  <th className="py-3 px-4 w-16">Roll</th>
                  <th className="py-3 px-4">Student Name</th>
                  <th className="py-3 px-4">Admission No</th>
                  <th className="py-3 px-4 text-center">Status</th>
                  <th className="py-3 px-4">Remarks / Absent Reason</th>
                  <th className="py-2.5 px-4 text-center">
                    <div className="flex items-center justify-center gap-2">
                      <span>WhatsApp Alert</span>
                      <button
                        type="button"
                        onClick={() => setIsBulkModalOpen(true)}
                        className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-emerald-600 hover:bg-emerald-500 text-white text-[11px] font-bold shadow-sm shadow-emerald-950/40 transition active:scale-95 cursor-pointer"
                        title="Send WhatsApp alert in bulk to all absentees or full class"
                      >
                        <WhatsAppIcon className="w-3 h-3" />
                        <span>Bulk WhatsApp</span>
                      </button>
                    </div>
                  </th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-800/60">
                {classStudents.length === 0 ? (
                  <tr>
                    <td colSpan={6} className="py-8 text-center text-slate-500 text-xs">
                      No students found in {selectedClass} Section {selectedSection}.
                    </td>
                  </tr>
                ) : (
                  classStudents.map((std) => {
                    const record = recordMap.get(std.id);
                    const currentStatus = record?.status || 'Absent';

                    return (
                      <tr key={std.id} className="hover:bg-slate-800/40 transition">
                        <td className="py-3 px-4 font-mono font-bold text-slate-200">
                          {std.rollNo}
                        </td>
                        <td className="py-3 px-4 font-semibold text-white">
                          <div className="flex items-center gap-2">
                            <div className="w-6 h-6 rounded-full bg-slate-800 text-slate-300 flex items-center justify-center font-bold text-[10px]">
                              {std.name.charAt(0)}
                            </div>
                            <span>{std.name}</span>
                          </div>
                        </td>
                        <td className="py-3 px-4 font-mono text-slate-400">{std.admissionNo}</td>
                        <td className="py-3 px-4">
                          <div className="flex items-center justify-center gap-1.5">
                            {/* Present */}
                            <button
                              onClick={() => handleSetStatus(std.id, 'Present')}
                              className={`px-2.5 py-1 rounded-lg text-xs font-semibold transition ${
                                currentStatus === 'Present'
                                  ? 'bg-emerald-600 text-white shadow-sm'
                                  : 'bg-slate-900 text-slate-400 hover:text-emerald-400 hover:bg-slate-800'
                              }`}
                            >
                              Present
                            </button>

                            {/* Absent */}
                            <button
                              onClick={() => handleSetStatus(std.id, 'Absent')}
                              className={`px-2.5 py-1 rounded-lg text-xs font-semibold transition ${
                                currentStatus === 'Absent'
                                  ? 'bg-rose-600 text-white shadow-sm'
                                  : 'bg-slate-900 text-slate-400 hover:text-rose-400 hover:bg-slate-800'
                              }`}
                            >
                              Absent
                            </button>

                            {/* Late */}
                            <button
                              onClick={() => handleSetStatus(std.id, 'Late')}
                              className={`px-2.5 py-1 rounded-lg text-xs font-semibold transition ${
                                currentStatus === 'Late'
                                  ? 'bg-amber-600 text-white shadow-sm'
                                  : 'bg-slate-900 text-slate-400 hover:text-amber-400 hover:bg-slate-800'
                              }`}
                            >
                              Late
                            </button>

                            {/* Excused */}
                            <button
                              onClick={() => handleSetStatus(std.id, 'Excused')}
                              className={`px-2.5 py-1 rounded-lg text-xs font-semibold transition ${
                                currentStatus === 'Excused'
                                  ? 'bg-purple-600 text-white shadow-sm'
                                  : 'bg-slate-900 text-slate-400 hover:text-purple-400 hover:bg-slate-800'
                              }`}
                            >
                              Excused
                            </button>
                          </div>
                        </td>
                        <td className="py-3 px-4">
                          <input
                            type="text"
                            placeholder="Optional note (e.g. sick leave, late bus)..."
                            value={record?.notes || ''}
                            onChange={(e) =>
                              handleSetStatus(std.id, currentStatus, e.target.value)
                            }
                            className="w-full px-2.5 py-1 rounded bg-slate-900 border border-slate-800 text-xs text-slate-200 placeholder-slate-600 focus:outline-none focus:border-blue-500"
                          />
                        </td>
                        <td className="py-3 px-4 text-center">
                          {currentStatus === 'Absent' ? (
                            <button
                              onClick={() => {
                                const msg = generateAbsenteeMessage({
                                  student: std,
                                  date: selectedDate,
                                  settings,
                                });
                                openWhatsAppChat(
                                  std.guardianPhone,
                                  msg,
                                  settings.whatsappCountryCode || '91'
                                );
                              }}
                              className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-semibold shadow-sm transition active:scale-95"
                              title={`Notify ${std.guardianName || 'Guardian'} (${std.guardianPhone}) via WhatsApp`}
                            >
                              <WhatsAppIcon className="w-3.5 h-3.5" />
                              <span>Notify Parent</span>
                            </button>
                          ) : (
                            <span className="text-slate-600 text-[11px]">—</span>
                          )}
                        </td>
                      </tr>
                    );
                  })
                )}
              </tbody>
            </table>
          </div>
        </div>
      ) : (
        /* Total Summary Tab */
        <div className="bg-slate-850 border border-slate-800 rounded-2xl p-5 shadow-sm space-y-4">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between pb-3 border-b border-slate-800 gap-3">
            <div>
              <h3 className="font-bold text-white text-sm flex items-center gap-2">
                <BarChart3 className="w-4 h-4 text-blue-400" />
                <span>Total Attendance Summary for {selectedClass} ({selectedSection})</span>
              </h3>
              <p className="text-xs text-slate-400">
                Calculated across all stored daily roll calls in local database • Session: {settings.academicYear}
              </p>
            </div>
            <div className="flex items-center gap-2 text-xs text-slate-400">
              <span className="px-2.5 py-1 rounded-lg bg-slate-800 text-slate-300 border border-slate-700 font-medium">
                {filteredSummaryRows.length} Students
              </span>
            </div>
          </div>

          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs text-slate-300">
              <thead className="bg-slate-900/90 text-slate-400 border-b border-slate-800 uppercase tracking-wider font-semibold text-[11px]">
                <tr>
                  <th className="py-3 px-3 w-14">Roll</th>
                  <th className="py-3 px-4">Student Name</th>
                  <th className="py-3 px-3">Admission No</th>
                  <th className="py-3 px-3 text-center">Sessions Held</th>
                  <th className="py-3 px-3 text-center">Present</th>
                  <th className="py-3 px-3 text-center">Absent</th>
                  <th className="py-3 px-3 text-center">Late</th>
                  <th className="py-3 px-3 text-center">Excused</th>
                  <th className="py-3 px-3 text-center font-bold">Attendance %</th>
                  <th className="py-3 px-4 text-center">Eligibility Status</th>
                  <th className="py-3 px-3 text-center">WhatsApp</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-800/60">
                {filteredSummaryRows.length === 0 ? (
                  <tr>
                    <td colSpan={11} className="py-8 text-center text-slate-500 text-xs">
                      {summarySearch
                        ? `No students matching "${summarySearch}" in ${selectedClass} (${selectedSection}).`
                        : `No students enrolled in ${selectedClass} (${selectedSection}).`}
                    </td>
                  </tr>
                ) : (
                  filteredSummaryRows.map((r) => (
                    <tr key={r.student.id} className="hover:bg-slate-800/40 transition">
                      <td className="py-3 px-3 font-mono font-bold text-slate-200">{r.student.rollNo}</td>
                      <td className="py-3 px-4 font-semibold text-white">
                        <div className="flex items-center gap-2">
                          <div className="w-6 h-6 rounded-full bg-slate-800 text-slate-300 flex items-center justify-center font-bold text-[10px]">
                            {r.student.name.charAt(0)}
                          </div>
                          <span>{r.student.name}</span>
                        </div>
                      </td>
                      <td className="py-3 px-3 font-mono text-slate-400">{r.student.admissionNo}</td>
                      <td className="py-3 px-3 text-center font-mono text-slate-300">{r.totalRecorded}</td>
                      <td className="py-3 px-3 text-center font-bold text-emerald-400 font-mono">{r.pCount}</td>
                      <td className="py-3 px-3 text-center font-bold text-rose-400 font-mono">{r.aCount}</td>
                      <td className="py-3 px-3 text-center font-bold text-amber-400 font-mono">{r.lCount}</td>
                      <td className="py-3 px-3 text-center font-bold text-purple-400 font-mono">{r.eCount}</td>
                      <td className="py-3 px-3 text-center font-black text-blue-400 font-mono text-sm">
                        {r.pct}%
                      </td>
                      <td className="py-3 px-4 text-center">
                        <span
                          className={`px-2 py-0.5 rounded text-[10px] font-bold ${
                            r.isQualified
                              ? 'bg-emerald-500/15 text-emerald-400 border border-emerald-500/30'
                              : 'bg-rose-500/15 text-rose-400 border border-rose-500/30'
                          }`}
                        >
                          {r.isQualified ? 'Qualified (>=75%)' : 'Short Attendance (<75%)'}
                        </span>
                      </td>
                      <td className="py-3 px-3 text-center">
                        {r.student.guardianPhone ? (
                          <button
                            type="button"
                            onClick={() => {
                              const msg = generateTotalAttendanceSummaryMessage({
                                student: r.student,
                                totalSessions: r.totalRecorded,
                                presentCount: r.pCount,
                                absentCount: r.aCount,
                                lateCount: r.lCount,
                                excusedCount: r.eCount,
                                percentage: r.pct,
                                isQualified: r.isQualified,
                                settings,
                              });
                              openWhatsAppChat(
                                r.student.guardianPhone,
                                msg,
                                settings.whatsappCountryCode || '91'
                              );
                            }}
                            className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg bg-emerald-600/20 hover:bg-emerald-600/30 text-emerald-400 hover:text-emerald-300 text-[11px] font-semibold border border-emerald-500/30 transition active:scale-95 cursor-pointer"
                            title={`Send Total Attendance Summary to ${r.student.guardianName || 'Parent'} (${r.student.guardianPhone}) via WhatsApp`}
                          >
                            <WhatsAppIcon className="w-3 h-3" />
                            <span>Notify</span>
                          </button>
                        ) : (
                          <span className="text-slate-600 text-[11px]">—</span>
                        )}
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
              {filteredSummaryRows.length > 0 && (
                <tfoot className="bg-slate-900 border-t-2 border-slate-700 font-semibold text-xs">
                  <tr>
                    <td colSpan={3} className="py-3 px-4 text-white">
                      CLASS TOTAL & AVERAGES ({totalSummaryMetrics.studentCount} Students)
                    </td>
                    <td className="py-3 px-3 text-center font-mono text-slate-300">
                      {totalSummaryMetrics.avgSessions} (Avg)
                    </td>
                    <td className="py-3 px-3 text-center font-mono font-bold text-emerald-400">
                      {totalSummaryMetrics.totalPresent}
                    </td>
                    <td className="py-3 px-3 text-center font-mono font-bold text-rose-400">
                      {totalSummaryMetrics.totalAbsent}
                    </td>
                    <td className="py-3 px-3 text-center font-mono font-bold text-amber-400">
                      {totalSummaryMetrics.totalLate}
                    </td>
                    <td className="py-3 px-3 text-center font-mono font-bold text-purple-400">
                      {totalSummaryMetrics.totalExcused}
                    </td>
                    <td className="py-3 px-3 text-center font-mono font-black text-blue-400 text-sm">
                      {totalSummaryMetrics.classAvgPct}%
                    </td>
                    <td className="py-3 px-4 text-center text-emerald-400 font-bold text-[11px]">
                      {totalSummaryMetrics.qualifiedCount} Qualified ({totalSummaryMetrics.shortAttendanceCount} Short)
                    </td>
                    <td className="py-3 px-3 text-center text-slate-500 font-mono">—</td>
                  </tr>
                </tfoot>
              )}
            </table>
          </div>
        </div>
      )}

      {/* Hidden Print-Only Attendance Sheet (styled specifically for A4 printing) */}
      <div className="print-only p-8 text-black bg-white">
        <div className="text-center pb-4 border-b-2 border-black">
          <h2 className="text-xl font-bold uppercase">{settings.name}</h2>
          <p className="text-xs">{settings.address}</p>
          <div className="mt-2 text-sm font-bold uppercase tracking-wider">
            {activeSubTab === 'monthly'
              ? 'TOTAL ATTENDANCE SUMMARY REPORT'
              : 'DAILY ATTENDANCE ROLL-CALL SHEET'}
          </div>
          <div className="flex justify-between text-xs mt-2 px-2 font-mono">
            <span>Class: {selectedClass} - Section {selectedSection}</span>
            <span>
              {activeSubTab === 'monthly'
                ? `Total Summary • As of ${todayStr}`
                : `Date: ${selectedDate}`}
            </span>
            <span>Academic Year: {settings.academicYear}</span>
          </div>
        </div>

        {activeSubTab === 'monthly' ? (
          <table className="w-full text-left text-xs mt-4 border border-black border-collapse">
            <thead>
              <tr className="bg-gray-100 border-b border-black">
                <th className="py-2 px-2 border-r border-black w-10">Roll</th>
                <th className="py-2 px-3 border-r border-black">Student Name</th>
                <th className="py-2 px-3 border-r border-black">Admission No</th>
                <th className="py-2 px-2 border-r border-black text-center">Sessions</th>
                <th className="py-2 px-2 border-r border-black text-center">Present</th>
                <th className="py-2 px-2 border-r border-black text-center">Absent</th>
                <th className="py-2 px-2 border-r border-black text-center">Late</th>
                <th className="py-2 px-2 border-r border-black text-center">Attendance %</th>
                <th className="py-2 px-3 text-center">Eligibility</th>
              </tr>
            </thead>
            <tbody>
              {totalSummaryMetrics.studentRows.map((r) => (
                <tr key={r.student.id} className="border-b border-black">
                  <td className="py-2 px-2 border-r border-black font-bold">{r.student.rollNo}</td>
                  <td className="py-2 px-3 border-r border-black font-semibold">{r.student.name}</td>
                  <td className="py-2 px-3 border-r border-black font-mono">{r.student.admissionNo}</td>
                  <td className="py-2 px-2 border-r border-black text-center">{r.totalRecorded}</td>
                  <td className="py-2 px-2 border-r border-black text-center font-bold">{r.pCount}</td>
                  <td className="py-2 px-2 border-r border-black text-center font-bold">{r.aCount}</td>
                  <td className="py-2 px-2 border-r border-black text-center font-bold">{r.lCount}</td>
                  <td className="py-2 px-2 border-r border-black text-center font-black">{r.pct}%</td>
                  <td className="py-2 px-3 text-center font-bold">
                    {r.isQualified ? 'Qualified (>=75%)' : 'Short Attendance'}
                  </td>
                </tr>
              ))}
            </tbody>
            <tfoot>
              <tr className="border-t-2 border-black font-bold bg-gray-50">
                <td colSpan={3} className="py-2 px-3 border-r border-black">
                  Class Total / Average ({totalSummaryMetrics.studentCount} Students)
                </td>
                <td className="py-2 px-2 border-r border-black text-center">
                  {totalSummaryMetrics.avgSessions}
                </td>
                <td className="py-2 px-2 border-r border-black text-center">
                  {totalSummaryMetrics.totalPresent}
                </td>
                <td className="py-2 px-2 border-r border-black text-center">
                  {totalSummaryMetrics.totalAbsent}
                </td>
                <td className="py-2 px-2 border-r border-black text-center">
                  {totalSummaryMetrics.totalLate}
                </td>
                <td className="py-2 px-2 border-r border-black text-center font-black">
                  {totalSummaryMetrics.classAvgPct}%
                </td>
                <td className="py-2 px-3 text-center">
                  {totalSummaryMetrics.qualifiedCount} Qualified
                </td>
              </tr>
            </tfoot>
          </table>
        ) : (
          <table className="w-full text-left text-xs mt-4 border border-black border-collapse">
            <thead>
              <tr className="bg-gray-100 border-b border-black">
                <th className="py-2 px-2 border-r border-black w-12">Roll</th>
                <th className="py-2 px-3 border-r border-black">Student Name</th>
                <th className="py-2 px-3 border-r border-black">Admission No</th>
                <th className="py-2 px-3 border-r border-black text-center w-24">Status</th>
                <th className="py-2 px-3">Remarks / Reason</th>
              </tr>
            </thead>
            <tbody>
              {classStudents.map((std) => {
                const rec = recordMap.get(std.id);
                return (
                  <tr key={std.id} className="border-b border-black">
                    <td className="py-2 px-2 border-r border-black font-bold">{std.rollNo}</td>
                    <td className="py-2 px-3 border-r border-black font-semibold">{std.name}</td>
                    <td className="py-2 px-3 border-r border-black font-mono">{std.admissionNo}</td>
                    <td className="py-2 px-3 border-r border-black text-center font-bold">
                      {rec?.status || 'Absent'}
                    </td>
                    <td className="py-2 px-3">{rec?.notes || ''}</td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        )}

        <div className="grid grid-cols-2 mt-12 pt-4 text-xs font-semibold">
          <div>
            <div className="h-8 border-b border-black w-48" />
            <span className="block mt-1">Class Teacher Signature</span>
          </div>
          <div className="text-right flex flex-col items-end">
            <div className="h-8 border-b border-black w-48" />
            <span className="block mt-1">Headmaster / Principal Stamp</span>
          </div>
        </div>
      </div>

      {/* Class Bulk WhatsApp Absentee / Attendance Dispatcher Modal (Daily Roll Call) */}
      <BulkWhatsAppDispatcherModal
        isOpen={isBulkModalOpen}
        onClose={() => setIsBulkModalOpen(false)}
        title={
          classAbsentees.length > 0
            ? `Class Absentee WhatsApp Alerts: ${selectedClass} (${selectedSection})`
            : `Class Attendance WhatsApp Broadcast: ${selectedClass} (${selectedSection})`
        }
        category={classAbsentees.length > 0 ? 'absentees' : 'broadcast'}
        className={`${selectedClass} (${selectedSection})`}
        recipients={bulkRecipients}
        countryCode={settings.whatsappCountryCode || '91'}
        groupDigestMessage={classDigest}
        settings={settings}
      />

      {/* Class Bulk WhatsApp Total Attendance Summary Dispatcher Modal */}
      <BulkWhatsAppDispatcherModal
        isOpen={isTotalSummaryBulkModalOpen}
        onClose={() => setIsTotalSummaryBulkModalOpen(false)}
        title={`Total Attendance Summary WhatsApp Broadcast: ${selectedClass} (${selectedSection})`}
        category="broadcast"
        className={`${selectedClass} (${selectedSection})`}
        recipients={totalSummaryRecipients}
        countryCode={settings.whatsappCountryCode || '91'}
        groupDigestMessage={totalSummaryClassDigest}
        settings={settings}
      />
    </div>
  );
};
