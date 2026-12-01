// src/pages/Reports.tsx
import React, { useEffect, useState, useMemo } from "react";
import {
  Download,
  FileText,
  Users,
  IndianRupee,
  AlertCircle,
  TrendingUp,
  RefreshCw,
} from "lucide-react";
import {
  BarChart,
  Bar,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  ResponsiveContainer,
  LineChart,
  Line,
  PieChart,
  Pie,
  Cell,
} from "recharts";
import Header from "@/components/layout/Header";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { useToast } from "@/hooks/use-toast";
import api from "@/services/api";
import { Skeleton } from "@/components/ui/skeleton";

// Define types locally since they might not be imported correctly
interface DashboardStats {
  totalStudents: number;
  activeStudents: number;
  totalFeesCollected: number;
  totalDueAmount: number;
  totalAdvanceAmount: number;
  studentsWithDues: number;
  studentsWithAdvance: number;
}

interface DepartmentStat {
  department: string;
  totalStudents: number;
  feesCollected: number;
  dueAmount: number;
}

interface MonthlyCollection {
  month: string;
  amount: number;
}

interface FeeTransaction {
  id: string;
  amount: number;
  paymentMethod: string;
  name?: string;
  studentName?: string;
  registerNo?: string;
  department?: string;
  createdAt: string;
  collectedBy?: string;
  receiptNo?: string;
  rollNo?: string;
  academicYear?: string;
  semester?: number;
  remarks?: string;
}

interface Student {
  id: string;
  name: string;
  registerNo: string;
  department: string;
  year: number;
  semester: number;
  email: string;
  phone: string;
  address: string;
  totalFees: number;
  paidFees: number;
  dueFees: number;
  advanceFees: number;
  status: string;
}

const Reports: React.FC = () => {
  const { toast } = useToast();

  // State for API data
  const [dashboardStats, setDashboardStats] = useState<DashboardStats | null>(
    null,
  );
  const [departmentStats, setDepartmentStats] = useState<DepartmentStat[]>([]);
  const [monthlyCollections, setMonthlyCollections] = useState<
    MonthlyCollection[]
  >([]);
  const [transactions, setTransactions] = useState<FeeTransaction[]>([]);
  const [students, setStudents] = useState<Student[]>([]);

  // Loading states
  const [isLoading, setIsLoading] = useState({
    dashboard: true,
    departments: true,
    monthly: true,
    transactions: true,
    students: true,
  });

  const formatCurrency = (value: number) => {
    return new Intl.NumberFormat("en-IN", {
      style: "currency",
      currency: "INR",
      maximumFractionDigits: 0,
      minimumFractionDigits: 0,
    }).format(value);
  };

  const COLORS = [
    "hsl(217, 91%, 60%)", // blue
    "hsl(142, 71%, 55%)", // green
    "hsl(38, 92%, 60%)", // amber
    "hsl(280, 65%, 70%)", // purple
    "hsl(0, 84%, 70%)", // red
    "hsl(173, 80%, 50%)", // cyan
  ];

  // Fetch all data on component mount
  useEffect(() => {
    const fetchAllStudents = async () => {
      const res = await api.getStudents({ page: 1, limit: 100000 });
      return res.data?.docs || res.data || [];
    };

    const fetchAllTransactions = async () => {
      const res = await api.getTransactions({ page: 1, limit: 100000 });
      return res.data?.docs || res.data || [];
    };

    const fetchAllData = async () => {
      try {
        console.log("Fetching report data...");

        // Fetch dashboard stats
        try {
          const response = await api.getDashboardStats();
          console.log("Dashboard stats response:", response);
          // Handle both response.data and direct response
          const data = response.data || response;
          setDashboardStats({
            totalStudents: data.totalStudents || 0,
            activeStudents: data.activeStudents || 0,
            totalFeesCollected: data.totalFeesCollected || data.totalFees || 0,
            totalDueAmount: data.totalDueAmount || data.totalDue || 0,
            totalAdvanceAmount:
              data.totalAdvanceAmount || data.totalAdvance || 0,
            studentsWithDues:
              data.studentsWithDues || (data.totalDue > 0 ? 1 : 0),
            studentsWithAdvance:
              data.studentsWithAdvance ?? (data.totalAdvance > 0 ? 1 : 0),
          });
          setIsLoading((prev) => ({ ...prev, dashboard: false }));
        } catch (error) {
          console.error("Failed to fetch dashboard stats:", error);
          setIsLoading((prev) => ({ ...prev, dashboard: false }));
        }

        // Fetch department stats
        try {
          const response = await api.getDepartmentStats();
          console.log("Department stats response:", response);
          const data = response.data || response;
          // Handle both array response and object with array
          const statsArray = Array.isArray(data)
            ? data
            : data.departments || [];
          const formattedStats = statsArray.map((item: any) => ({
            department: item.department || item._id || "Unknown",
            totalStudents: item.totalStudents || item.count || 0,
            feesCollected:
              item.totalFeesCollected ??
              item.feesCollected ??
              item.totalPaid ??
              item.fees ??
              0,
            dueAmount: item.dueAmount || item.totalDue || 0,
          }));
          setDepartmentStats(formattedStats);
          setIsLoading((prev) => ({ ...prev, departments: false }));
        } catch (error) {
          console.error("Failed to fetch department stats:", error);
          setIsLoading((prev) => ({ ...prev, departments: false }));
        }

        // Fetch monthly collections
        try {
          const response = await api.getMonthlyCollections();
          console.log("Monthly collections response:", response);
          const data = response.data || response;
          const collectionsArray = Array.isArray(data)
            ? data
            : data.monthlyCollection || [];
          const formattedCollections = collectionsArray.map((item: any) => ({
            month: item.month
              ? item.month
              : item._id
                ? `${item._id.month}/${item._id.year}`
                : "Unknown",
            amount: item.amount ?? item.total ?? 0,
          }));

          setMonthlyCollections(formattedCollections);
          setIsLoading((prev) => ({ ...prev, monthly: false }));
        } catch (error) {
          console.error("Failed to fetch monthly collections:", error);
          setIsLoading((prev) => ({ ...prev, monthly: false }));
        }

        // Fetch transactions - FIXED VERSION
        try {
          const response = await api.getTransactions({ limit: 100 });
          console.log("Transactions response:", response);
          const data = response.data || response;
          const transactionsArray = data.docs || data.data || data;

          console.log("🔍 Raw transactions array:", transactionsArray);

          const normalizedTransactions = Array.isArray(transactionsArray)
            ? transactionsArray.map((t: any) => ({
                id: t._id || t.id,
                amount: t.amount,
                paymentMethod: t.paymentMode || t.paymentMethod || "cash",
                name: t.studentName || t.name || t.student?.name || "Unknown", // FIXED: Use studentName from API
                studentName: t.studentName || t.student?.name || "Unknown", // Keep for reference
                registerNo: t.registerNo || t.student?.registerNo || "N/A", // FIXED: registerNo is at top level
                department: t.department || t.student?.department || "N/A", // FIXED: department is at top level
                createdAt: t.createdAt || t.paymentDate || new Date(),
                collectedBy:
                  t.collectedBy || t.collectedByFull?.fullName || "System",
                receiptNo: t.receiptNo || t.receiptNumber || "N/A",
                rollNo: t.rollNo || t.student?.rollNo || "N/A",
                academicYear: t.academicYear || "N/A",
                semester: t.semester || "N/A",
                remarks: t.remarks || "",
              }))
            : [];

          console.log("✅ Normalized transactions:", normalizedTransactions);
          setTransactions(normalizedTransactions);
          setIsLoading((prev) => ({ ...prev, transactions: false }));
        } catch (error) {
          console.error("Failed to fetch transactions:", error);
          setIsLoading((prev) => ({ ...prev, transactions: false }));
        }

        // Fetch students
        try {
          const response = await api.getStudents({ page: 1, limit: 100000 });
          console.log("Students response:", response);
          const data = response.data || response;
          const studentsArray = data.docs || data.data || data;
          setStudents(Array.isArray(studentsArray) ? studentsArray : []);
          setIsLoading((prev) => ({ ...prev, students: false }));
        } catch (error) {
          console.error("Failed to fetch students:", error);
          setIsLoading((prev) => ({ ...prev, students: false }));
        }
      } catch (error: any) {
        console.error("Error in fetchAllData:", error);
        toast({
          title: "Error Loading Data",
          description:
            error.message || "Failed to fetch report data. Please try again.",
          variant: "destructive",
        });
      }
    };

    fetchAllData();
  }, [toast]);

  const handleExportReport = async (reportName: string) => {
    try {
      // Check if there's data to export
      let hasData = false;
      let csvContent = "";

      if (reportName === "Monthly Collection Report") {
        if (!monthlyCollections || monthlyCollections.length === 0) {
          toast({
            title: "No Data Available",
            description: "No monthly collection data to export.",
            variant: "destructive",
          });
          return;
        }
        hasData = true;
        csvContent = "Month,Amount (₹)\n";
        monthlyCollections.forEach((item) => {
          // Extract month and year properly
          const [month, year] = item.month.split("/");
          const monthNames = [
            "Jan",
            "Feb",
            "Mar",
            "Apr",
            "May",
            "Jun",
            "Jul",
            "Aug",
            "Sep",
            "Oct",
            "Nov",
            "Dec",
          ];
          const monthName = monthNames[parseInt(month) - 1] || month;
          csvContent += `${monthName},${item.amount}\n`;
        });
      } else if (reportName === "Department Report") {
        if (!departmentStats || departmentStats.length === 0) {
          toast({
            title: "No Data Available",
            description: "No department data to export.",
            variant: "destructive",
          });
          return;
        }
        hasData = true;
        csvContent =
          "Department,Total Students,Fees Collected (₹),Due Amount (₹),Collection Rate\n";
        departmentStats.forEach((item) => {
          const collectionRate =
            item.totalStudents > 0
              ? (
                  (item.feesCollected / (item.feesCollected + item.dueAmount)) *
                  100
                ).toFixed(2)
              : "0.00";
          csvContent += `"${item.department}",${item.totalStudents},${item.feesCollected},${item.dueAmount},${collectionRate}%\n`;
        });
      } else if (reportName === "Complete Fee Collection Report") {
        if (!transactions || transactions.length === 0) {
          toast({
            title: "No Data Available",
            description: "No transaction data to export.",
            variant: "destructive",
          });
          return;
        }
        hasData = true;
        csvContent =
          "Date,Transaction ID,Student Name,Register No,Department,Amount (₹),Payment Method,Collected By\n";

        console.log("📤 Exporting Complete Fee Collection Report");
        console.log("📊 First transaction data:", transactions[0]);

        transactions.forEach((item: any) => {
          const date = new Date(item.createdAt).toLocaleDateString("en-IN", {
            day: "2-digit",
            month: "2-digit",
            year: "numeric",
          });

          // FIXED: Use the correct property names from normalized data
          const studentName = item.name || item.studentName || "N/A";
          const registerNo = item.registerNo || "N/A";
          const department = item.department || "N/A";

          csvContent += `${date},${item.id || "N/A"},"${studentName}","${registerNo}","${department}",${item.amount},"${item.paymentMethod || "N/A"}","${item.collectedBy || "System"}"\n`;
        });

        console.log(
          "📄 Generated CSV content preview:",
          csvContent.substring(0, 500),
        );
      } else if (reportName === "Students with Dues Report") {
        if (!students || students.length === 0) {
          toast({
            title: "No Data Available",
            description: "No student data to export.",
            variant: "destructive",
          });
          return;
        }
        const studentsWithDues = students.filter(
          (student) => student.dueFees > 0,
        );
        if (studentsWithDues.length === 0) {
          toast({
            title: "No Students with Dues",
            description: "There are no students with outstanding dues.",
            variant: "destructive",
          });
          return;
        }
        hasData = true;
        csvContent =
          "Register No,Student Name,Department,Year,Semester,Total Fees (₹),Paid Fees (₹),Due Fees (₹),Advance Fees (₹),Email,Phone,Status\n";
        studentsWithDues.forEach((student) => {
          csvContent += `"${student.registerNo}","${student.name}","${student.department}",${student.year},${student.semester},${student.totalFees},${student.paidFees},${student.dueFees},${student.advanceFees},"${student.email}","${student.phone}","${student.status}"\n`;
        });
      } else if (reportName === "Students with Advance Report") {
        if (!students || students.length === 0) {
          toast({
            title: "No Data Available",
            description: "No student data to export.",
            variant: "destructive",
          });
          return;
        }
        const studentsWithAdvance = students.filter(
          (student) => student.advanceFees > 0,
        );
        if (studentsWithAdvance.length === 0) {
          toast({
            title: "No Students with Advance",
            description: "There are no students with advance payments.",
            variant: "destructive",
          });
          return;
        }
        hasData = true;
        csvContent =
          "Register No,Student Name,Department,Year,Semester,Total Fees (₹),Paid Fees (₹),Due Fees (₹),Advance Fees (₹),Email,Phone,Status\n";
        studentsWithAdvance.forEach((student) => {
          csvContent += `"${student.registerNo}","${student.name}","${student.department}",${student.year},${student.semester},${student.totalFees},${student.paidFees},${student.dueFees},${student.advanceFees},"${student.email}","${student.phone}","${student.status}"\n`;
        });
      } else if (reportName === "Payment Methods Report") {
        if (!paymentMethodData || paymentMethodData.length === 0) {
          toast({
            title: "No Data Available",
            description: "No payment method data to export.",
            variant: "destructive",
          });
          return;
        }
        hasData = true;
        csvContent = "Payment Method,Transaction Count,Percentage\n";
        const totalTransactions = paymentMethodData.reduce(
          (sum, item) => sum + item.value,
          0,
        );
        paymentMethodData.forEach((item) => {
          const percentage =
            totalTransactions > 0
              ? ((item.value / totalTransactions) * 100).toFixed(2)
              : "0.00";
          csvContent += `"${item.name}",${item.value},${percentage}%\n`;
        });
      } else if (reportName === "Year-wise Report") {
        if (!yearWiseData || yearWiseData.length === 0) {
          toast({
            title: "No Data Available",
            description: "No year-wise data to export.",
            variant: "destructive",
          });
          return;
        }
        hasData = true;
        csvContent = "Year,Student Count,Percentage\n";
        const totalStudents = yearWiseData.reduce(
          (sum, item) => sum + item.students,
          0,
        );
        yearWiseData.forEach((item) => {
          const percentage =
            totalStudents > 0
              ? ((item.students / totalStudents) * 100).toFixed(2)
              : "0.00";
          csvContent += `"${item.year}",${item.students},${percentage}%\n`;
        });
      } else {
        toast({
          title: "Report Type Not Found",
          description: `Export for "${reportName}" is not implemented.`,
          variant: "destructive",
        });
        return;
      }

      if (!hasData || !csvContent) {
        toast({
          title: "Export Failed",
          description: "No data available to export.",
          variant: "destructive",
        });
        return;
      }

      toast({
        title: "Generating Report",
        description: `${reportName} is being generated...`,
      });

      // Create a blob and trigger download
      const blob = new Blob([csvContent], { type: "text/csv;charset=utf-8;" });
      const url = URL.createObjectURL(blob);
      const link = document.createElement("a");
      link.href = url;
      const dateStr = new Date().toISOString().split("T")[0];
      link.setAttribute(
        "download",
        `${reportName.replace(/\s+/g, "-")}-${dateStr}.csv`,
      );
      document.body.appendChild(link);
      link.click();
      document.body.removeChild(link);
      URL.revokeObjectURL(url);

      toast({
        title: "Report Ready",
        description: `${reportName} has been downloaded successfully.`,
      });
    } catch (error) {
      console.error("Export error:", error);
      toast({
        title: "Export Failed",
        description: "Failed to generate report. Please try again.",
        variant: "destructive",
      });
    }
  };

  // Enhanced export function for Complete Fee Collection Report
  const handleExportCompleteReport = async () => {
    try {
      toast({
        title: "Generating Report",
        description: "Fetching latest transaction data...",
      });

      // Fetch raw data directly from API endpoint
      const API_BASE_URL =
        import.meta.env.VITE_API_BASE_URL || "http://localhost:3000/api";
      const token = localStorage.getItem("token");

      const response = await fetch(
        `${API_BASE_URL}/fees/transactions?limit=1000`,
        {
          headers: {
            "Content-Type": "application/json",
            ...(token ? { Authorization: `Bearer ${token}` } : {}),
          },
        },
      );

      if (!response.ok) {
        throw new Error(`API error: ${response.status}`);
      }

      const result = await response.json();
      const transactionsArray = result.data || result.docs || [];

      if (transactionsArray.length === 0) {
        toast({
          title: "No Data Available",
          description: "No transaction data to export.",
          variant: "destructive",
        });
        return;
      }

      console.log("📤 Raw transaction data for export:", transactionsArray[0]);

      let csvContent =
        "Date,Receipt No,Student Name,Register No,Department,Roll No,Amount (₹),Payment Method,Collected By,Academic Year,Semester,Remarks\n";

      transactionsArray.forEach((txn: any) => {
        const date = new Date(
          txn.createdAt || txn.paymentDate,
        ).toLocaleDateString("en-IN", {
          day: "2-digit",
          month: "2-digit",
          year: "numeric",
        });

        // Use raw API response structure - all fields at top level
        csvContent += `${date},"${txn.receiptNo || txn.receiptNumber || "N/A"}","${txn.studentName || txn.student?.name || "N/A"}","${txn.registerNo || txn.student?.registerNo || "N/A"}","${txn.department || txn.student?.department || "N/A"}","${txn.rollNo || txn.student?.rollNo || "N/A"}",${txn.amount},"${txn.paymentMode || txn.paymentMethod || "N/A"}","${txn.collectedBy?.fullName || txn.collectedBy || "System"}","${txn.academicYear || "N/A"}","${txn.semester || "N/A"}","${txn.remarks || ""}"\n`;
      });

      // Download CSV
      const blob = new Blob([csvContent], { type: "text/csv;charset=utf-8;" });
      const url = URL.createObjectURL(blob);
      const link = document.createElement("a");
      link.href = url;
      const dateStr = new Date().toISOString().split("T")[0];
      link.setAttribute(
        "download",
        `Complete-Fee-Collection-Report-${dateStr}.csv`,
      );
      document.body.appendChild(link);
      link.click();
      document.body.removeChild(link);
      URL.revokeObjectURL(url);

      toast({
        title: "Report Ready",
        description: `Exported ${transactionsArray.length} transactions successfully.`,
      });
    } catch (error) {
      console.error("Export failed:", error);
      toast({
        title: "Export Failed",
        description: "Failed to generate report. Please try again.",
        variant: "destructive",
      });
    }
  };

  // Payment method distribution
  const paymentMethodData = useMemo(() => {
    if (!transactions || transactions.length === 0) return [];

    const methodCounts: Record<string, number> = {};

    transactions.forEach((txn) => {
      const method = txn.paymentMethod || "unknown";
      methodCounts[method] = (methodCounts[method] || 0) + 1;
    });

    return Object.entries(methodCounts).map(([method, count]) => ({
      name: method.charAt(0).toUpperCase() + method.slice(1),
      value: count,
    }));
  }, [transactions]);

  // Year-wise student distribution
  const yearWiseData = useMemo(() => {
    if (!students || students.length === 0) return [];

    const yearCounts: Record<number, number> = {};

    students.forEach((student) => {
      const year = student.year || 1;
      yearCounts[year] = (yearCounts[year] || 0) + 1;
    });

    return Object.entries(yearCounts).map(([year, count]) => ({
      year: `${year}${year === "1" ? "st" : year === "2" ? "nd" : year === "3" ? "rd" : "th"} Year`,
      students: count,
    }));
  }, [students]);

  // Format department names for better display
  const formattedDepartmentData = useMemo(() => {
    if (!departmentStats || departmentStats.length === 0) return [];

    return departmentStats.map((dept) => ({
      ...dept,
      shortName:
        dept.department && dept.department.length > 10
          ? `${dept.department.substring(0, 10)}...`
          : dept.department || "Unknown",
    }));
  }, [departmentStats]);

  // Custom tooltip for better formatting
  const CustomTooltip = ({ active, payload, label }: any) => {
    if (active && payload && payload.length) {
      return (
        <div className="bg-white dark:bg-gray-800 p-3 border border-gray-200 dark:border-gray-700 rounded-lg shadow-lg">
          <p className="font-semibold text-gray-900 dark:text-white mb-1">
            {label}
          </p>
          {payload.map((item: any, index: number) => (
            <p key={index} className="text-sm" style={{ color: item.color }}>
              {item.dataKey === "amount" || item.dataKey === "feesCollected"
                ? formatCurrency(item.value)
                : `${item.dataKey}: ${item.value}`}
            </p>
          ))}
        </div>
      );
    }
    return null;
  };

  // Check if any data is still loading
  const isLoadingOverall = Object.values(isLoading).some((value) => value);

  // Loading skeleton
  if (isLoadingOverall) {
    return (
      <div className="page-container">
        <Header
          title="Reports"
          subtitle="Analytics and reports for office management"
        />
        <div className="content-container space-y-6">
          {/* Stats Skeleton */}
          <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
            {[1, 2, 3, 4].map((i) => (
              <Card key={i}>
                <CardContent className="pt-6">
                  <div className="flex items-center gap-3">
                    <Skeleton className="w-10 h-10 rounded-lg" />
                    <div className="space-y-2">
                      <Skeleton className="h-4 w-20" />
                      <Skeleton className="h-6 w-16" />
                    </div>
                  </div>
                </CardContent>
              </Card>
            ))}
          </div>

          {/* Charts Skeleton */}
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
            {[1, 2].map((i) => (
              <Card key={i}>
                <CardHeader>
                  <Skeleton className="h-6 w-40" />
                </CardHeader>
                <CardContent>
                  <Skeleton className="h-72 w-full" />
                </CardContent>
              </Card>
            ))}
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
            {[3, 4].map((i) => (
              <Card key={i}>
                <CardHeader>
                  <Skeleton className="h-6 w-40" />
                </CardHeader>
                <CardContent>
                  <Skeleton className="h-72 w-full" />
                </CardContent>
              </Card>
            ))}
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="page-container">
      <Header
        title="Reports & Analytics"
        subtitle="Real-time reports and visual analytics"
      />

      <div className="content-container space-y-6 animate-fade-in">
        {/* Summary Stats */}
        <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
          <Card className="hover:shadow-md transition-shadow">
            <CardContent className="pt-6">
              <div className="flex items-center gap-3">
                <div className="p-2 rounded-lg bg-blue-100 dark:bg-blue-900/20">
                  <Users className="w-5 h-5 text-blue-600 dark:text-blue-400" />
                </div>
                <div>
                  <p className="text-sm text-gray-500 dark:text-gray-400">
                    Total Students
                  </p>
                  <p className="text-xl font-bold text-gray-900 dark:text-white">
                    {dashboardStats?.totalStudents?.toLocaleString() || "0"}
                  </p>
                </div>
              </div>
            </CardContent>
          </Card>

          <Card className="hover:shadow-md transition-shadow">
            <CardContent className="pt-6">
              <div className="flex items-center gap-3">
                <div className="p-2 rounded-lg bg-green-100 dark:bg-green-900/20">
                  <IndianRupee className="w-5 h-5 text-green-600 dark:text-green-400" />
                </div>
                <div>
                  <p className="text-sm text-gray-500 dark:text-gray-400">
                    Fees Collected
                  </p>
                  <p className="text-xl font-bold text-gray-900 dark:text-white">
                    {formatCurrency(dashboardStats?.totalFeesCollected || 0)}
                  </p>
                </div>
              </div>
            </CardContent>
          </Card>

          <Card className="hover:shadow-md transition-shadow">
            <CardContent className="pt-6">
              <div className="flex items-center gap-3">
                <div className="p-2 rounded-lg bg-red-100 dark:bg-red-900/20">
                  <AlertCircle className="w-5 h-5 text-red-600 dark:text-red-400" />
                </div>
                <div>
                  <p className="text-sm text-gray-500 dark:text-gray-400">
                    Due Amount
                  </p>
                  <p className="text-xl font-bold text-gray-900 dark:text-white">
                    {formatCurrency(dashboardStats?.totalDueAmount || 0)}
                  </p>
                </div>
              </div>
            </CardContent>
          </Card>

          <Card className="hover:shadow-md transition-shadow">
            <CardContent className="pt-6">
              <div className="flex items-center gap-3">
                <div className="p-2 rounded-lg bg-purple-100 dark:bg-purple-900/20">
                  <TrendingUp className="w-5 h-5 text-purple-600 dark:text-purple-400" />
                </div>
                <div>
                  <p className="text-sm text-gray-500 dark:text-gray-400">
                    Advance Amount
                  </p>
                  <p className="text-xl font-bold text-gray-900 dark:text-white">
                    {formatCurrency(dashboardStats?.totalAdvanceAmount || 0)}
                  </p>
                </div>
              </div>
            </CardContent>
          </Card>
        </div>

        {/* Charts Row 1 */}
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          {/* Monthly Collection Trend */}
          <Card className="hover:shadow-md transition-shadow">
            <CardHeader className="flex flex-row items-center justify-between">
              <CardTitle className="text-lg font-semibold">
                Monthly Collection Trend
              </CardTitle>
              <Button
                variant="outline"
                size="sm"
                onClick={() => handleExportReport("Monthly Collection Report")}
                className="h-8 gap-1"
                disabled={monthlyCollections.length === 0}
              >
                <Download className="w-3 h-3" />
                <span className="text-xs">Export</span>
              </Button>
            </CardHeader>
            <CardContent>
              <div className="h-72">
                {monthlyCollections.length > 0 ? (
                  <ResponsiveContainer width="100%" height="100%">
                    <LineChart
                      data={monthlyCollections}
                      margin={{ top: 10, right: 30, left: 0, bottom: 0 }}
                    >
                      <CartesianGrid
                        strokeDasharray="3 3"
                        stroke="#e5e7eb"
                        strokeOpacity={0.5}
                      />
                      <XAxis
                        dataKey="month"
                        tick={{ fill: "#6b7280", fontSize: 12 }}
                        axisLine={{ stroke: "#e5e7eb" }}
                      />
                      <YAxis
                        tick={{ fill: "#6b7280", fontSize: 12 }}
                        tickFormatter={(value) => {
                          if (value >= 10000000)
                            return `₹${(value / 10000000).toFixed(1)}Cr`;
                          if (value >= 100000)
                            return `₹${(value / 100000).toFixed(1)}L`;
                          if (value >= 1000)
                            return `₹${(value / 1000).toFixed(0)}k`;
                          return `₹${value}`;
                        }}
                        axisLine={{ stroke: "#e5e7eb" }}
                      />
                      <Tooltip content={<CustomTooltip />} />
                      <Line
                        type="monotone"
                        dataKey="amount"
                        stroke="#3b82f6"
                        strokeWidth={3}
                        dot={{ r: 4, fill: "#3b82f6" }}
                        activeDot={{
                          r: 6,
                          fill: "#3b82f6",
                          stroke: "#fff",
                          strokeWidth: 2,
                        }}
                      />
                    </LineChart>
                  </ResponsiveContainer>
                ) : (
                  <div className="h-full flex items-center justify-center text-gray-500">
                    No monthly collection data available
                  </div>
                )}
              </div>
            </CardContent>
          </Card>

          {/* Payment Method Distribution */}
          <Card className="hover:shadow-md transition-shadow">
            <CardHeader className="flex flex-row items-center justify-between">
              <CardTitle className="text-lg font-semibold">
                Payment Methods
              </CardTitle>
              <Button
                variant="outline"
                size="sm"
                onClick={() => handleExportReport("Payment Methods Report")}
                className="h-8 gap-1"
                disabled={paymentMethodData.length === 0}
              >
                <Download className="w-3 h-3" />
                <span className="text-xs">Export</span>
              </Button>
            </CardHeader>
            <CardContent>
              <div className="h-72">
                {paymentMethodData.length > 0 ? (
                  <ResponsiveContainer width="100%" height="100%">
                    <PieChart>
                      <Pie
                        data={paymentMethodData}
                        cx="50%"
                        cy="50%"
                        labelLine={true}
                        label={(entry) => `${entry.name}: ${entry.value}`}
                        outerRadius={90}
                        innerRadius={40}
                        paddingAngle={2}
                        dataKey="value"
                      >
                        {paymentMethodData.map((entry, index) => (
                          <Cell
                            key={`cell-${index}`}
                            fill={COLORS[index % COLORS.length]}
                            stroke="#fff"
                            strokeWidth={2}
                          />
                        ))}
                      </Pie>
                      <Tooltip
                        formatter={(value: number) => [
                          `${value} transactions`,
                          "Count",
                        ]}
                        contentStyle={{
                          backgroundColor: "white",
                          border: "1px solid #e5e7eb",
                          borderRadius: "8px",
                          boxShadow: "0 4px 6px -1px rgba(0, 0, 0, 0.1)",
                        }}
                      />
                    </PieChart>
                  </ResponsiveContainer>
                ) : (
                  <div className="h-full flex items-center justify-center text-gray-500">
                    No payment data available
                  </div>
                )}
              </div>
            </CardContent>
          </Card>
        </div>

        {/* Charts Row 2 */}
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          {/* Department-wise Stats */}
          <Card className="hover:shadow-md transition-shadow">
            <CardHeader className="flex flex-row items-center justify-between">
              <CardTitle className="text-lg font-semibold">
                Department-wise Collection
              </CardTitle>
              <Button
                variant="outline"
                size="sm"
                onClick={() => handleExportReport("Department Report")}
                className="h-8 gap-1"
                disabled={formattedDepartmentData.length === 0}
              >
                <Download className="w-3 h-3" />
                <span className="text-xs">Export</span>
              </Button>
            </CardHeader>
            <CardContent>
              <div className="h-72">
                {formattedDepartmentData.length > 0 ? (
                  <ResponsiveContainer width="100%" height="100%">
                    <BarChart
                      data={formattedDepartmentData}
                      layout="vertical"
                      margin={{ top: 5, right: 30, left: 100, bottom: 5 }}
                    >
                      <CartesianGrid
                        strokeDasharray="3 3"
                        stroke="#e5e7eb"
                        strokeOpacity={0.5}
                        horizontal={false}
                      />
                      <XAxis
                        type="number"
                        tick={{ fill: "#6b7280", fontSize: 12 }}
                        tickFormatter={(value) => {
                          if (value >= 10000000)
                            return `₹${(value / 10000000).toFixed(1)}Cr`;
                          if (value >= 100000)
                            return `₹${(value / 100000).toFixed(1)}L`;
                          return `₹${value}`;
                        }}
                        axisLine={{ stroke: "#e5e7eb" }}
                      />
                      <YAxis
                        type="category"
                        dataKey="shortName"
                        tick={{
                          fill: "#374151",
                          fontSize: 12,
                          fontWeight: 500,
                        }}
                        axisLine={{ stroke: "#e5e7eb" }}
                        width={100}
                      />
                      <Tooltip
                        formatter={(value: number) => [
                          formatCurrency(value),
                          "Fees Collected",
                        ]}
                        contentStyle={{
                          backgroundColor: "white",
                          border: "1px solid #e5e7eb",
                          borderRadius: "8px",
                          boxShadow: "0 4px 6px -1px rgba(0, 0, 0, 0.1)",
                        }}
                        labelFormatter={(label) => {
                          const fullDept =
                            departmentStats.find(
                              (d) =>
                                d.department &&
                                d.department.startsWith(
                                  label.replace("...", ""),
                                ),
                            )?.department || label;
                          return fullDept;
                        }}
                      />
                      <Bar
                        dataKey="feesCollected"
                        fill="#3b82f6"
                        radius={[0, 4, 4, 0]}
                        barSize={30}
                      />
                    </BarChart>
                  </ResponsiveContainer>
                ) : (
                  <div className="h-full flex items-center justify-center text-gray-500">
                    No department data available
                  </div>
                )}
              </div>
            </CardContent>
          </Card>

          {/* Year-wise Students */}
          <Card className="hover:shadow-md transition-shadow">
            <CardHeader className="flex flex-row items-center justify-between">
              <CardTitle className="text-lg font-semibold">
                Year-wise Students
              </CardTitle>
              <Button
                variant="outline"
                size="sm"
                onClick={() => handleExportReport("Year-wise Report")}
                className="h-8 gap-1"
                disabled={yearWiseData.length === 0}
              >
                <Download className="w-3 h-3" />
                <span className="text-xs">Export</span>
              </Button>
            </CardHeader>
            <CardContent>
              <div className="h-72">
                {yearWiseData.length > 0 ? (
                  <ResponsiveContainer width="100%" height="100%">
                    <BarChart
                      data={yearWiseData}
                      margin={{ top: 10, right: 30, left: 0, bottom: 0 }}
                    >
                      <CartesianGrid
                        strokeDasharray="3 3"
                        stroke="#e5e7eb"
                        strokeOpacity={0.5}
                      />
                      <XAxis
                        dataKey="year"
                        tick={{ fill: "#6b7280", fontSize: 12 }}
                        axisLine={{ stroke: "#e5e7eb" }}
                      />
                      <YAxis
                        tick={{ fill: "#6b7280", fontSize: 12 }}
                        axisLine={{ stroke: "#e5e7eb" }}
                      />
                      <Tooltip
                        contentStyle={{
                          backgroundColor: "white",
                          border: "1px solid #e5e7eb",
                          borderRadius: "8px",
                          boxShadow: "0 4px 6px -1px rgba(0, 0, 0, 0.1)",
                        }}
                      />
                      <Bar
                        dataKey="students"
                        fill="#8b5cf6"
                        radius={[4, 4, 0, 0]}
                        barSize={40}
                      />
                    </BarChart>
                  </ResponsiveContainer>
                ) : (
                  <div className="h-full flex items-center justify-center text-gray-500">
                    No student data available
                  </div>
                )}
              </div>
            </CardContent>
          </Card>
        </div>

        {/* Quick Reports */}
        <Card className="hover:shadow-md transition-shadow">
          <CardHeader>
            <CardTitle className="text-lg font-semibold">
              Quick Reports
            </CardTitle>
          </CardHeader>
          <CardContent>
            <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
              <Button
                variant="outline"
                className="h-auto py-6 flex flex-col gap-2 hover:bg-red-50 hover:border-red-200 transition-colors"
                onClick={() => handleExportReport("Students with Dues Report")}
                disabled={!dashboardStats?.studentsWithDues}
              >
                <AlertCircle className="w-8 h-8 text-red-500" />
                <span className="font-medium text-gray-900">
                  Students with Dues
                </span>
                <span className="text-xs text-gray-500">
                  {dashboardStats?.studentsWithDues?.toLocaleString() || "0"}{" "}
                  students
                </span>
              </Button>

              <Button
                variant="outline"
                className="h-auto py-6 flex flex-col gap-2 hover:bg-purple-50 hover:border-purple-200 transition-colors"
                onClick={() =>
                  handleExportReport("Students with Advance Report")
                }
                disabled={!dashboardStats?.studentsWithAdvance}
              >
                <TrendingUp className="w-8 h-8 text-purple-500" />
                <span className="font-medium text-gray-900">
                  Students with Advance
                </span>
                <span className="text-xs text-gray-500">
                  {dashboardStats?.studentsWithAdvance?.toLocaleString() || "0"}{" "}
                  students
                </span>
              </Button>

              <Button
                variant="outline"
                className="h-auto py-6 flex flex-col gap-2 hover:bg-blue-50 hover:border-blue-200 transition-colors"
                onClick={handleExportCompleteReport} // Use the new enhanced function
                disabled={transactions.length === 0}
              >
                <FileText className="w-8 h-8 text-blue-500" />
                <span className="font-medium text-gray-900">
                  Complete Report
                </span>
                <span className="text-xs text-gray-500">
                  All transactions with full details
                </span>
              </Button>
            </div>
          </CardContent>
        </Card>

        {/* Refresh Button */}
        <div className="flex justify-end">
          <Button
            variant="outline"
            onClick={async () => {
              // Reset loading states
              setIsLoading({
                dashboard: true,
                departments: true,
                monthly: true,
                transactions: true,
                students: true,
              });

              // Refetch all data
              try {
                const [stats, depts, monthly, trans, studs] = await Promise.all(
                  [
                    api.getDashboardStats(),
                    api.getDepartmentStats(),
                    api.getMonthlyCollections(),
                    api.getTransactions({ limit: 100 }),
                    api.getStudents({ page: 1, limit: 100000 }),
                  ],
                );

                // Process dashboard stats
                const statsData = stats.data || stats;
                setDashboardStats({
                  totalStudents: statsData.totalStudents || 0,
                  activeStudents: statsData.activeStudents || 0,
                  totalFeesCollected:
                    statsData.totalFeesCollected || statsData.totalFees || 0,
                  totalDueAmount:
                    statsData.totalDueAmount || statsData.totalDue || 0,
                  totalAdvanceAmount:
                    statsData.totalAdvanceAmount || statsData.totalAdvance || 0,
                  studentsWithDues: statsData.studentsWithDues || 0,
                  studentsWithAdvance: statsData.studentsWithAdvance || 0,
                });

                // Process department stats
                const deptData = depts.data || depts;
                const deptStatsArray = Array.isArray(deptData)
                  ? deptData
                  : deptData.departments || [];
                const formattedDeptStats = deptStatsArray.map((item: any) => ({
                  department: item.department || item._id || "Unknown",
                  totalStudents: item.totalStudents || item.count || 0,
                  feesCollected:
                    item.feesCollected || item.totalPaid || item.fees || 0,
                  dueAmount: item.dueAmount || item.totalDue || 0,
                }));
                setDepartmentStats(formattedDeptStats);

                // Process monthly collections
                const monthlyData = monthly.data || monthly;
                const monthlyArray = Array.isArray(monthlyData)
                  ? monthlyData
                  : monthlyData.monthlyCollection || [];
                const formattedMonthly = monthlyArray.map((item: any) => ({
                  month:
                    item.month ||
                    `${item._id?.month}/${item._id?.year}` ||
                    "Unknown",
                  amount: item.amount || item.total || 0,
                }));
                setMonthlyCollections(formattedMonthly);

                // Process transactions - FIXED VERSION
                const transData = trans.data || trans;
                const transArray = Array.isArray(transData) ? transData : [];

                const normalized = transArray.map((t: any) => ({
                  id: t._id || t.id,
                  amount: t.amount,
                  paymentMethod: t.paymentMode || t.paymentMethod || "cash",
                  name: t.studentName || t.name || t.student?.name || "Unknown",
                  studentName: t.studentName || t.student?.name || "Unknown",
                  registerNo: t.registerNo || t.student?.registerNo || "N/A",
                  department: t.department || t.student?.department || "N/A",
                  createdAt: t.createdAt || t.paymentDate || new Date(),
                  collectedBy:
                    t.collectedBy || t.collectedByFull?.fullName || "System",
                  receiptNo: t.receiptNo || t.receiptNumber || "N/A",
                  rollNo: t.rollNo || t.student?.rollNo || "N/A",
                }));

                setTransactions(normalized);

                // Process students
                const studsData = studs.data || studs;
                const studsArray = Array.isArray(studsData) ? studsData : [];
                setStudents(studsArray);

                setIsLoading({
                  dashboard: false,
                  departments: false,
                  monthly: false,
                  transactions: false,
                  students: false,
                });

                toast({
                  title: "Data Refreshed",
                  description: "Report data has been updated.",
                });
              } catch (error) {
                console.error("Refresh failed:", error);
                toast({
                  title: "Refresh Failed",
                  description: "Failed to refresh data.",
                  variant: "destructive",
                });
                setIsLoading({
                  dashboard: false,
                  departments: false,
                  monthly: false,
                  transactions: false,
                  students: false,
                });
              }
            }}
            className="gap-2"
          >
            <RefreshCw className="w-4 h-4" />
            Refresh Data
          </Button>
        </div>
      </div>
    </div>
  );
};

export default Reports;
