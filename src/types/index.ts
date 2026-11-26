export type ActiveTab =
  | 'dashboard'
  | 'students'
  | 'attendance'
  | 'fees'
  | 'exams'
  | 'curriculum'
  | 'staff'
  | 'timetable'
  | 'whatsapp'
  | 'settings';

export interface AppValiditySchedule {
  enabled: boolean;
  expiryDate?: string; // YYYY-MM-DD
  allowedDays: number[]; // 0 = Sun, 1 = Mon, ..., 6 = Sat
  startTime: string; // HH:mm in 24hr format
  endTime: string; // HH:mm in 24hr format
  adminMasterPin?: string; // Master pin to bypass or reconfigure
}

export interface SchoolSettings {
  name: string;
  tagline: string;
  affiliation: string;
  address: string;
  phone: string;
  email: string;
  website: string;
  academicYear: string;
  currency: string;
  principalName: string;
  logoText: string;
  whatsappCountryCode?: string;
  whatsappRoute?: 'web' | 'wame' | 'app';
  masterLoginKey?: string;
  requireKeyForLogin?: boolean;
  allowKeyDirectLogin?: boolean;
  hideDemoCredentials?: boolean;
}

export type StudentProfileFieldType = 'text' | 'number' | 'date' | 'select' | 'textarea';
export type StudentProfileFieldCategory = 'Personal' | 'Academic' | 'Transport' | 'Health' | 'Custom';

export interface StudentCustomFieldDefinition {
  id: string; // unique slug e.g. "field_aadhar", "field_bus_route"
  label: string; // e.g. "Aadhaar / National ID No"
  type: StudentProfileFieldType;
  placeholder?: string;
  options?: string[]; // for dropdown 'select'
  required?: boolean;
  category?: StudentProfileFieldCategory;
  enabled: boolean;
  showOnIdCard?: boolean;
  showInTable?: boolean;
  order: number;
}

export interface Student {
  id: string;
  admissionNo: string;
  rollNo: string;
  name: string;
  classGrade: string;
  section: string;
  gender: 'Male' | 'Female' | 'Other';
  dob: string;
  bloodGroup: string;
  guardianName: string;
  guardianPhone: string;
  guardianEmail: string;
  address: string;
  admissionDate: string;
  status: 'Active' | 'Alumni' | 'Transferred';
  photoUrl?: string;
  customFields?: Record<string, string>; // fieldId -> string value
}

export type AttendanceStatus = 'Present' | 'Absent' | 'Late' | 'Excused';

export interface AttendanceRecord {
  id: string;
  date: string; // YYYY-MM-DD
  studentId: string;
  classGrade: string;
  section: string;
  status: AttendanceStatus;
  notes?: string;
}

export type FeeCategory =
  | 'Tuition'
  | 'Admission'
  | 'Exam'
  | 'Transport'
  | 'Lab & Science'
  | 'Library'
  | 'Sports'
  | 'Miscellaneous';

export type PaymentMethod =
  | 'Cash'
  | 'Bank Transfer'
  | 'Card / POS'
  | 'Cheque'
  | 'UPI / Online';

export interface FeePayment {
  id: string;
  receiptNo: string;
  studentId: string;
  category: FeeCategory;
  amount: number;
  date: string;
  paymentMethod: PaymentMethod;
  referenceNo?: string;
  notes?: string;
}

export interface SubjectScore {
  subjectName: string;
  marksObtained: number;
  maxMarks: number;
  grade: string;
}

export interface ExamResult {
  id: string;
  studentId: string;
  examName: string;
  term: string;
  classGrade: string;
  date: string;
  scores: SubjectScore[];
  totalObtained: number;
  totalMax: number;
  percentage: number;
  overallGrade: string;
  teacherRemarks: string;
}

export interface StaffMember {
  id: string;
  employeeId: string;
  name: string;
  role: string;
  assignedClass?: string;
  subjects: string[];
  phone: string;
  email: string;
  qualification: string;
  joinDate: string;
  salary: number;
  status: 'Active' | 'On Leave';
}

export interface TimetableSlot {
  id: string;
  classGrade: string;
  section: string;
  day: 'Monday' | 'Tuesday' | 'Wednesday' | 'Thursday' | 'Friday' | 'Saturday';
  period: number;
  time: string;
  subject: string;
  teacherName: string;
  room: string;
}

export interface SubjectDefinition {
  id: string;
  name: string;
  code: string;
  category: 'Core' | 'Language' | 'Science' | 'Social' | 'Practical' | 'Elective';
  maxMarks: number;
}

export interface ClassDefinition {
  id: string;
  name: string; // e.g. "Grade 10", "Class 5", "Kindergarten"
  sections: string[]; // e.g. ["A", "B", "C"]
  numericOrder: number;
}

export interface ExamDefinition {
  id: string;
  name: string; // e.g. "Mid-Term Assessment 2026", "Annual Final Exam"
  term: string; // e.g. "Term 1", "Term 2", "Annual"
  date: string;
  academicYear: string;
  classes: string[]; // applicable classes, e.g. ["Grade 10", "Grade 9"]
  subjectNames?: string[]; // specific subjects included
  maxMarks?: number; // Default maximum marks per subject for this exam (e.g. 25, 50, 100)
  subjectMaxMarks?: Record<string, number>; // Optional per-subject maximum marks override
}

export type UserRole = 'admin' | 'teacher';

export interface AppUser {
  id: string;
  username: string;
  password: string;
  name: string;
  role: UserRole;
  assignedClass?: string;
  assignedSubject?: string;
  email?: string;
}

export interface SchoolDatabase {
  version: number;
  lastUpdated: string;
  settings: SchoolSettings;
  users?: AppUser[];
  classes?: ClassDefinition[];
  subjects?: SubjectDefinition[];
  examDefinitions?: ExamDefinition[];
  studentProfileFields?: StudentCustomFieldDefinition[];
  students: Student[];
  attendance: AttendanceRecord[];
  fees: FeePayment[];
  studentFeeConfigs: Record<string, number>; // studentId -> annualTotalFee
  exams: ExamResult[];
  staff: StaffMember[];
  timetable: TimetableSlot[];
}
