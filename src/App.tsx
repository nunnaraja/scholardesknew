import React, { useState, useEffect } from 'react';
import {
  ActiveTab,
  AppUser,
  AttendanceRecord,
  ClassDefinition,
  ExamDefinition,
  ExamResult,
  FeePayment,
  SchoolDatabase,
  SchoolSettings,
  StaffMember,
  Student,
  StudentCustomFieldDefinition,
  SubjectDefinition,
  TimetableSlot,
} from './types';
import {
  AUTH_STORAGE_KEY,
  DEFAULT_CLASSES,
  DEFAULT_EXAM_DEFINITIONS,
  DEFAULT_SETTINGS,
  DEFAULT_SUBJECTS,
  DEFAULT_USERS,
  exportDatabaseJSON,
  getInitialDatabase,
  loadDatabase,
  saveDatabase,
} from './services/storage';
import { Navbar } from './components/Navbar';
import { DashboardView } from './components/DashboardView';
import { StudentsView } from './components/StudentsView';
import { AttendanceView } from './components/AttendanceView';
import { FeesView } from './components/FeesView';
import { ExamsView } from './components/ExamsView';
import { AcademicConfigView } from './components/AcademicConfigView';
import { StaffView } from './components/StaffView';
import { TimetableView } from './components/TimetableView';
import { WhatsAppView } from './components/WhatsAppView';
import { SettingsView } from './components/SettingsView';
import { LoginView } from './components/LoginView';
import { MasterKeyInstallationScreen } from './components/MasterKeyInstallationScreen';
import { MasterKeyExpiredScreen } from './components/MasterKeyExpiredScreen';
import { ChangePasswordModal } from './components/ChangePasswordModal';
import {
  checkActivationStatus,
  ActivationStatus,
  clearInstallationCompletely,
  resetInstallationActivation,
} from './services/masterKeyService';
import { AppValidityLockScreen } from './components/AppValidityLockScreen';
import {
  LicenseValidationResult,
  validateVendorLicense,
} from './services/vendorLicense';
import {
  FeeReceiptModal,
  ReportCardModal,
  StudentAllExamsReportModal,
  StudentIDCardModal,
  StudentProfilePrintModal,
} from './components/PrintTemplates';
import { DesktopInstallModal } from './components/DesktopInstallModal';
import { useOnlineStatus } from './hooks/usePWAInstall';
import { ShieldAlert, WifiOff, GraduationCap } from 'lucide-react';

export default function App() {
  const [db, setDb] = useState<SchoolDatabase>(() => loadDatabase());
  const [activeTab, setActiveTab] = useState<ActiveTab>('dashboard');
  const [themeMode, setThemeMode] = useState<'day' | 'night'>(() => {
    try {
      return localStorage.getItem('scholardesk_theme_mode') === 'day' ? 'day' : 'night';
    } catch {
      return 'night';
    }
  });

  useEffect(() => {
    const root = document.documentElement;
    if (themeMode === 'day') {
      root.classList.remove('theme-night');
      root.classList.add('theme-day');
    } else {
      root.classList.remove('theme-day');
      root.classList.add('theme-night');
    }
    try {
      localStorage.setItem('scholardesk_theme_mode', themeMode);
    } catch {
      // ignore storage errors
    }
  }, [themeMode]);

  const handleToggleThemeMode = () => {
    setThemeMode((prev) => (prev === 'day' ? 'night' : 'day'));
  };

  // Authentication State
  const [currentUser, setCurrentUser] = useState<AppUser | null>(() => {
    try {
      const saved = localStorage.getItem(AUTH_STORAGE_KEY) || sessionStorage.getItem(AUTH_STORAGE_KEY);
      if (saved) {
        return JSON.parse(saved) as AppUser;
      }
    } catch (e) {
      console.error('Failed to parse saved session user', e);
    }
    return null;
  });

  const handleLogin = (user: AppUser, remember: boolean) => {
    setCurrentUser(user);
    if (remember) {
      localStorage.setItem(AUTH_STORAGE_KEY, JSON.stringify(user));
    } else {
      sessionStorage.setItem(AUTH_STORAGE_KEY, JSON.stringify(user));
    }
    // Teachers navigate to attendance by default
    if (user.role === 'teacher') {
      setActiveTab('attendance');
    } else {
      setActiveTab('dashboard');
    }
  };

  const handleLogout = () => {
    setCurrentUser(null);
    localStorage.removeItem(AUTH_STORAGE_KEY);
    sessionStorage.removeItem(AUTH_STORAGE_KEY);
    setActiveTab('dashboard');
  };

  // Modal States
  const [isRecordFeeModalOpen, setIsRecordFeeModalOpen] = useState(false);
  const [selectedStudentForID, setSelectedStudentForID] = useState<Student | null>(null);
  const [selectedStudentForProfile, setSelectedStudentForProfile] = useState<Student | null>(null);
  const [selectedStudentForAllExams, setSelectedStudentForAllExams] = useState<Student | null>(null);
  const [activeReceiptToPrint, setActiveReceiptToPrint] = useState<{
    receipt: FeePayment;
    student: Student;
    dueAmount: number;
  } | null>(null);
  const [activeReportToPrint, setActiveReportToPrint] = useState<{
    exam: ExamResult;
    student: Student;
  } | null>(null);
  const [isInstallModalOpen, setIsInstallModalOpen] = useState(false);
  const [isChangePasswordModalOpen, setIsChangePasswordModalOpen] = useState(false);

  const isOnline = useOnlineStatus();

  // Installation Master Key Activation & Duration Status
  const [activationStatus, setActivationStatus] = useState<ActivationStatus>(() =>
    checkActivationStatus()
  );

  // Vendor Software License & Operational Schedule Validation
  const [licenseResult, setLicenseResult] = useState<LicenseValidationResult>(() =>
    validateVendorLicense()
  );

  // Periodically re-evaluate installation activation & vendor license policy every 10 seconds
  useEffect(() => {
    const runCheck = () => {
      setActivationStatus(checkActivationStatus());
      setLicenseResult(validateVendorLicense());
    };
    runCheck();
    const interval = setInterval(runCheck, 10000);
    return () => clearInterval(interval);
  }, []);

  // Save to localStorage whenever db changes
  useEffect(() => {
    saveDatabase(db);
  }, [db]);

  // Handlers for Students
  const handleSaveStudent = (student: Student, annualFee?: number) => {
    setDb((prev) => {
      const existingIdx = prev.students.findIndex((s) => s.id === student.id);
      let updatedStudents = [...prev.students];
      if (existingIdx >= 0) {
        updatedStudents[existingIdx] = student;
      } else {
        updatedStudents.push(student);
      }
      let updatedFees = prev.studentFeeConfigs;
      if (annualFee !== undefined && !isNaN(annualFee)) {
        updatedFees = {
          ...prev.studentFeeConfigs,
          [student.id]: Math.max(0, annualFee),
        };
      }
      return { ...prev, students: updatedStudents, studentFeeConfigs: updatedFees };
    });
  };

  const handleDeleteStudent = (id: string) => {
    setDb((prev) => ({
      ...prev,
      students: prev.students.filter((s) => s.id !== id),
      attendance: prev.attendance.filter((a) => a.studentId !== id),
      fees: prev.fees.filter((f) => f.studentId !== id),
      exams: prev.exams.filter((e) => e.studentId !== id),
    }));
  };

  // Seed sample students
  const handleSeedMoreStudents = () => {
    const sampleNames = [
      { name: 'Reyansh Gupta', gender: 'Male', guardian: 'Amit Gupta', phone: '+91 98765 01011' },
      { name: 'Aadhya Nair', gender: 'Female', guardian: 'Ramesh Nair', phone: '+91 98765 01012' },
      { name: 'Vivaan Joshi', gender: 'Male', guardian: 'Pradeep Joshi', phone: '+91 98765 01013' },
      { name: 'Saanvi Kulkarni', gender: 'Female', guardian: 'Vinod Kulkarni', phone: '+91 98765 01014' },
      { name: 'Devansh Mishra', gender: 'Male', guardian: 'Alok Mishra', phone: '+91 98765 01015' },
    ];

    const currentCount = db.students.length;
    const newStudents: Student[] = sampleNames.map((s, idx) => {
      const num = currentCount + idx + 1;
      return {
        id: `std-${Date.now()}-${idx}`,
        admissionNo: `ADM-2026-${String(num).padStart(3, '0')}`,
        rollNo: String(num),
        name: s.name,
        classGrade: 'Grade 10',
        section: idx % 2 === 0 ? 'A' : 'B',
        gender: s.gender as any,
        dob: '2010-06-15',
        bloodGroup: 'O+',
        guardianName: s.guardian,
        guardianPhone: s.phone,
        guardianEmail: `${s.name.toLowerCase().replace(' ', '.')}@example.com`,
        address: 'Plot 12, Sector 18, Noida, Uttar Pradesh',
        admissionDate: new Date().toISOString().split('T')[0],
        status: 'Active',
      };
    });

    setDb((prev) => ({
      ...prev,
      students: [...prev.students, ...newStudents],
    }));
  };

  // Attendance update
  const handleUpdateAttendance = (records: AttendanceRecord[]) => {
    setDb((prev) => ({
      ...prev,
      attendance: records,
    }));
  };

  // Fee payment record
  const handleRecordPayment = (payment: FeePayment) => {
    setDb((prev) => ({
      ...prev,
      fees: [payment, ...prev.fees],
    }));
  };

  // Update single student annual target fee
  const handleUpdateStudentFee = (studentId: string, annualTarget: number) => {
    setDb((prev) => ({
      ...prev,
      studentFeeConfigs: {
        ...prev.studentFeeConfigs,
        [studentId]: Math.max(0, annualTarget),
      },
    }));
  };

  // Batch update class annual target fees
  const handleBatchUpdateClassFees = (classGrade: string, annualTarget: number) => {
    setDb((prev) => {
      const updated = { ...prev.studentFeeConfigs };
      prev.students
        .filter((s) => s.classGrade === classGrade)
        .forEach((s) => {
          updated[s.id] = Math.max(0, annualTarget);
        });
      return {
        ...prev,
        studentFeeConfigs: updated,
      };
    });
  };

  // Update student profile custom fields definitions
  const handleUpdateStudentProfileFields = (fields: StudentCustomFieldDefinition[]) => {
    setDb((prev) => ({
      ...prev,
      studentProfileFields: fields,
    }));
  };

  // Exam result save
  const handleSaveExamResult = (result: ExamResult) => {
    setDb((prev) => {
      const idx = prev.exams.findIndex((e) => e.id === result.id);
      let updatedExams = [...prev.exams];
      if (idx >= 0) {
        updatedExams[idx] = result;
      } else {
        updatedExams.push(result);
      }
      return { ...prev, exams: updatedExams };
    });
  };

  // Staff handlers
  const handleSaveStaff = (member: StaffMember) => {
    setDb((prev) => {
      const idx = prev.staff.findIndex((s) => s.id === member.id);
      let updated = [...prev.staff];
      if (idx >= 0) updated[idx] = member;
      else updated.push(member);
      return { ...prev, staff: updated };
    });
  };

  const handleDeleteStaff = (id: string) => {
    setDb((prev) => ({
      ...prev,
      staff: prev.staff.filter((s) => s.id !== id),
    }));
  };

  // Curriculum Master handlers (Admin capability to add/edit Classes, Subjects, Exams)
  const handleUpdateClasses = (classes: ClassDefinition[]) => {
    setDb((prev) => ({
      ...prev,
      classes,
    }));
  };

  const handleUpdateSubjects = (subjects: SubjectDefinition[]) => {
    setDb((prev) => ({
      ...prev,
      subjects,
    }));
  };

  const handleUpdateExamDefinitions = (examDefinitions: ExamDefinition[]) => {
    setDb((prev) => ({
      ...prev,
      examDefinitions,
    }));
  };

  // Timetable update
  const handleUpdateTimetable = (slots: TimetableSlot[]) => {
    setDb((prev) => ({
      ...prev,
      timetable: slots,
    }));
  };

  // Settings update
  const handleSaveSettings = (settings: SchoolSettings) => {
    setDb((prev) => ({
      ...prev,
      settings,
    }));
  };

  const handleUpdateUsers = (users: AppUser[]) => {
    setDb((prev) => ({
      ...prev,
      users,
    }));
    if (currentUser) {
      const match = users.find((u) => u.id === currentUser.id);
      if (match) {
        setCurrentUser(match);
        if (localStorage.getItem(AUTH_STORAGE_KEY)) {
          localStorage.setItem(AUTH_STORAGE_KEY, JSON.stringify(match));
        }
        if (sessionStorage.getItem(AUTH_STORAGE_KEY)) {
          sessionStorage.setItem(AUTH_STORAGE_KEY, JSON.stringify(match));
        }
      }
    }
  };

  const handleUpdateUserPassword = (userId: string, newPassword: string) => {
    setDb((prev) => {
      const baseUsers = prev.users && prev.users.length > 0 ? prev.users : DEFAULT_USERS;
      const updated = baseUsers.map((u) =>
        u.id === userId ? { ...u, password: newPassword } : u
      );
      return {
        ...prev,
        users: updated,
      };
    });

    if (currentUser && currentUser.id === userId) {
      const updated = { ...currentUser, password: newPassword };
      setCurrentUser(updated);
      if (localStorage.getItem(AUTH_STORAGE_KEY)) {
        localStorage.setItem(AUTH_STORAGE_KEY, JSON.stringify(updated));
      }
      if (sessionStorage.getItem(AUTH_STORAGE_KEY)) {
        sessionStorage.setItem(AUTH_STORAGE_KEY, JSON.stringify(updated));
      }
    }
  };

  // Database recovery handlers
  const handleRestoreDatabase = (restored: SchoolDatabase) => {
    setDb(restored);
  };

  const handleResetFactoryData = () => {
    const factory = getInitialDatabase();
    setDb(factory);
  };

  const handleClearAllData = () => {
    const blank: SchoolDatabase = {
      version: 1,
      lastUpdated: new Date().toISOString(),
      settings: DEFAULT_SETTINGS,
      classes: DEFAULT_CLASSES,
      subjects: DEFAULT_SUBJECTS,
      examDefinitions: DEFAULT_EXAM_DEFINITIONS,
      students: [],
      attendance: [],
      fees: [],
      studentFeeConfigs: {},
      exams: [],
      staff: [],
      timetable: [],
    };
    setDb(blank);
  };

  // 1. One-time Master Key activation required after installation
  if (!activationStatus.isActivated) {
    return (
      <MasterKeyInstallationScreen
        onActivated={() => {
          setActivationStatus(checkActivationStatus());
        }}
      />
    );
  }

  // 2. Master Key license duration has expired
  if (activationStatus.isExpired) {
    return (
      <MasterKeyExpiredScreen
        activation={activationStatus.activation}
        onRenewed={() => {
          setActivationStatus(checkActivationStatus());
        }}
      />
    );
  }

  // 3. Operational schedule lock (working hours/days per vendor license)
  if (licenseResult.isLocked) {
    return (
      <AppValidityLockScreen
        settings={db.settings}
        lockResult={licenseResult}
        onRefreshValidation={() => {
          setLicenseResult(validateVendorLicense());
          setActivationStatus(checkActivationStatus());
        }}
      />
    );
  }

  // 4. If user is not authenticated, render Login Portal (Admin or Teacher)
  if (!currentUser) {
    return (
      <LoginView
        users={db.users || DEFAULT_USERS}
        onLogin={handleLogin}
        settings={db.settings}
        activation={activationStatus.activation}
        onUpdateUserPassword={handleUpdateUserPassword}
        onReenterLicense={() => {
          clearInstallationCompletely();
        }}
        themeMode={themeMode}
        onToggleThemeMode={handleToggleThemeMode}
      />
    );
  }

  const isTeacher = currentUser.role === 'teacher';

  return (
    <div className="min-h-screen bg-slate-900 text-slate-100 flex flex-col font-sans print:bg-white print:text-black print:min-h-0">
      {/* Offline Connectivity Notification Banner (only when offline to confirm service worker works) */}
      {!isOnline && (
        <div className="no-print bg-emerald-700 text-white px-4 py-1.5 text-xs font-semibold flex items-center justify-center gap-2">
          <WifiOff className="w-3.5 h-3.5" />
          <span>You are currently disconnected from the internet. ScholarDesk Offline Desktop is operating normally from local disk cache.</span>
        </div>
      )}

      {/* Main Desktop Header */}
      <div className="no-print">
        <Navbar
          activeTab={activeTab}
          setActiveTab={setActiveTab}
          settings={db.settings}
          currentUser={currentUser}
          onLogout={handleLogout}
          onOpenBackup={() => exportDatabaseJSON(db)}
          onOpenSettings={() => setActiveTab('settings')}
          onOpenChangePassword={() => setIsChangePasswordModalOpen(true)}
          themeMode={themeMode}
          onToggleThemeMode={handleToggleThemeMode}
        />
      </div>

      {/* Main Content View Container */}
      <main id="app-main-content" className="flex-1 px-4 lg:px-6 py-6 max-w-7xl mx-auto w-full no-print">
        {/* Role Guard: If teacher attempts to access admin-only tab */}
        {isTeacher &&
          activeTab !== 'attendance' &&
          activeTab !== 'exams' &&
          activeTab !== 'dashboard' && (
            <div className="bg-slate-850 border border-slate-800 rounded-3xl p-8 max-w-lg mx-auto text-center mt-12 shadow-2xl">
              <div className="w-16 h-16 rounded-2xl bg-amber-500/10 border border-amber-500/30 flex items-center justify-center mx-auto mb-4 text-amber-400">
                <ShieldAlert className="w-8 h-8" />
              </div>
              <h2 className="text-xl font-bold text-white mb-2">Restricted Access (Admin Only)</h2>
              <p className="text-xs text-slate-400 leading-relaxed mb-6">
                You are currently logged in with a <strong>Teacher Account</strong> ({currentUser.name}).
                Teachers only have authorized access to <strong>Attendance</strong> and <strong>Exam Marks / Reports</strong>.
                Financial billing, staff records, and database configuration require Administrator credentials.
              </p>
              <div className="flex flex-col sm:flex-row gap-3 justify-center">
                <button
                  onClick={() => setActiveTab('attendance')}
                  className="px-4 py-2.5 rounded-xl bg-blue-600 hover:bg-blue-500 text-white text-xs font-semibold shadow-md transition"
                >
                  Go to Attendance Register
                </button>
                <button
                  onClick={() => setActiveTab('exams')}
                  className="px-4 py-2.5 rounded-xl bg-purple-600 hover:bg-purple-500 text-white text-xs font-semibold shadow-md transition"
                >
                  Go to Exam Marks
                </button>
              </div>
            </div>
          )}

        {activeTab === 'dashboard' && (
          <DashboardView
            db={db}
            currentUser={currentUser}
            setActiveTab={setActiveTab}
            onOpenNewStudentModal={() => setActiveTab('students')}
            onOpenRecordFeeModal={() => {
              setActiveTab('fees');
              setIsRecordFeeModalOpen(true);
            }}
            onOpenChangePassword={() => setIsChangePasswordModalOpen(true)}
          />
        )}

        {activeTab === 'students' && !isTeacher && (
          <StudentsView
            db={db}
            onSaveStudent={handleSaveStudent}
            onDeleteStudent={handleDeleteStudent}
            onPrintIDCard={(student) => setSelectedStudentForID(student)}
            onPrintProfile={(student) => setSelectedStudentForProfile(student)}
            onPrintAllExamsReport={(student) => setSelectedStudentForAllExams(student)}
            onSeedMoreStudents={handleSeedMoreStudents}
            onUpdateStudentFee={handleUpdateStudentFee}
            onBatchUpdateClassFees={handleBatchUpdateClassFees}
            onNavigateToFees={() => setActiveTab('fees')}
            onUpdateProfileFields={handleUpdateStudentProfileFields}
          />
        )}

        {activeTab === 'attendance' && (
          <AttendanceView
            db={db}
            onUpdateAttendance={handleUpdateAttendance}
          />
        )}

        {activeTab === 'fees' && !isTeacher && (
          <FeesView
            db={db}
            onRecordPayment={handleRecordPayment}
            onPrintReceipt={(receipt, student, dueAmount) =>
              setActiveReceiptToPrint({ receipt, student, dueAmount })
            }
            isRecordModalOpen={isRecordFeeModalOpen}
            setIsRecordModalOpen={setIsRecordFeeModalOpen}
            onUpdateStudentFee={handleUpdateStudentFee}
            onBatchUpdateClassFees={handleBatchUpdateClassFees}
          />
        )}

        {activeTab === 'exams' && (
          <ExamsView
            db={db}
            onSaveExamResult={handleSaveExamResult}
            onPrintReportCard={(exam, student) =>
              setActiveReportToPrint({ exam, student })
            }
            onNavigateToCurriculum={() => setActiveTab('curriculum')}
          />
        )}

        {activeTab === 'whatsapp' && !isTeacher && (
          <WhatsAppView db={db} />
        )}

        {activeTab === 'curriculum' && !isTeacher && (
          <AcademicConfigView
            db={db}
            onUpdateClasses={handleUpdateClasses}
            onUpdateSubjects={handleUpdateSubjects}
            onUpdateExamDefinitions={handleUpdateExamDefinitions}
          />
        )}

        {activeTab === 'staff' && !isTeacher && (
          <StaffView
            db={db}
            onSaveStaff={handleSaveStaff}
            onDeleteStaff={handleDeleteStaff}
          />
        )}

        {activeTab === 'timetable' && !isTeacher && (
          <TimetableView
            db={db}
            onUpdateTimetable={handleUpdateTimetable}
          />
        )}

        {activeTab === 'settings' && !isTeacher && (
          <SettingsView
            db={db}
            onSaveSettings={handleSaveSettings}
            onUpdateUsers={handleUpdateUsers}
            onRestoreDatabase={handleRestoreDatabase}
            onResetFactoryData={handleResetFactoryData}
            onClearAllData={handleClearAllData}
            onActivationChange={() => setActivationStatus(checkActivationStatus())}
            onOpenInstallModal={() => setIsInstallModalOpen(true)}
            onUpdateProfileFields={handleUpdateStudentProfileFields}
          />
        )}
      </main>

      {/* Footer */}
      <footer className="no-print border-t border-slate-800 bg-slate-900/95 text-slate-400 py-2.5 px-6 text-xs text-center flex flex-col sm:flex-row items-center justify-between gap-2 shadow-inner">
        <div className="flex items-center gap-2.5">
          <div className="w-5 h-5 rounded-md bg-blue-600/20 border border-blue-500/30 flex items-center justify-center text-blue-400">
            <GraduationCap className="w-3.5 h-3.5 text-blue-400" />
          </div>
          <span className="font-medium text-slate-300">{db.settings.name}</span>
          <span className="text-slate-600">•</span>
          <span className="text-emerald-400 font-semibold flex items-center gap-1.5">
            <span className="w-2 h-2 rounded-full bg-emerald-500 inline-block animate-pulse" />
            100% Offline Desktop Mode
          </span>
        </div>
        <div>
          <span>Local Storage: <strong className="text-slate-300 font-mono">{db.students.length} Students</strong> • Session {db.settings.academicYear}</span>
        </div>
      </footer>

      {/* Printable Modals */}
      <StudentIDCardModal
        student={selectedStudentForID}
        settings={db.settings}
        customFieldDefinitions={db.studentProfileFields}
        isOpen={!!selectedStudentForID}
        onClose={() => setSelectedStudentForID(null)}
      />

      <StudentProfilePrintModal
        student={selectedStudentForProfile}
        settings={db.settings}
        customFieldDefinitions={db.studentProfileFields}
        annualFee={
          selectedStudentForProfile
            ? db.studentFeeConfigs?.[selectedStudentForProfile.id] || 24000
            : 24000
        }
        totalPaid={
          selectedStudentForProfile
            ? (db.fees || [])
                .filter((f) => f.studentId === selectedStudentForProfile.id)
                .reduce((sum, f) => sum + f.amount, 0)
            : 0
        }
        attendancePercentage={
          selectedStudentForProfile
            ? (() => {
                const recs = (db.attendance || []).filter(
                  (a) => a.studentId === selectedStudentForProfile.id
                );
                if (recs.length === 0) return undefined;
                const pres = recs.filter((a) => a.status === 'Present').length;
                return Math.round((pres / recs.length) * 100);
              })()
            : undefined
        }
        isOpen={!!selectedStudentForProfile}
        onClose={() => setSelectedStudentForProfile(null)}
      />

      <FeeReceiptModal
        receipt={activeReceiptToPrint?.receipt || null}
        student={activeReceiptToPrint?.student || null}
        dueAmount={activeReceiptToPrint?.dueAmount || 0}
        settings={db.settings}
        isOpen={!!activeReceiptToPrint}
        onClose={() => setActiveReceiptToPrint(null)}
      />

      <ReportCardModal
        exam={activeReportToPrint?.exam || null}
        student={activeReportToPrint?.student || null}
        settings={db.settings}
        isOpen={!!activeReportToPrint}
        onClose={() => setActiveReportToPrint(null)}
      />

      <StudentAllExamsReportModal
        student={selectedStudentForAllExams}
        studentExams={
          selectedStudentForAllExams
            ? (db.exams || []).filter((e) => e.studentId === selectedStudentForAllExams.id)
            : []
        }
        examDefinitions={db.examDefinitions}
        settings={db.settings}
        isOpen={!!selectedStudentForAllExams}
        onClose={() => setSelectedStudentForAllExams(null)}
      />

      <DesktopInstallModal
        isOpen={isInstallModalOpen}
        onClose={() => setIsInstallModalOpen(false)}
      />

      {/* Change Password Modal for logged-in user (Admin or Teacher) */}
      <ChangePasswordModal
        isOpen={isChangePasswordModalOpen}
        onClose={() => setIsChangePasswordModalOpen(false)}
        currentUser={currentUser}
        users={db.users || DEFAULT_USERS}
        onUpdateUserPassword={handleUpdateUserPassword}
      />
    </div>
  );
}
