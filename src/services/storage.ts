import {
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
} from '../types';

const STORAGE_KEY = 'scholardesk_offline_db_v1';
export const AUTH_STORAGE_KEY = 'scholardesk_auth_user_v1';

export const DEFAULT_STUDENT_PROFILE_FIELDS: StudentCustomFieldDefinition[] = [
  {
    id: 'field_aadhar',
    label: 'Aadhaar / National ID No',
    type: 'text',
    placeholder: 'e.g. 9845 1209 4432',
    category: 'Personal',
    required: false,
    enabled: true,
    showOnIdCard: false,
    showInTable: false,
    order: 1,
  },
  {
    id: 'field_bus_route',
    label: 'Bus Route / Transport Stop',
    type: 'text',
    placeholder: 'e.g. Route 4 (Knowledge Park Stop)',
    category: 'Transport',
    required: false,
    enabled: true,
    showOnIdCard: true,
    showInTable: true,
    order: 2,
  },
  {
    id: 'field_house',
    label: 'House / Sports Group',
    type: 'select',
    placeholder: 'Select House',
    options: ['Red Hawks', 'Blue Whales', 'Green Tigers', 'Gold Eagles'],
    category: 'Academic',
    required: false,
    enabled: true,
    showOnIdCard: true,
    showInTable: false,
    order: 3,
  },
  {
    id: 'field_mother_tongue',
    label: 'Mother Tongue',
    type: 'text',
    placeholder: 'e.g. Hindi, Telugu, Tamil, Marathi',
    category: 'Personal',
    required: false,
    enabled: true,
    showOnIdCard: false,
    showInTable: false,
    order: 4,
  },
  {
    id: 'field_prev_school',
    label: 'Previous School Attended',
    type: 'text',
    placeholder: 'e.g. St. Xavier Convent School',
    category: 'Academic',
    required: false,
    enabled: true,
    showOnIdCard: false,
    showInTable: false,
    order: 5,
  },
  {
    id: 'field_emergency_contact',
    label: 'Emergency Alternate Contact',
    type: 'text',
    placeholder: 'e.g. Uncle / +91 98765 00000',
    category: 'Personal',
    required: false,
    enabled: true,
    showOnIdCard: true,
    showInTable: false,
    order: 6,
  },
  {
    id: 'field_medical_notes',
    label: 'Medical Notes & Allergies',
    type: 'textarea',
    placeholder: 'e.g. Asthmatic inhaler required, dust allergy',
    category: 'Health',
    required: false,
    enabled: true,
    showOnIdCard: false,
    showInTable: false,
    order: 7,
  },
];

export const DEFAULT_USERS: AppUser[] = [
  {
    id: 'usr-admin',
    username: 'admin',
    password: 'admin123',
    name: 'Dr. R. K. Sharma (Principal)',
    role: 'admin',
    email: 'principal@vidyabharati.edu.in',
  },
  {
    id: 'usr-teacher',
    username: 'teacher',
    password: 'teacher123',
    name: 'Mrs. Priya Lakshmi (Class Teacher)',
    role: 'teacher',
    assignedClass: 'Grade 10',
    assignedSubject: 'Mathematics & Science',
    email: 'priya.lakshmi@vidyabharati.edu.in',
  },
];

export const DEFAULT_SETTINGS: SchoolSettings = {
  name: 'Vidya Bharati International Academy',
  tagline: 'Excellence in Education, Culture & Character Building',
  affiliation: 'CBSE Affiliation #1930482 | School Code: 40219',
  address: 'Plot 42, Knowledge Park III, Sector 62, Noida, Uttar Pradesh - 201309',
  phone: '+91 98765 43210 / +91 98765 43211',
  email: 'admin@vidyabharati.edu.in',
  website: 'https://vidyabharati.edu.in',
  academicYear: '2026 - 2027',
  currency: '₹',
  whatsappCountryCode: '91',
  whatsappRoute: 'web',
  principalName: 'Dr. R. K. Sharma, M.Sc., Ph.D.',
  logoText: 'VBA',
  masterLoginKey: 'SCHOLAR-KEY-2026',
  requireKeyForLogin: false,
  allowKeyDirectLogin: true,
  hideDemoCredentials: false,
};

export const INITIAL_STUDENTS: Student[] = [
  {
    id: 'std-101',
    admissionNo: 'ADM-2026-001',
    rollNo: '01',
    name: 'Aarav Sharma',
    classGrade: 'Grade 10',
    section: 'A',
    gender: 'Male',
    dob: '2010-04-15',
    bloodGroup: 'O+',
    guardianName: 'Rajesh Sharma',
    guardianPhone: '+91 98765 01001',
    guardianEmail: 'rajesh.sharma@example.com',
    address: 'Flat 402, Shanti Niketan Apts, Sector 14, Gurugram',
    admissionDate: '2024-06-10',
    status: 'Active',
  },
  {
    id: 'std-102',
    admissionNo: 'ADM-2026-002',
    rollNo: '02',
    name: 'Ananya Iyer',
    classGrade: 'Grade 10',
    section: 'A',
    gender: 'Female',
    dob: '2010-09-22',
    bloodGroup: 'A+',
    guardianName: 'Venkatesh Iyer',
    guardianPhone: '+91 98765 01002',
    guardianEmail: 'v.iyer@example.com',
    address: '12, 4th Cross, Malleshwaram, Bengaluru',
    admissionDate: '2024-06-12',
    status: 'Active',
  },
  {
    id: 'std-103',
    admissionNo: 'ADM-2026-003',
    rollNo: '03',
    name: 'Rohan Verma',
    classGrade: 'Grade 10',
    section: 'A',
    gender: 'Male',
    dob: '2010-11-05',
    bloodGroup: 'B+',
    guardianName: 'Suresh Verma',
    guardianPhone: '+91 98765 01003',
    guardianEmail: 'suresh.verma@example.com',
    address: 'B-28, Anand Vihar, New Delhi',
    admissionDate: '2024-06-14',
    status: 'Active',
  },
  {
    id: 'std-104',
    admissionNo: 'ADM-2026-004',
    rollNo: '04',
    name: 'Diya Patel',
    classGrade: 'Grade 10',
    section: 'A',
    gender: 'Female',
    dob: '2010-02-18',
    bloodGroup: 'AB+',
    guardianName: 'Sanjay Patel',
    guardianPhone: '+91 98765 01004',
    guardianEmail: 'spatel@example.com',
    address: '51, Navrangpura, Ahmedabad, Gujarat',
    admissionDate: '2024-06-15',
    status: 'Active',
  },
  {
    id: 'std-105',
    admissionNo: 'ADM-2026-005',
    rollNo: '05',
    name: 'Kabir Singh',
    classGrade: 'Grade 10',
    section: 'B',
    gender: 'Male',
    dob: '2010-07-30',
    bloodGroup: 'O-',
    guardianName: 'Harpreet Singh',
    guardianPhone: '+91 98765 01005',
    guardianEmail: 'hsingh@example.com',
    address: 'House 77, Model Town, Ludhiana, Punjab',
    admissionDate: '2024-06-18',
    status: 'Active',
  },
  {
    id: 'std-106',
    admissionNo: 'ADM-2026-006',
    rollNo: '01',
    name: 'Ishita Banerjee',
    classGrade: 'Grade 9',
    section: 'A',
    gender: 'Female',
    dob: '2011-05-14',
    bloodGroup: 'A-',
    guardianName: 'Subhash Banerjee',
    guardianPhone: '+91 98765 01006',
    guardianEmail: 'sbanerjee@example.com',
    address: '34/A Southern Avenue, Ballygunge, Kolkata',
    admissionDate: '2025-06-10',
    status: 'Active',
  },
  {
    id: 'std-107',
    admissionNo: 'ADM-2026-007',
    rollNo: '02',
    name: 'Aditya Reddy',
    classGrade: 'Grade 9',
    section: 'A',
    gender: 'Male',
    dob: '2011-08-09',
    bloodGroup: 'B-',
    guardianName: 'M. Venkat Reddy',
    guardianPhone: '+91 98765 01007',
    guardianEmail: 'v.reddy@example.com',
    address: 'H.No 3-6-218, Himayatnagar, Hyderabad, Telangana',
    admissionDate: '2025-06-11',
    status: 'Active',
  },
  {
    id: 'std-108',
    admissionNo: 'ADM-2026-008',
    rollNo: '01',
    name: 'Meera Nair',
    classGrade: 'Grade 8',
    section: 'A',
    gender: 'Female',
    dob: '2012-03-27',
    bloodGroup: 'O+',
    guardianName: 'Gopinath Nair',
    guardianPhone: '+91 98765 01008',
    guardianEmail: 'gnair@example.com',
    address: 'Krishna Kripa, Panampilly Nagar, Kochi, Kerala',
    admissionDate: '2025-06-15',
    status: 'Active',
  },
  {
    id: 'std-109',
    admissionNo: 'ADM-2026-009',
    rollNo: '02',
    name: 'Arjun Deshmukh',
    classGrade: 'Grade 8',
    section: 'A',
    gender: 'Male',
    dob: '2012-10-12',
    bloodGroup: 'A+',
    guardianName: 'Milind Deshmukh',
    guardianPhone: '+91 98765 01009',
    guardianEmail: 'mdeshmukh@example.com',
    address: '105 Shivaji Park Road, Dadar West, Mumbai',
    admissionDate: '2025-06-18',
    status: 'Active',
  },
  {
    id: 'std-110',
    admissionNo: 'ADM-2026-010',
    rollNo: '01',
    name: 'Kavya Joshi',
    classGrade: 'Grade 5',
    section: 'A',
    gender: 'Female',
    dob: '2015-01-20',
    bloodGroup: 'B+',
    guardianName: 'Prakash Joshi',
    guardianPhone: '+91 98765 01010',
    guardianEmail: 'pjoshi@example.com',
    address: '401 Prabhat Road, Lane 7, Pune, Maharashtra',
    admissionDate: '2026-01-10',
    status: 'Active',
  },
];

export const INITIAL_STAFF: StaffMember[] = [
  {
    id: 'stf-01',
    employeeId: 'EMP-T-01',
    name: 'Prof. Ramesh Chandra',
    role: 'Senior Math Faculty & HOD',
    assignedClass: 'Grade 10-A',
    subjects: ['Mathematics', 'Advanced Calculus'],
    phone: '+91 98765 20001',
    email: 'r.chandra@vidyabharati.edu.in',
    qualification: 'M.Sc. Mathematics, B.Ed.',
    joinDate: '2019-08-01',
    salary: 58000,
    status: 'Active',
  },
  {
    id: 'stf-02',
    employeeId: 'EMP-T-02',
    name: 'Dr. Sunita Kulkarni',
    role: 'Head of Science Department',
    assignedClass: 'Grade 10-B',
    subjects: ['Physics', 'Chemistry', 'General Science'],
    phone: '+91 98765 20002',
    email: 's.kulkarni@vidyabharati.edu.in',
    qualification: 'Ph.D. Applied Physics, Pune Univ',
    joinDate: '2018-05-15',
    salary: 62000,
    status: 'Active',
  },
  {
    id: 'stf-03',
    employeeId: 'EMP-T-03',
    name: 'Mrs. Priya Lakshmi',
    role: 'English Literature Faculty & Class Teacher',
    assignedClass: 'Grade 10-A',
    subjects: ['English Language', 'World Literature'],
    phone: '+91 98765 20003',
    email: 'priya.lakshmi@vidyabharati.edu.in',
    qualification: 'M.A. English Literature, B.Ed.',
    joinDate: '2021-01-10',
    salary: 52000,
    status: 'Active',
  },
  {
    id: 'stf-04',
    employeeId: 'EMP-T-04',
    name: 'Mr. Vikram Sen',
    role: 'Computer Science & Robotics Instructor',
    assignedClass: 'Grade 8-A',
    subjects: ['Computer Science', 'Robotics & AI'],
    phone: '+91 98765 20004',
    email: 'vikram.sen@vidyabharati.edu.in',
    qualification: 'B.Tech Computer Science, NIT',
    joinDate: '2022-07-20',
    salary: 55000,
    status: 'Active',
  },
  {
    id: 'stf-05',
    employeeId: 'EMP-T-05',
    name: 'Mrs. Anjali Gupta',
    role: 'Social Studies & History Faculty',
    assignedClass: 'Grade 5-A',
    subjects: ['History', 'Civics & Geography'],
    phone: '+91 98765 20005',
    email: 'anjali.gupta@vidyabharati.edu.in',
    qualification: 'M.A. History, B.Ed.',
    joinDate: '2020-03-12',
    salary: 49000,
    status: 'Active',
  },
];

const todayStr = new Date().toISOString().split('T')[0];

export const INITIAL_ATTENDANCE: AttendanceRecord[] = [
  { id: 'att-1', date: todayStr, studentId: 'std-101', classGrade: 'Grade 10', section: 'A', status: 'Present' },
  { id: 'att-2', date: todayStr, studentId: 'std-102', classGrade: 'Grade 10', section: 'A', status: 'Present' },
  { id: 'att-3', date: todayStr, studentId: 'std-103', classGrade: 'Grade 10', section: 'A', status: 'Late', notes: 'Arrived at 8:45 AM due to traffic' },
  { id: 'att-4', date: todayStr, studentId: 'std-104', classGrade: 'Grade 10', section: 'A', status: 'Present' },
  { id: 'att-5', date: todayStr, studentId: 'std-105', classGrade: 'Grade 10', section: 'B', status: 'Absent', notes: 'Fever reported by parent' },
  { id: 'att-6', date: todayStr, studentId: 'std-106', classGrade: 'Grade 9', section: 'A', status: 'Present' },
  { id: 'att-7', date: todayStr, studentId: 'std-107', classGrade: 'Grade 9', section: 'A', status: 'Present' },
  { id: 'att-8', date: todayStr, studentId: 'std-108', classGrade: 'Grade 8', section: 'A', status: 'Present' },
  { id: 'att-9', date: todayStr, studentId: 'std-109', classGrade: 'Grade 8', section: 'A', status: 'Excused', notes: 'Regional athletics tournament' },
  { id: 'att-10', date: todayStr, studentId: 'std-110', classGrade: 'Grade 5', section: 'A', status: 'Present' },
];

export const INITIAL_FEES: FeePayment[] = [
  {
    id: 'fee-rec-1001',
    receiptNo: 'REC-2026-1001',
    studentId: 'std-101',
    category: 'Tuition',
    amount: 12000,
    date: '2026-08-10',
    paymentMethod: 'UPI / Online',
    referenceNo: 'UPI-SBI-998811',
    notes: 'Term 1 Tuition fee received via SBI UPI',
  },
  {
    id: 'fee-rec-1002',
    receiptNo: 'REC-2026-1002',
    studentId: 'std-101',
    category: 'Lab & Science',
    amount: 2500,
    date: '2026-08-10',
    paymentMethod: 'Bank Transfer',
    referenceNo: 'NEFT-AXIS-998812',
    notes: 'Annual laboratory & science consumables fee',
  },
  {
    id: 'fee-rec-1003',
    receiptNo: 'REC-2026-1003',
    studentId: 'std-102',
    category: 'Tuition',
    amount: 14500,
    date: '2026-08-12',
    paymentMethod: 'Cash',
    referenceNo: 'CSH-091',
    notes: 'Paid at school accounts cash counter',
  },
  {
    id: 'fee-rec-1004',
    receiptNo: 'REC-2026-1004',
    studentId: 'std-103',
    category: 'Tuition',
    amount: 8000,
    date: '2026-08-15',
    paymentMethod: 'Card / POS',
    referenceNo: 'POS-RUPAY-77112',
    notes: 'Partial installment paid via RuPay Card',
  },
  {
    id: 'fee-rec-1005',
    receiptNo: 'REC-2026-1005',
    studentId: 'std-104',
    category: 'Tuition',
    amount: 14500,
    date: '2026-08-18',
    paymentMethod: 'UPI / Online',
    referenceNo: 'UPI-GPay-332901',
    notes: 'Term 1 full clearance via Google Pay UPI',
  },
  {
    id: 'fee-rec-1006',
    receiptNo: 'REC-2026-1006',
    studentId: 'std-106',
    category: 'Tuition',
    amount: 13500,
    date: '2026-08-20',
    paymentMethod: 'Cheque',
    referenceNo: 'HDFC CHQ #449012',
    notes: 'HDFC Bank cheque cleared',
  },
];

export const INITIAL_STUDENT_FEE_CONFIGS: Record<string, number> = {
  'std-101': 24000,
  'std-102': 24000,
  'std-103': 24000,
  'std-104': 24000,
  'std-105': 24000,
  'std-106': 22000,
  'std-107': 22000,
  'std-108': 20000,
  'std-109': 20000,
  'std-110': 18000,
};

export const INITIAL_EXAMS: ExamResult[] = [
  {
    id: 'ex-101',
    studentId: 'std-101',
    examName: 'Mid-Term Assessment 2026',
    term: 'Term 1',
    classGrade: 'Grade 10',
    date: '2026-09-15',
    scores: [
      { subjectName: 'Mathematics', marksObtained: 94, maxMarks: 100, grade: 'A+' },
      { subjectName: 'Physics & Chemistry', marksObtained: 91, maxMarks: 100, grade: 'A+' },
      { subjectName: 'English Literature', marksObtained: 88, maxMarks: 100, grade: 'A' },
      { subjectName: 'Computer Science', marksObtained: 98, maxMarks: 100, grade: 'A+' },
      { subjectName: 'Social Studies', marksObtained: 85, maxMarks: 100, grade: 'A' },
    ],
    totalObtained: 456,
    totalMax: 500,
    percentage: 91.2,
    overallGrade: 'A+',
    teacherRemarks: 'Outstanding analytical capability and consistent work ethic throughout the term.',
  },
  {
    id: 'ex-102',
    studentId: 'std-102',
    examName: 'Mid-Term Assessment 2026',
    term: 'Term 1',
    classGrade: 'Grade 10',
    date: '2026-09-15',
    scores: [
      { subjectName: 'Mathematics', marksObtained: 86, maxMarks: 100, grade: 'A' },
      { subjectName: 'Physics & Chemistry', marksObtained: 89, maxMarks: 100, grade: 'A' },
      { subjectName: 'English Literature', marksObtained: 95, maxMarks: 100, grade: 'A+' },
      { subjectName: 'Computer Science', marksObtained: 92, maxMarks: 100, grade: 'A+' },
      { subjectName: 'Social Studies', marksObtained: 90, maxMarks: 100, grade: 'A+' },
    ],
    totalObtained: 452,
    totalMax: 500,
    percentage: 90.4,
    overallGrade: 'A+',
    teacherRemarks: 'Exceptional communication skills and stellar essay writing performance.',
  },
  {
    id: 'ex-103',
    studentId: 'std-103',
    examName: 'Mid-Term Assessment 2026',
    term: 'Term 1',
    classGrade: 'Grade 10',
    date: '2026-09-15',
    scores: [
      { subjectName: 'Mathematics', marksObtained: 78, maxMarks: 100, grade: 'B+' },
      { subjectName: 'Physics & Chemistry', marksObtained: 75, maxMarks: 100, grade: 'B' },
      { subjectName: 'English Literature', marksObtained: 82, maxMarks: 100, grade: 'B+' },
      { subjectName: 'Computer Science', marksObtained: 88, maxMarks: 100, grade: 'A' },
      { subjectName: 'Social Studies', marksObtained: 79, maxMarks: 100, grade: 'B+' },
    ],
    totalObtained: 402,
    totalMax: 500,
    percentage: 80.4,
    overallGrade: 'B+',
    teacherRemarks: 'Good progress. Advised to focus more on physics formula application and numericals.',
  },
];

export const INITIAL_TIMETABLE: TimetableSlot[] = [
  { id: 'tt-1', classGrade: 'Grade 10', section: 'A', day: 'Monday', period: 1, time: '08:30 - 09:15', subject: 'Mathematics', teacherName: 'Prof. Ramesh Chandra', room: 'Room 301' },
  { id: 'tt-2', classGrade: 'Grade 10', section: 'A', day: 'Monday', period: 2, time: '09:15 - 10:00', subject: 'Physics', teacherName: 'Dr. Sunita Kulkarni', room: 'Lab 2' },
  { id: 'tt-3', classGrade: 'Grade 10', section: 'A', day: 'Monday', period: 3, time: '10:15 - 11:00', subject: 'English', teacherName: 'Mrs. Priya Lakshmi', room: 'Room 301' },
  { id: 'tt-4', classGrade: 'Grade 10', section: 'A', day: 'Monday', period: 4, time: '11:00 - 11:45', subject: 'Computer Science', teacherName: 'Mr. Vikram Sen', room: 'Comp Lab 1' },
  { id: 'tt-5', classGrade: 'Grade 10', section: 'A', day: 'Monday', period: 5, time: '12:30 - 01:15', subject: 'Social Studies', teacherName: 'Mrs. Anjali Gupta', room: 'Room 301' },
  { id: 'tt-6', classGrade: 'Grade 10', section: 'A', day: 'Monday', period: 6, time: '01:15 - 02:00', subject: 'Physical Education', teacherName: 'Coach Dhyan Singh', room: 'Sports Complex' },

  { id: 'tt-7', classGrade: 'Grade 10', section: 'A', day: 'Tuesday', period: 1, time: '08:30 - 09:15', subject: 'Chemistry', teacherName: 'Dr. Sunita Kulkarni', room: 'Lab 1' },
  { id: 'tt-8', classGrade: 'Grade 10', section: 'A', day: 'Tuesday', period: 2, time: '09:15 - 10:00', subject: 'Mathematics', teacherName: 'Prof. Ramesh Chandra', room: 'Room 301' },
  { id: 'tt-9', classGrade: 'Grade 10', section: 'A', day: 'Tuesday', period: 3, time: '10:15 - 11:00', subject: 'Computer Science', teacherName: 'Mr. Vikram Sen', room: 'Comp Lab 1' },
  { id: 'tt-10', classGrade: 'Grade 10', section: 'A', day: 'Tuesday', period: 4, time: '11:00 - 11:45', subject: 'English', teacherName: 'Mrs. Priya Lakshmi', room: 'Room 301' },
  { id: 'tt-11', classGrade: 'Grade 10', section: 'A', day: 'Tuesday', period: 5, time: '12:30 - 01:15', subject: 'Library / Reading', teacherName: 'Mrs. Geeta Rao', room: 'Central Library' },
  { id: 'tt-12', classGrade: 'Grade 10', section: 'A', day: 'Tuesday', period: 6, time: '01:15 - 02:00', subject: 'Social Studies', teacherName: 'Mrs. Anjali Gupta', room: 'Room 301' },

  { id: 'tt-13', classGrade: 'Grade 10', section: 'A', day: 'Wednesday', period: 1, time: '08:30 - 09:15', subject: 'Mathematics', teacherName: 'Prof. Ramesh Chandra', room: 'Room 301' },
  { id: 'tt-14', classGrade: 'Grade 10', section: 'A', day: 'Wednesday', period: 2, time: '09:15 - 10:00', subject: 'Biology', teacherName: 'Dr. Sunita Kulkarni', room: 'Bio Lab' },
  { id: 'tt-15', classGrade: 'Grade 10', section: 'A', day: 'Wednesday', period: 3, time: '10:15 - 11:00', subject: 'English', teacherName: 'Mrs. Priya Lakshmi', room: 'Room 301' },
  { id: 'tt-16', classGrade: 'Grade 10', section: 'A', day: 'Wednesday', period: 4, time: '11:00 - 11:45', subject: 'Robotics Workshop', teacherName: 'Mr. Vikram Sen', room: 'Makerspace' },
  { id: 'tt-17', classGrade: 'Grade 10', section: 'A', day: 'Wednesday', period: 5, time: '12:30 - 01:15', subject: 'Arts & Music', teacherName: 'Ms. Kavita Menon', room: 'Art Studio' },
  { id: 'tt-18', classGrade: 'Grade 10', section: 'A', day: 'Wednesday', period: 6, time: '01:15 - 02:00', subject: 'Social Studies', teacherName: 'Mrs. Anjali Gupta', room: 'Room 301' },

  { id: 'tt-19', classGrade: 'Grade 10', section: 'A', day: 'Thursday', period: 1, time: '08:30 - 09:15', subject: 'Mathematics', teacherName: 'Prof. Ramesh Chandra', room: 'Room 301' },
  { id: 'tt-20', classGrade: 'Grade 10', section: 'A', day: 'Thursday', period: 2, time: '09:15 - 10:00', subject: 'Physics', teacherName: 'Dr. Sunita Kulkarni', room: 'Lab 2' },
  { id: 'tt-21', classGrade: 'Grade 10', section: 'A', day: 'Thursday', period: 3, time: '10:15 - 11:00', subject: 'Social Studies', teacherName: 'Mrs. Anjali Gupta', room: 'Room 301' },
  { id: 'tt-22', classGrade: 'Grade 10', section: 'A', day: 'Thursday', period: 4, time: '11:00 - 11:45', subject: 'English', teacherName: 'Mrs. Priya Lakshmi', room: 'Room 301' },
  { id: 'tt-23', classGrade: 'Grade 10', section: 'A', day: 'Thursday', period: 5, time: '12:30 - 01:15', subject: 'Computer Science', teacherName: 'Mr. Vikram Sen', room: 'Comp Lab 1' },
  { id: 'tt-24', classGrade: 'Grade 10', section: 'A', day: 'Thursday', period: 6, time: '01:15 - 02:00', subject: 'Ethics & Values', teacherName: 'Prof. Ramesh Chandra', room: 'Room 301' },

  { id: 'tt-25', classGrade: 'Grade 10', section: 'A', day: 'Friday', period: 1, time: '08:30 - 09:15', subject: 'Chemistry Lab', teacherName: 'Dr. Sunita Kulkarni', room: 'Lab 1' },
  { id: 'tt-26', classGrade: 'Grade 10', section: 'A', day: 'Friday', period: 2, time: '09:15 - 10:00', subject: 'Chemistry Lab', teacherName: 'Dr. Sunita Kulkarni', room: 'Lab 1' },
  { id: 'tt-27', classGrade: 'Grade 10', section: 'A', day: 'Friday', period: 3, time: '10:15 - 11:00', subject: 'Mathematics', teacherName: 'Prof. Ramesh Chandra', room: 'Room 301' },
  { id: 'tt-28', classGrade: 'Grade 10', section: 'A', day: 'Friday', period: 4, time: '11:00 - 11:45', subject: 'English Debate', teacherName: 'Mrs. Priya Lakshmi', room: 'Auditorium' },
  { id: 'tt-29', classGrade: 'Grade 10', section: 'A', day: 'Friday', period: 5, time: '12:30 - 01:15', subject: 'Clubs & Activities', teacherName: 'All Faculty', room: 'Campus Hall' },
  { id: 'tt-30', classGrade: 'Grade 10', section: 'A', day: 'Friday', period: 6, time: '01:15 - 02:00', subject: 'Weekly Assembly', teacherName: 'Dr. R. K. Sharma', room: 'Main Quad' },
];

export const DEFAULT_CLASSES: ClassDefinition[] = [
  { id: 'cls-1', name: 'Grade 10', sections: ['A', 'B', 'C'], numericOrder: 10 },
  { id: 'cls-2', name: 'Grade 9', sections: ['A', 'B'], numericOrder: 9 },
  { id: 'cls-3', name: 'Grade 8', sections: ['A', 'B'], numericOrder: 8 },
  { id: 'cls-4', name: 'Grade 7', sections: ['A', 'B'], numericOrder: 7 },
  { id: 'cls-5', name: 'Grade 6', sections: ['A', 'B'], numericOrder: 6 },
  { id: 'cls-6', name: 'Grade 5', sections: ['A', 'B'], numericOrder: 5 },
  { id: 'cls-7', name: 'Kindergarten', sections: ['A'], numericOrder: 0 },
];

export const DEFAULT_SUBJECTS: SubjectDefinition[] = [
  { id: 'sub-1', name: 'Mathematics', code: 'MATH-101', category: 'Core', maxMarks: 100 },
  { id: 'sub-2', name: 'Physics & Chemistry', code: 'SCI-102', category: 'Science', maxMarks: 100 },
  { id: 'sub-3', name: 'English Literature', code: 'ENG-103', category: 'Language', maxMarks: 100 },
  { id: 'sub-4', name: 'Computer Science', code: 'CS-104', category: 'Practical', maxMarks: 100 },
  { id: 'sub-5', name: 'Social Studies', code: 'SOC-105', category: 'Social', maxMarks: 100 },
  { id: 'sub-6', name: 'Biology & Life Science', code: 'BIO-106', category: 'Science', maxMarks: 100 },
  { id: 'sub-7', name: 'Second Language / Regional', code: 'LANG-107', category: 'Language', maxMarks: 100 },
];

export const DEFAULT_EXAM_DEFINITIONS: ExamDefinition[] = [
  {
    id: 'exam-def-1',
    name: 'Mid-Term Assessment 2026',
    term: 'Term 1',
    date: '2026-09-15',
    academicYear: '2026 - 2027',
    classes: ['Grade 10', 'Grade 9', 'Grade 8', 'Grade 5'],
    subjectNames: ['Mathematics', 'Physics & Chemistry', 'English Literature', 'Computer Science', 'Social Studies'],
  },
  {
    id: 'exam-def-2',
    name: 'Annual Final Examination 2026',
    term: 'Annual Final',
    date: '2027-03-20',
    academicYear: '2026 - 2027',
    classes: ['Grade 10', 'Grade 9', 'Grade 8', 'Grade 7', 'Grade 6', 'Grade 5'],
    subjectNames: ['Mathematics', 'Physics & Chemistry', 'English Literature', 'Computer Science', 'Social Studies'],
  },
  {
    id: 'exam-def-3',
    name: 'Unit Test 1 (Quarterly)',
    term: 'Term 1',
    date: '2026-07-25',
    academicYear: '2026 - 2027',
    classes: ['Grade 10', 'Grade 9', 'Grade 8'],
    subjectNames: ['Mathematics', 'Physics & Chemistry', 'English Literature'],
  },
];

export function getInitialDatabase(): SchoolDatabase {
  return {
    version: 1,
    lastUpdated: new Date().toISOString(),
    settings: DEFAULT_SETTINGS,
    users: DEFAULT_USERS,
    classes: DEFAULT_CLASSES,
    subjects: DEFAULT_SUBJECTS,
    examDefinitions: DEFAULT_EXAM_DEFINITIONS,
    studentProfileFields: DEFAULT_STUDENT_PROFILE_FIELDS,
    students: INITIAL_STUDENTS,
    attendance: INITIAL_ATTENDANCE,
    fees: INITIAL_FEES,
    studentFeeConfigs: INITIAL_STUDENT_FEE_CONFIGS,
    exams: INITIAL_EXAMS,
    staff: INITIAL_STAFF,
    timetable: INITIAL_TIMETABLE,
  };
}

export function loadDatabase(): SchoolDatabase {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) {
      const initial = getInitialDatabase();
      saveDatabase(initial);
      return initial;
    }
    const parsed = JSON.parse(raw) as SchoolDatabase;
    // ensure all essential keys exist
    if (!parsed.students || !parsed.settings) {
      const initial = getInitialDatabase();
      saveDatabase(initial);
      return initial;
    }
    if (!parsed.users || parsed.users.length === 0) {
      parsed.users = DEFAULT_USERS;
    }
    if (!parsed.classes || parsed.classes.length === 0) {
      parsed.classes = DEFAULT_CLASSES;
    }
    if (!parsed.subjects || parsed.subjects.length === 0) {
      parsed.subjects = DEFAULT_SUBJECTS;
    }
    if (!parsed.examDefinitions || parsed.examDefinitions.length === 0) {
      parsed.examDefinitions = DEFAULT_EXAM_DEFINITIONS;
    }
    if (!parsed.studentProfileFields || parsed.studentProfileFields.length === 0) {
      parsed.studentProfileFields = DEFAULT_STUDENT_PROFILE_FIELDS;
    }

    // Auto-migrate currency to Rupee (₹) and WhatsApp country code to +91
    let needsResave = false;
    if (parsed.settings) {
      if (!parsed.settings.currency || parsed.settings.currency === '$') {
        parsed.settings.currency = '₹';
        needsResave = true;
      }
      if (!parsed.settings.whatsappCountryCode || parsed.settings.whatsappCountryCode === '1') {
        parsed.settings.whatsappCountryCode = '91';
        needsResave = true;
      }
      if (!parsed.settings.masterLoginKey) {
        parsed.settings.masterLoginKey = 'SCHOLAR-KEY-2026';
        needsResave = true;
      }
    }

    // Auto-migrate old western default records to Indian names
    if (parsed.students && Array.isArray(parsed.students)) {
      const hasOldDefaults = parsed.students.some(
        (s) =>
          s.name === 'Alexander Hayes' ||
          s.name === 'Sophia Montgomery' ||
          s.name === 'Marcus Chen' ||
          s.name === 'Lucas Vance' ||
          s.name === 'Olivia Martinez'
      );
      if (hasOldDefaults) {
        parsed.students = INITIAL_STUDENTS;
        parsed.staff = INITIAL_STAFF;
        parsed.timetable = INITIAL_TIMETABLE;
        parsed.exams = INITIAL_EXAMS;
        parsed.fees = INITIAL_FEES;
        parsed.studentFeeConfigs = INITIAL_STUDENT_FEE_CONFIGS;
        parsed.attendance = INITIAL_ATTENDANCE;
        if (parsed.settings && (!parsed.settings.name || parsed.settings.name === 'St. Peter International Academy')) {
          parsed.settings = DEFAULT_SETTINGS;
        }
        if (parsed.users && parsed.users.some((u) => u.name.includes('Sarah Jenkins') || u.name.includes('Administrator'))) {
          parsed.users = DEFAULT_USERS;
        }
        needsResave = true;
      }
    }

    // Migrate dummy +1 (555) phones to valid +91 Indian format for reliable WhatsApp opening
    if (parsed.students && Array.isArray(parsed.students)) {
      parsed.students.forEach((s, idx) => {
        if (s.guardianPhone && (s.guardianPhone.includes('+1 (555)') || s.guardianPhone.includes('555-'))) {
          s.guardianPhone = `+91 98765 ${String(10001 + idx)}`;
          needsResave = true;
        }
      });
    }

    if (needsResave) {
      saveDatabase(parsed);
    }

    return parsed;
  } catch (err) {
    console.error('Error reading offline database from localStorage:', err);
    return getInitialDatabase();
  }
}

export function saveDatabase(db: SchoolDatabase): void {
  try {
    db.lastUpdated = new Date().toISOString();
    localStorage.setItem(STORAGE_KEY, JSON.stringify(db));
  } catch (err) {
    console.error('Failed to save database to localStorage:', err);
  }
}

export function exportDatabaseJSON(db: SchoolDatabase): void {
  const jsonStr = JSON.stringify(db, null, 2);
  const blob = new Blob([jsonStr], { type: 'application/json' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  const dateStr = new Date().toISOString().split('T')[0];
  a.href = url;
  a.download = `ScholarDesk_Backup_${dateStr}.json`;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  URL.revokeObjectURL(url);
}

export function exportToCSV(filename: string, rows: (string | number)[][]): void {
  const processRow = (row: (string | number)[]) =>
    row
      .map((val) => {
        const text = String(val ?? '').replace(/"/g, '""');
        return `"${text}"`;
      })
      .join(',');

  const csvContent = '\uFEFF' + rows.map(processRow).join('\r\n');
  const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  URL.revokeObjectURL(url);
}

export function calculateGrade(percentage: number): { grade: string; remark: string } {
  if (percentage >= 90) return { grade: 'A+', remark: 'Outstanding' };
  if (percentage >= 80) return { grade: 'A', remark: 'Excellent' };
  if (percentage >= 70) return { grade: 'B+', remark: 'Very Good' };
  if (percentage >= 60) return { grade: 'B', remark: 'Good' };
  if (percentage >= 50) return { grade: 'C', remark: 'Satisfactory' };
  if (percentage >= 40) return { grade: 'D', remark: 'Pass' };
  return { grade: 'F', remark: 'Needs Immediate Attention' };
}
