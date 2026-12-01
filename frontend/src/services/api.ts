// src/services/api.ts
import {
  Student,
  FeeTransaction,
  User,
  CreateStudentDto,
  CreateTransactionDto,
} from "@/types";

const API_BASE_URL =
  import.meta.env.VITE_API_BASE_URL || "http://localhost:3000/api";

// Helper function to handle authentication headers
const getAuthHeaders = () => {
  const token = localStorage.getItem("token");
  const headers: Record<string, string> = {
    "Content-Type": "application/json",
  };

  if (token) {
    headers.Authorization = `Bearer ${token}`;
  }

  return headers;
};

// Helper to normalize MongoDB _id to id
const normalizeId = (item: any) => {
  if (!item) return item;
  const normalized = {
    ...item,
    id: item._id || item.id,
  };
  // Remove _id to avoid confusion (but keep it if needed for backend operations)
  delete normalized._id;
  return normalized;
};

// Helper to normalize array of items
const normalizeIds = (items: any[]) => {
  return items.map((item) => normalizeId(item));
};

const handleResponse = async (response: Response) => {
  const contentType = response.headers.get("content-type");
  let data;

  if (contentType && contentType.includes("application/json")) {
    data = await response.json();
  } else {
    data = { message: await response.text() };
  }

  if (!response.ok) {
    console.error("API Error:", {
      status: response.status,
      statusText: response.statusText,
      data,
    });

    throw new Error(
      data.message ||
        data.error ||
        `Request failed with status ${response.status}: ${response.statusText}`,
    );
  }

  return data;
};

// Add this interface for user creation
interface CreateUserPayload {
  name: string;
  username: string;
  email: string;
  password: string;
  role: string;
}

const api = {
  // Auth endpoints
  login: async (username: string, password: string) => {
    const response = await fetch(`${API_BASE_URL}/auth/login`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ username, password }),
    });
    const result = await handleResponse(response);

    // Normalize user data
    if (result.user) {
      result.user = normalizeId(result.user);
    }

    return result;
  },

  logout: async () => {
    const response = await fetch(`${API_BASE_URL}/auth/logout`, {
      method: "POST",
      headers: getAuthHeaders(),
    });
    return handleResponse(response);
  },

  getCurrentUser: async () => {
    const response = await fetch(`${API_BASE_URL}/auth/me`, {
      headers: getAuthHeaders(),
    });
    const result = await handleResponse(response);
    return normalizeId(result);
  },

  // Student endpoints - FIXED PAGINATION
  getStudents: async (params?: {
    page?: number;
    limit?: number;
    search?: string;
    department?: string;
    status?: string;
    year?: string;
  }) => {
    try {
      const queryParams = new URLSearchParams();

      // Add pagination parameters
      if (params?.page) queryParams.append("page", params.page.toString());
      if (params?.limit) queryParams.append("limit", params.limit.toString());

      // Add filter parameters
      if (params?.search) queryParams.append("search", params.search);
      if (params?.department && params.department !== "all")
        queryParams.append("department", params.department);
      if (params?.status && params.status !== "all")
        queryParams.append("status", params.status);
      if (params?.year) queryParams.append("year", params.year);

      const url = `${API_BASE_URL}/students?${queryParams.toString()}`;
      console.log("📡 Fetching students from:", url);

      const response = await fetch(url, {
        headers: getAuthHeaders(),
      });

      const result = await handleResponse(response);
      console.log("📊 Students API Response:", {
        hasDocs: !!result.docs,
        docsCount: result.docs?.length || 0,
        total: result.totalDocs,
        pages: result.totalPages,
        page: result.page,
        limit: result.limit,
        hasNext: result.hasNextPage,
        hasPrev: result.hasPrevPage,
      });

      // Normalize student data
      const students = normalizeIds(result.docs || result.data || []);

      return {
        success: true,
        data: students,
        total: result.totalDocs || result.total || students.length,
        page: result.page || 1,
        limit: result.limit || 10,
        totalPages: result.totalPages || 1,
        hasNextPage: result.hasNextPage || false,
        hasPrevPage: result.hasPrevPage || false,
        nextPage: result.nextPage,
        prevPage: result.prevPage,
      };
    } catch (error) {
      console.error("❌ Error fetching students:", error);
      throw error;
    }
  },

  getStudent: async (id: string) => {
    try {
      const response = await fetch(`${API_BASE_URL}/students/${id}`, {
        headers: getAuthHeaders(),
      });
      const result = await handleResponse(response);

      // Normalize student data
      let student = result;
      if (result.data) {
        student = result.data.student || result.data;
      }

      return {
        success: true,
        data: {
          student: normalizeId(student),
        },
      };
    } catch (error) {
      console.error("❌ Error fetching student:", error);
      throw error;
    }
  },

  createStudent: async (student: CreateStudentDto) => {
    console.log(
      "🚀 Creating student with data:",
      JSON.stringify(student, null, 2),
    );

    try {
      const response = await fetch(`${API_BASE_URL}/students`, {
        method: "POST",
        headers: getAuthHeaders(),
        body: JSON.stringify(student),
      });

      console.log("📡 Response status:", response.status, response.statusText);

      const result = await handleResponse(response);
      console.log("✅ Student created successfully:", result);

      // Normalize the created student
      return {
        success: true,
        data: normalizeId(result.data || result),
      };
    } catch (error) {
      console.error("❌ Student creation failed:", error);
      throw error;
    }
  },

  updateStudent: async (id: string, student: Partial<Student>) => {
    try {
      const response = await fetch(`${API_BASE_URL}/students/${id}`, {
        method: "PUT",
        headers: getAuthHeaders(),
        body: JSON.stringify(student),
      });
      const result = await handleResponse(response);

      return {
        success: true,
        data: normalizeId(result.data || result),
      };
    } catch (error) {
      console.error("❌ Error updating student:", error);
      throw error;
    }
  },

  deleteStudent: async (id: string) => {
    try {
      const response = await fetch(`${API_BASE_URL}/students/${id}`, {
        method: "DELETE",
        headers: getAuthHeaders(),
      });
      const result = await handleResponse(response);

      return {
        success: true,
        data: result,
      };
    } catch (error) {
      console.error("❌ Error deleting student:", error);
      throw error;
    }
  },

  getDueStudents: async (department?: string) => {
    try {
      const queryParams = department ? `?department=${department}` : "";
      const response = await fetch(
        `${API_BASE_URL}/students/dues${queryParams}`,
        {
          headers: getAuthHeaders(),
        },
      );
      const result = await handleResponse(response);

      return {
        success: true,
        data: normalizeIds(result.data || result.docs || result),
      };
    } catch (error) {
      console.error("❌ Error fetching due students:", error);
      throw error;
    }
  },

  getAdvanceStudents: async (department?: string) => {
    try {
      const queryParams = department ? `?department=${department}` : "";
      const response = await fetch(
        `${API_BASE_URL}/students/advance${queryParams}`,
        {
          headers: getAuthHeaders(),
        },
      );
      const result = await handleResponse(response);

      return {
        success: true,
        data: normalizeIds(result.data || result.docs || result),
      };
    } catch (error) {
      console.error("❌ Error fetching advance students:", error);
      throw error;
    }
  },

  // Fee endpoints - FIXED PAGINATION
  getTransactions: async (params?: {
    page?: number;
    limit?: number;
    department?: string;
    paymentMethod?: string;
    studentId?: string;
    startDate?: string;
    endDate?: string;
  }) => {
    try {
      const queryParams = new URLSearchParams();

      // Add pagination parameters
      if (params?.page) queryParams.append("page", params.page.toString());
      if (params?.limit) queryParams.append("limit", params.limit.toString());

      // Add filter parameters
      if (params?.department)
        queryParams.append("department", params.department);
      if (params?.paymentMethod)
        queryParams.append("paymentMethod", params.paymentMethod);
      if (params?.studentId) queryParams.append("studentId", params.studentId);
      if (params?.startDate) queryParams.append("startDate", params.startDate);
      if (params?.endDate) queryParams.append("endDate", params.endDate);

      const url = `${API_BASE_URL}/fees/transactions?${queryParams.toString()}`;
      console.log("💰 Fetching transactions from:", url);

      const response = await fetch(url, {
        headers: getAuthHeaders(),
      });
      const result = await handleResponse(response);

      // Normalize transaction data
      let transactions = [];
      if (result.docs) {
        transactions = normalizeIds(result.docs);
      } else if (result.data) {
        transactions = normalizeIds(result.data);
      } else if (Array.isArray(result)) {
        transactions = normalizeIds(result);
      }

      return {
        success: true,
        data: transactions.map((t: any) => ({
          id: t.id || t._id,
          receiptNo: t.receiptNumber || t.receiptNo || `RCP${Date.now()}`,
          studentName: t.student?.name || t.studentName,
          rollNo: t.student?.rollNo || t.rollNo,
          department: t.student?.department || t.department,
          amount: t.amount,
          paymentMethod: t.paymentMode || t.paymentMethod,
          collectedBy: t.collectedBy?.fullName || t.collectedBy || "System",
          createdAt: t.createdAt,
          paymentDate: t.paymentDate,
        })),
        total: result.totalDocs || result.total || transactions.length,
        page: result.page || 1,
        limit: result.limit || 10,
        totalPages: result.totalPages || 1,
        hasNextPage: result.hasNextPage || false,
        hasPrevPage: result.hasPrevPage || false,
      };
    } catch (error) {
      console.error("❌ Error fetching transactions:", error);
      throw error;
    }
  },

  createTransaction: async (transaction: CreateTransactionDto) => {
    const payload = {
      studentId: transaction.studentId,
      amount: Number(transaction.amount),
      paymentMode: transaction.paymentMode,
      academicYear:
        transaction.academicYear || new Date().getFullYear().toString(),
      semester: Number(transaction.semester) || 1,
      remarks: transaction.remarks || "",
    };

    console.log("💰 Sending payment payload:", payload);

    try {
      const response = await fetch(`${API_BASE_URL}/fees/pay`, {
        method: "POST",
        headers: getAuthHeaders(),
        body: JSON.stringify(payload),
      });

      const result = await handleResponse(response);

      return {
        success: true,
        data: {
          ...result.data,
          receiptNo: result.data?.receiptNumber || `RCP${Date.now()}`,
        },
      };
    } catch (error) {
      console.error("❌ Error creating transaction:", error);
      throw error;
    }
  },

  // Process refund
  processRefund: async (refundData: {
    studentId: string;
    amount: number;
    paymentMode: PaymentMode;
    academicYear?: string;
    semester?: number;
    remarks?: string;
  }) => {
    const payload = {
      studentId: refundData.studentId,
      amount: Number(refundData.amount),
      paymentMode: refundData.paymentMode,
      academicYear: refundData.academicYear || new Date().getFullYear().toString(),
      semester: Number(refundData.semester) || 1,
      remarks: refundData.remarks || "",
    };

    console.log("💸 Sending refund payload:", payload);

    try {
      const response = await fetch(`${API_BASE_URL}/fees/refund`, {
        method: "POST",
        headers: getAuthHeaders(),
        body: JSON.stringify(payload),
      });

      const result = await handleResponse(response);

      return {
        success: true,
        data: result.data,
      };
    } catch (error) {
      console.error("❌ Error processing refund:", error);
      throw error;
    }
  },

  getTransaction: async (id: string) => {
    try {
      const response = await fetch(`${API_BASE_URL}/fees/transactions/${id}`, {
        headers: getAuthHeaders(),
      });
      const result = await handleResponse(response);
      const t = result.data || result;
      return {
        success: true,
        data: {
          id: t.id || t._id,
          receiptNo: t.receiptNumber || t.receiptNo || `RCP${Date.now()}`,
          studentName: t.student?.name || t.studentName,
          rollNo: t.student?.rollNo || t.rollNo,
          department: t.student?.department || t.department,
          amount: t.amount,
          paymentMode: t.paymentMode, // Keep consistent
          collectedBy: t.collectedBy?.fullName || t.collectedBy || "System",
          createdAt: t.createdAt,
          paymentDate: t.paymentDate,
          academicYear: t.academicYear || "N/A", 
          semester: t.semester || "N/A", 
          remarks: t.remarks || "", 
        },
      };
    } catch (error) {
      console.error("❌ Error fetching transaction:", error);
      throw error;
    }
  },

  // Generate PES PDF receipt
  generatePESReceipt: async (id: string) => {
    try {
      const response = await fetch(`${API_BASE_URL}/fees/pes-receipt/${id}`, {
        headers: getAuthHeaders(),
      });

      if (!response.ok) {
        throw new Error(`Failed to generate PES receipt: ${response.status}`);
      }

      // Return PDF blob
      return await response.blob();
    } catch (error) {
      console.error("❌ Error generating PES receipt:", error);
      throw error;
    }
  },

  // Dashboard endpoints - ALL FIXED
  getDashboardStats: async () => {
    try {
      const response = await fetch(`${API_BASE_URL}/dashboard/stats`, {
        headers: getAuthHeaders(),
      });

      console.log("🔍 Fetching dashboard stats");

      const result = await handleResponse(response);

      // The response is already correct
      return {
        success: true,
        data: result.data || result,
      };
    } catch (error) {
      console.error("Error fetching dashboard stats:", error);
      return {
        success: false,
        data: {
          totalStudents: 0,
          activeStudents: 0,
          totalFeesCollected: 0,
          totalDueAmount: 0,
          totalAdvanceAmount: 0,
          studentsWithDues: 0,
          studentsWithAdvance: 0,
        },
      };
    }
  },

  getDepartmentStats: async () => {
    try {
      const response = await fetch(`${API_BASE_URL}/dashboard/departments`, {
        headers: getAuthHeaders(),
      });

      console.log("🔍 Fetching department stats");

      const result = await handleResponse(response);

      return {
        success: true,
        data: result.data || [],
      };
    } catch (error) {
      console.error("Error fetching department stats:", error);
      return {
        success: false,
        data: [],
      };
    }
  },

  getMonthlyCollections: async () => {
    try {
      // CHANGE THIS TOO if it exists
      const response = await fetch(
        `${API_BASE_URL}/dashboard/monthly-collections`,
        {
          headers: getAuthHeaders(),
        },
      );

      console.log("🔍 Fetching monthly collections");

      const result = await handleResponse(response);

      return {
        success: true,
        data: result.data || [],
      };
    } catch (error) {
      console.error("Error fetching monthly collections:", error);
      return {
        success: false,
        data: [],
      };
    }
  },

  getRecentTransactions: async () => {
    try {
      // Check if this endpoint exists
      const response = await fetch(
        `${API_BASE_URL}/dashboard/recent-transactions`,
        {
          headers: getAuthHeaders(),
        },
      );

      console.log("🔍 Fetching recent transactions");

      const result = await handleResponse(response);

      return {
        success: true,
        data: result.data || [],
      };
    } catch (error) {
      console.error("Error fetching recent transactions:", error);
      return {
        success: false,
        data: [],
      };
    }
  },

  // User management endpoints
  getUsers: async () => {
    try {
      const response = await fetch(`${API_BASE_URL}/admin/users`, {
        headers: getAuthHeaders(),
      });
      const result = await handleResponse(response);

      return {
        success: true,
        data: normalizeIds(result.data || result.docs || result),
      };
    } catch (error) {
      console.error("❌ Error fetching users:", error);
      throw error;
    }
  },

  createUser: async (user: CreateUserPayload) => {
    console.log("Creating user with data:", user);

    try {
      const response = await fetch(`${API_BASE_URL}/auth/register`, {
        method: "POST",
        headers: getAuthHeaders(),
        body: JSON.stringify({
          username: user.username,
          password: user.password,
          email: user.email,
          fullName: user.name,
          role: user.role,
        }),
      });

      const result = await handleResponse(response);

      return {
        success: true,
        data: normalizeId(result.data || result),
      };
    } catch (error) {
      console.error("❌ Error creating user:", error);
      throw error;
    }
  },

  updateUser: async (id: string, user: Partial<User>) => {
    try {
      const response = await fetch(`${API_BASE_URL}/admin/users/${id}`, {
        method: "PUT",
        headers: getAuthHeaders(),
        body: JSON.stringify(user),
      });

      const result = await handleResponse(response);

      return {
        success: true,
        data: normalizeId(result.data || result),
      };
    } catch (error) {
      console.error("❌ Error updating user:", error);
      throw error;
    }
  },

  deleteUser: async (id: string) => {
    try {
      const response = await fetch(`${API_BASE_URL}/admin/users/${id}`, {
        method: "DELETE",
        headers: getAuthHeaders(),
      });

      const result = await handleResponse(response);

      return {
        success: true,
        data: result,
      };
    } catch (error) {
      console.error("❌ Error deleting user:", error);
      throw error;
    }
  },


};

export default api;
