import React, { useState } from "react";
import { useNavigate } from "react-router-dom";
import {
  AlertCircle,
  TrendingUp,
  CreditCard,
  Mail,
  Filter,
} from "lucide-react";
import Header from "@/components/layout/Header";
import DataTable from "@/components/shared/DataTable";
import StatusBadge from "@/components/shared/StatusBadge";
import { Button } from "@/components/ui/button";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Student } from "@/types";
import { useAuth } from "@/contexts/AuthContext";
import { useToast } from "@/hooks/use-toast";
import { useQuery } from "@tanstack/react-query";
import api from "@/services/api";

const DueStudents: React.FC = () => {
  const navigate = useNavigate();
  const { hasRole } = useAuth();
  const { toast } = useToast();

  const [departmentFilter, setDepartmentFilter] = useState<string>("all");
  const [activeTab, setActiveTab] = useState("due");

  const canCollectFees = hasRole(["admin", "staff", "accountant"]);
  const canViewDuePage = hasRole(["admin", "accountant"]);

  const { data: dueData, isLoading: dueLoading } = useQuery({
    queryKey: ["dueStudents", departmentFilter],
    queryFn: () =>
      api.getDueStudents(
        departmentFilter === "all" ? undefined : departmentFilter,
      ),
    enabled: canViewDuePage,
    retry: false,
  });

  const { data: advanceData, isLoading: advanceLoading } = useQuery({
    queryKey: ["advanceStudents", departmentFilter],
    queryFn: () =>
      api.getAdvanceStudents(
        departmentFilter === "all" ? undefined : departmentFilter,
      ),
    enabled: canViewDuePage,
    retry: false,
  });

  const dueStudents = dueData?.data || [];
  const advanceStudents = advanceData?.data || [];

  const formatCurrency = (value: number) => {
    return new Intl.NumberFormat("en-IN", {
      style: "currency",
      currency: "INR",
      maximumFractionDigits: 0,
    }).format(value);
  };

  const totalDue = dueStudents.reduce((sum, s) => sum + s.dueFees, 0);
  const totalAdvance = advanceStudents.reduce(
    (sum, s) => sum + s.advanceFees,
    0,
  );

  const handleSendReminder = (student: Student) => {
    toast({
      title: "Feature coming Soon",
      description:
        "Email payment reminders will be available in a future update.",
    });
  };

  const dueColumns = [
    {
      key: "registerNo",
      header: "Reg. No",
      render: (student: Student) => (
        <span className="font-mono font-medium text-sm">
          {student.registerNo}
        </span>
      ),
    },
    {
      key: "name",
      header: "Name",
      render: (student: Student) => (
        <div>
          <p className="font-medium">{student.name}</p>
          <p className="text-xs text-muted-foreground">{student.phone}</p>
        </div>
      ),
    },
    {
      key: "department",
      header: "Dept",
    },
    {
      key: "year",
      header: "Year",
    },
    {
      key: "totalFees",
      header: "Total Fees",
      render: (student: Student) => formatCurrency(student.totalFees),
    },
    {
      key: "paidFees",
      header: "Paid",
      render: (student: Student) => (
        <span className="text-success">{formatCurrency(student.paidFees)}</span>
      ),
    },
    {
      key: "dueFees",
      header: "Due Amount",
      render: (student: Student) => (
        <span className="font-semibold text-destructive">
          {formatCurrency(student.dueFees)}
        </span>
      ),
    },
    {
      key: "actions",
      header: "Actions",
      render: (student: Student) => (
        <div className="flex items-center gap-2">
          {canCollectFees && (
            <Button
              variant="outline"
              size="sm"
              onClick={(e) => {
                e.stopPropagation();
                navigate(`/fee-payment?studentId=${student.id}`);
              }}
            >
              <CreditCard className="w-4 h-4 mr-1" />
              Collect
            </Button>
          )}
          <Button
            variant="ghost"
            size="sm"
            onClick={(e) => {
              e.stopPropagation();
              handleSendReminder(student);
            }}
          >
            <Mail className="w-4 h-4" />
          </Button>
        </div>
      ),
    },
  ];

  const advanceColumns = [
    {
      key: "rollNo",
      header: "Roll No",
      render: (student: Student) => (
        <span className="font-medium">{student.rollNo}</span>
      ),
    },
    {
      key: "name",
      header: "Name",
      render: (student: Student) => (
        <div>
          <p className="font-medium">{student.name}</p>
          <p className="text-xs text-muted-foreground">{student.email}</p>
        </div>
      ),
    },
    {
      key: "department",
      header: "Dept",
    },
    {
      key: "year",
      header: "Year",
    },
    {
      key: "totalFees",
      header: "Total Fees",
      render: (student: Student) => formatCurrency(student.totalFees),
    },
    {
      key: "paidFees",
      header: "Paid",
      render: (student: Student) => formatCurrency(student.paidFees),
    },
    {
      key: "advanceFees",
      header: "Advance Amount",
      render: (student: Student) => (
        <span className="font-semibold text-accent">
          {formatCurrency(student.advanceFees)}
        </span>
      ),
    },
  ];

  if (!canViewDuePage) {
    return (
      <div className="page-container">
        <Header title="Access Denied" subtitle="Unauthorized" />
        <div className="content-container text-center text-muted-foreground">
          You are not authorized to view due or advance students.
        </div>
      </div>
    );
  }

  if (dueLoading || advanceLoading) {
    return (
      <div className="page-container">
        <Header title="Due & Advance Students" subtitle="Loading..." />
        <div className="content-container flex items-center justify-center">
          <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-primary" />
        </div>
      </div>
    );
  }

  return (
    <div className="page-container">
      <Header
        title="Due & Advance Students"
        subtitle="Track students with pending dues or advance payments"
      />

      <div className="content-container space-y-4 animate-fade-in">
        {/* Summary Stats */}
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <div className="stat-card border-l-4 border-l-destructive">
            <div className="flex items-center gap-3">
              <div className="p-2.5 rounded-lg bg-destructive/10">
                <AlertCircle className="w-5 h-5 text-destructive" />
              </div>
              <div>
                <p className="text-sm text-muted-foreground">
                  Total Due Amount
                </p>
                <p className="text-2xl font-semibold text-destructive">
                  {formatCurrency(totalDue)}
                </p>
                <p className="text-xs text-muted-foreground">
                  {dueStudents.length} students with dues
                </p>
              </div>
            </div>
          </div>

          <div className="stat-card border-l-4 border-l-accent">
            <div className="flex items-center gap-3">
              <div className="p-2.5 rounded-lg bg-accent/10">
                <TrendingUp className="w-5 h-5 text-accent" />
              </div>
              <div>
                <p className="text-sm text-muted-foreground">
                  Total Advance Amount
                </p>
                <p className="text-2xl font-semibold text-accent">
                  {formatCurrency(totalAdvance)}
                </p>
                <p className="text-xs text-muted-foreground">
                  {advanceStudents.length} students with advance
                </p>
              </div>
            </div>
          </div>
        </div>

        {/* Filters */}
        <div className="flex items-center gap-3">
          <Filter className="w-4 h-4 text-muted-foreground" />
          <Select value={departmentFilter} onValueChange={setDepartmentFilter}>
            <SelectTrigger className="w-40">
              <SelectValue placeholder="Department" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="all">All Departments</SelectItem>
              <SelectItem value="CSE">CSE</SelectItem>
              <SelectItem value="ECE">ECE</SelectItem>
              <SelectItem value="ME">ME</SelectItem>
              <SelectItem value="CIVIL">CIVIL</SelectItem>
              <SelectItem value="EEE">EEE</SelectItem>
            </SelectContent>
          </Select>
        </div>

        {/* Tabs */}
        <Tabs value={activeTab} onValueChange={setActiveTab}>
          <TabsList>
            <TabsTrigger value="due" className="gap-2">
              <AlertCircle className="w-4 h-4" />
              Due Students ({dueStudents.length})
            </TabsTrigger>
            <TabsTrigger value="advance" className="gap-2">
              <TrendingUp className="w-4 h-4" />
              Advance Students ({advanceStudents.length})
            </TabsTrigger>
          </TabsList>

          <TabsContent value="due" className="mt-4">
            <DataTable
              data={dueStudents}
              columns={dueColumns}
              searchPlaceholder="Search by name or roll no..."
              searchKeys={["name", "rollNo", "email"]}
              pageSize={5}
              onRowClick={(student) => navigate(`/students/${student.id}`)}
            />
          </TabsContent>

          <TabsContent value="advance" className="mt-4">
            <DataTable
              data={advanceStudents}
              columns={advanceColumns}
              searchPlaceholder="Search by name or roll no..."
              searchKeys={["name", "rollNo", "email"]}
              pageSize={5}
              onRowClick={(student) => navigate(`/students/${student.id}`)}
            />
          </TabsContent>
        </Tabs>
      </div>
    </div>
  );
};

export default DueStudents;
