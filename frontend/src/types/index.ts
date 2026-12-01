export type UserRole = "admin" | "staff" | "accountant" | "viewer";

export interface User {
  id: string;
  username: string;
  email: string;
  role: UserRole;
  name?: string;
  fullName?: string;
  createdAt: string;
}

export interface AuthState {
  user: User | null;
  token: string | null;
  isAuthenticated: boolean;
  isLoading: boolean;
}

export type Department = "CSE" | "ECE" | "ME" | "CIVIL" | "EEE";

export type StudentStatus = "active" | "inactive";

export interface Student {
  id: string;
  _id?: string; // MongoDB ID (optional)
  name: string;
  registerNo: string;
  rollNo: string;
  department: Department;
  year: number;
  semester: number;
  email: string;
  phone: string;
  address: string;
  totalFees: number;
  paidFees: number;
  dueFees: number;
  advanceFees: number;
  status: StudentStatus;
  createdAt: string;
  updatedAt: string;
  paymentMode?: PaymentMode;
}

// Helper function to get consistent ID
export const getStudentId = (student: Student): string => {
  return student.id || student._id || "";
};

export interface CreateStudentDto {
  name: string;
  rollNo: string;
  registerNo: string;
  department: Department;
  year: number;
  semester: number;
  email: string;
  phone: string;
  address: string;
  totalFees: number;
  status: StudentStatus;
}

export type PaymentMode = "cash" | "cheque" | "online" | "card";

export interface FeeTransaction {
  id: string;
  studentId: string;
  studentName: string;
  registerNo: string;
  department: Department | string;
  amount: number;
  paymentMode: PaymentMode;
  receiptNo: string;
  remarks: string;
  collectedBy: string;
  createdAt: string;
}

export interface CreateTransactionDto {
  studentId: string;
  amount: number;
  paymentMode: PaymentMode;
  remarks?: string;
  academicYear?: string;
  semester?: number;
}

export interface DashboardStats {
  totalStudents: number;
  activeStudents: number;
  totalFeesCollected: number;
  totalDueAmount: number;
  totalAdvanceAmount: number;
  studentsWithDues: number;
  studentsWithAdvance: number;
}

export interface DepartmentStats {
  department: Department | string;
  totalStudents: number;
  feesCollected: number;
  dueAmount: number;
}

export interface MonthlyCollection {
  month: string;
  amount: number;
}

export interface PaginatedResponse<T> {
  data: T[];
  total: number;
  page: number;
  limit: number;
  totalPages: number;
}

export interface ApiResponse<T> {
  success: boolean;
  data: T;
  message?: string;
  error?: string;
}
