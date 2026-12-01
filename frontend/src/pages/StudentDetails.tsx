import React from "react";
import { useNavigate, useParams } from "react-router-dom";
import { ArrowLeft, CreditCard, Edit } from "lucide-react";
import Header from "@/components/layout/Header";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { useStudent } from "@/hooks/useStudents";
import StatusBadge from "@/components/shared/StatusBadge";
import { useAuth } from "@/contexts/AuthContext";

const StudentDetails: React.FC = () => {
  const { hasRole } = useAuth();

  const canCollectFee = hasRole(["admin", "staff", "accountant"]);
  const canEditStudent = hasRole(["admin", "staff"]);

  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();

  const { data, isLoading, isError } = useStudent(id!);

  // ✅ SAME pattern as StudentEditForm
  const student = data?.data?.student;

  if (isLoading) {
    return (
      <div className="page-container">
        <Header title="Student Details" subtitle="Loading..." />
        <div className="content-container flex justify-center">
          <div className="animate-spin h-10 w-10 border-b-2 border-primary rounded-full" />
        </div>
      </div>
    );
  }

  if (isError || !student) {
    return (
      <div className="page-container">
        <Header title="Student Details" subtitle="Error" />
        <div className="content-container text-destructive">
          Failed to load student details.
        </div>
        <Button variant="ghost" onClick={() => navigate("/students")}>
          <ArrowLeft className="w-4 h-4 mr-2" />
          Back
        </Button>
      </div>
    );
  }

  const formatCurrency = (value: number) =>
    new Intl.NumberFormat("en-IN", {
      style: "currency",
      currency: "INR",
      maximumFractionDigits: 0,
    }).format(value);

  return (
    <div className="page-container">
      <Header
        title="Student Details"
        subtitle={`${student.name} (${student.registerNo})`}
      />

      <div className="content-container space-y-6 animate-fade-in">
        {/* Actions */}
        <div className="flex items-center justify-between">
          <Button variant="ghost" onClick={() => navigate(-1)}>
            <ArrowLeft className="w-4 h-4 mr-2" />
            Back
          </Button>

          <div className="flex items-center gap-3">
            {canCollectFee && (
              <Button
                onClick={() => navigate(`/fee-payment?studentId=${student.id}`)}
              >
                <CreditCard className="w-4 h-4 mr-2" />
                Collect Fee
              </Button>
            )}

            {canEditStudent && (
              <Button
                variant="outline"
                onClick={(e) => {
                  e.stopPropagation();
                  navigate(`/students/${student.id}/edit`);
                }}
              >
                <Edit className="w-4 h-4 mr-2" />
                Edit
              </Button>
            )}
          </div>
        </div>

        {/* Personal Info */}
        <Card>
          <CardHeader>
            <CardTitle>Personal Information</CardTitle>
          </CardHeader>
          <CardContent className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <Info label="Full Name" value={student.name} />
            <Info label="Email" value={student.email} />
            <Info label="Phone" value={student.phone} />
            <Info label="Address" value={student.address} />
          </CardContent>
        </Card>

        {/* Academic Info */}
        <Card>
          <CardHeader>
            <CardTitle>Academic Information</CardTitle>
          </CardHeader>
          <CardContent className="grid grid-cols-1 md:grid-cols-3 gap-4">
            <Info label="Roll No" value={student.rollNo} />
            <Info label="USN" value={student.registerNo} />
            <Info label="Department" value={student.department} />
            <Info
              label="Year / Semester"
              value={`${student.year} / ${student.semester}`}
            />
            <div>
              <p className="text-sm text-muted-foreground">Status</p>
              <StatusBadge status={student.status} />
            </div>
          </CardContent>
        </Card>

        {/* Fee Info */}
        <Card>
          <CardHeader>
            <CardTitle>Fee Information</CardTitle>
          </CardHeader>
          <CardContent className="grid grid-cols-1 md:grid-cols-4 gap-4">
            <Info
              label="Total Fees"
              value={formatCurrency(student.totalFees)}
            />
            <Info label="Paid Fees" value={formatCurrency(student.paidFees)} />
            <Info label="Due Fees" value={formatCurrency(student.dueFees)} />
            <Info
              label="Advance Fees"
              value={formatCurrency(student.advanceFees)}
            />
          </CardContent>
        </Card>
      </div>
    </div>
  );
};

const Info = ({ label, value }: { label: string; value: any }) => (
  <div>
    <p className="text-sm text-muted-foreground">{label}</p>
    <p className="font-medium">{value}</p>
  </div>
);

export default StudentDetails;
