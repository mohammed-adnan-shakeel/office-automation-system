import React, { useState, useEffect } from "react";
import { useNavigate, useParams } from "react-router-dom";
import { ArrowLeft, Save } from "lucide-react";
import Header from "@/components/layout/Header";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Student, Department, StudentStatus, CreateStudentDto } from "@/types";
import { useToast } from "@/hooks/use-toast";
import {
  useStudent,
  useCreateStudent,
  useUpdateStudent,
} from "@/hooks/useStudents";

interface FormData {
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

const StudentForm: React.FC = () => {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const { toast } = useToast();
  const isEditing = Boolean(id);

  const { data: studentData, isLoading: studentLoading } = useStudent(id || "");
  const createStudentMutation = useCreateStudent();
  const updateStudentMutation = useUpdateStudent();

  const [formData, setFormData] = useState<FormData>({
    name: "",
    rollNo: "",
    registerNo: "",
    department: "CSE",
    year: 1,
    semester: 1,
    email: "",
    phone: "",
    address: "",
    totalFees: 0,
    status: "active",
  });

  const [isSubmitting, setIsSubmitting] = useState(false);

  useEffect(() => {
    if (!isEditing) return;
    if (!studentData?.data) return;

    const student = studentData.data;

    setFormData({
      name: student.name ?? "",
      rollNo: student.rollNo ?? "",
      registerNo: student.registerNo ?? "",
      department: student.department ?? "CSE",
      year: student.year ?? 1,
      semester: student.semester ?? 1,
      email: student.email ?? "",
      phone: student.phone ?? "",
      address: student.address ?? "",
      totalFees: student.totalFees ?? 0,
      status: student.status ?? "active",
    });
  }, [isEditing, studentData]);

  const handleChange = (field: keyof FormData, value: string | number) => {
    setFormData((prev) => ({ ...prev, [field]: value }));
  };

  const validateForm = (): boolean => {
    if (!formData.name.trim()) {
      toast({
        title: "Validation Error",
        description: "Please enter student name",
        variant: "destructive",
      });
      return false;
    }

    if (!formData.rollNo.trim()) {
      toast({
        title: "Validation Error",
        description: "Please enter roll number",
        variant: "destructive",
      });
      return false;
    }

    if (!formData.registerNo.trim()) {
      toast({
        title: "Validation Error",
        description: "Please enter register number",
        variant: "destructive",
      });
      return false;
    }

    if (!formData.email.trim() || !/^\S+@\S+\.\S+$/.test(formData.email)) {
      toast({
        title: "Validation Error",
        description: "Please enter a valid email address",
        variant: "destructive",
      });
      return false;
    }

    if (!formData.phone.trim() || formData.phone.length < 10) {
      toast({
        title: "Validation Error",
        description: "Please enter a valid phone number",
        variant: "destructive",
      });
      return false;
    }

    if (!formData.totalFees || formData.totalFees <= 0) {
      toast({
        title: "Validation Error",
        description: "Please enter a valid total fee amount",
        variant: "destructive",
      });
      return false;
    }

    return true;
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();

    if (!validateForm()) {
      return;
    }

    setIsSubmitting(true);

    try {
      if (isEditing && id) {
        // Update student
        await updateStudentMutation.mutateAsync({
          id,
          student: formData,
        });
      } else {
        // Create new student
        const studentDto: CreateStudentDto = {
          name: formData.name,
          rollNo: formData.rollNo,
          registerNo: formData.registerNo,
          department: formData.department,
          year: formData.year,
          semester: formData.semester,
          email: formData.email,
          phone: formData.phone,
          address: formData.address,
          totalFees: formData.totalFees,
          status: formData.status,
        };

        await createStudentMutation.mutateAsync(studentDto);
      }

      navigate("/students");
    } catch (error: any) {
      toast({
        title: "Error",
        description:
          error.message ||
          `Failed to ${isEditing ? "update" : "create"} student`,
        variant: "destructive",
      });
    } finally {
      setIsSubmitting(false);
    }
  };

  if (studentLoading && isEditing) {
    return (
      <div className="page-container">
        <Header title="Edit Student" subtitle="Loading student data..." />
        <div className="content-container flex items-center justify-center">
          <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-primary" />
        </div>
      </div>
    );
  }

  return (
    <div className="page-container">
      <Header
        title={isEditing ? "Edit Student" : "Add New Student"}
        subtitle={
          isEditing ? `Update student information` : "Enter student details"
        }
      />

      <div className="content-container animate-fade-in">
        <Button
          variant="ghost"
          onClick={() => navigate("/students")}
          className="mb-4"
        >
          <ArrowLeft className="w-4 h-4 mr-2" />
          Back to Students
        </Button>

        <form onSubmit={handleSubmit}>
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
            {/* Personal Information */}
            <Card>
              <CardHeader>
                <CardTitle>Personal Information</CardTitle>
              </CardHeader>
              <CardContent className="space-y-4">
                <div className="space-y-2">
                  <Label htmlFor="name">Full Name *</Label>
                  <Input
                    id="name"
                    value={formData.name}
                    onChange={(e) => handleChange("name", e.target.value)}
                    placeholder="Enter student name"
                    required
                    disabled={isSubmitting}
                  />
                </div>

                <div className="grid grid-cols-2 gap-4">
                  <div className="space-y-2">
                    <Label htmlFor="rollNo">Roll Number *</Label>
                    <Input
                      id="rollNo"
                      value={formData.rollNo}
                      onChange={(e) => handleChange("rollNo", e.target.value)}
                      placeholder="Enter roll number"
                      required
                      disabled={isSubmitting}
                    />
                  </div>
                  <div className="space-y-2">
                    <Label htmlFor="registerNo">USN *</Label>
                    <Input
                      id="registerNo"
                      value={formData.registerNo}
                      onChange={(e) =>
                        handleChange("registerNo", e.target.value)
                      }
                      placeholder="Enter USN"
                      required
                      disabled={isSubmitting}
                    />
                  </div>
                </div>

                <div className="space-y-2">
                  <Label htmlFor="email">Email Address *</Label>
                  <Input
                    id="email"
                    type="email"
                    value={formData.email}
                    onChange={(e) => handleChange("email", e.target.value)}
                    placeholder="Enter email address"
                    required
                    disabled={isSubmitting}
                  />
                </div>

                <div className="space-y-2">
                  <Label htmlFor="phone">Phone Number *</Label>
                  <Input
                    id="phone"
                    value={formData.phone}
                    onChange={(e) => handleChange("phone", e.target.value)}
                    placeholder="Enter phone number"
                    required
                    disabled={isSubmitting}
                  />
                </div>

                <div className="space-y-2">
                  <Label htmlFor="address">Address</Label>
                  <Textarea
                    id="address"
                    value={formData.address}
                    onChange={(e) => handleChange("address", e.target.value)}
                    placeholder="Enter full address"
                    rows={3}
                    disabled={isSubmitting}
                  />
                </div>
              </CardContent>
            </Card>

            {/* Academic & Fee Information */}
            <Card>
              <CardHeader>
                <CardTitle>Academic & Fee Information</CardTitle>
              </CardHeader>
              <CardContent className="space-y-4">
                <div className="space-y-2">
                  <Label htmlFor="department">Department *</Label>
                  <Select
                    value={formData.department}
                    onValueChange={(value) =>
                      handleChange("department", value as Department)
                    }
                    disabled={isSubmitting}
                  >
                    <SelectTrigger>
                      <SelectValue placeholder="Select department" />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="CSE">
                        Computer Science & Engineering
                      </SelectItem>
                      <SelectItem value="ECE">
                        Electronics & Communication
                      </SelectItem>
                      <SelectItem value="ME">Mechanical Engineering</SelectItem>
                      <SelectItem value="CIVIL">Civil Engineering</SelectItem>
                      <SelectItem value="EEE">
                        Electrical & Electronics
                      </SelectItem>
                    </SelectContent>
                  </Select>
                </div>

                <div className="grid grid-cols-2 gap-4">
                  <div className="space-y-2">
                    <Label htmlFor="year">Year *</Label>
                    <Select
                      value={String(formData.year)}
                      onValueChange={(value) =>
                        handleChange("year", parseInt(value))
                      }
                      disabled={isSubmitting}
                    >
                      <SelectTrigger>
                        <SelectValue placeholder="Select year" />
                      </SelectTrigger>
                      <SelectContent>
                        <SelectItem value="1">1st Year</SelectItem>
                        <SelectItem value="2">2nd Year</SelectItem>
                        <SelectItem value="3">3rd Year</SelectItem>
                        <SelectItem value="4">4th Year</SelectItem>
                      </SelectContent>
                    </Select>
                  </div>
                  <div className="space-y-2">
                    <Label htmlFor="semester">Semester *</Label>
                    <Select
                      value={String(formData.semester)}
                      onValueChange={(value) =>
                        handleChange("semester", parseInt(value))
                      }
                      disabled={isSubmitting}
                    >
                      <SelectTrigger>
                        <SelectValue placeholder="Select semester" />
                      </SelectTrigger>
                      <SelectContent>
                        {[1, 2, 3, 4, 5, 6, 7, 8].map((sem) => (
                          <SelectItem key={sem} value={String(sem)}>
                            Semester {sem}
                          </SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                  </div>
                </div>

                <div className="space-y-2">
                  <Label htmlFor="totalFees">Total Fees (₹) *</Label>
                  <Input
                    id="totalFees"
                    type="number"
                    value={formData.totalFees === 0 ? "" : formData.totalFees}
                    onChange={(e) => {
                      const val = e.target.value;
                      handleChange(
                        "totalFees",
                        val === "" ? "" : parseInt(val),
                      );
                    }}
                    placeholder="Enter total fees"
                    required
                    min={0}
                    disabled={isSubmitting}
                  />
                </div>

                <div className="space-y-2">
                  <Label htmlFor="status">Status *</Label>
                  <Select
                    value={formData.status}
                    onValueChange={(value) =>
                      handleChange("status", value as StudentStatus)
                    }
                    disabled={isSubmitting}
                  >
                    <SelectTrigger>
                      <SelectValue placeholder="Select status" />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="active">Active</SelectItem>
                      <SelectItem value="inactive">Inactive</SelectItem>
                    </SelectContent>
                  </Select>
                </div>

                <div className="pt-4">
                  <Button
                    type="submit"
                    className="w-full"
                    disabled={isSubmitting}
                  >
                    {isSubmitting ? (
                      <div className="animate-spin rounded-full h-5 w-5 border-b-2 border-primary-foreground" />
                    ) : (
                      <>
                        <Save className="w-4 h-4 mr-2" />
                        {isEditing ? "Update Student" : "Add Student"}
                      </>
                    )}
                  </Button>
                </div>
              </CardContent>
            </Card>
          </div>
        </form>
      </div>
    </div>
  );
};

export default StudentForm;
