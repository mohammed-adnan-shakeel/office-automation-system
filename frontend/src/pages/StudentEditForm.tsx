import React, { useEffect, useState } from "react";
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
import { useToast } from "@/hooks/use-toast";
import { useStudent, useUpdateStudent } from "@/hooks/useStudents";
import { Department, StudentStatus } from "@/types";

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

const StudentEditForm: React.FC = () => {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const { toast } = useToast();

  const { data, isLoading } = useStudent(id!);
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

  // ✅ Populate form AFTER API response
  useEffect(() => {
    const student = data?.data?.student;
    if (!student) return;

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
  }, [data]);

  const handleChange = (key: keyof FormData, value: string | number) => {
    setFormData(prev => ({ ...prev, [key]: value }));
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();

    try {
      await updateStudentMutation.mutateAsync({
        id: id!,
        student: formData,
      });

      toast({ title: "Student updated successfully" });
      navigate("/students");
    } catch (err: any) {
      toast({
        title: "Update failed",
        description: err.message,
        variant: "destructive",
      });
    }
  };

  if (isLoading) {
    return (
      <div className="page-container">
        <Header title="Edit Student" subtitle="Loading student data..." />
        <div className="content-container flex justify-center">
          <div className="animate-spin h-10 w-10 border-b-2 border-primary rounded-full" />
        </div>
      </div>
    );
  }

  return (
    <div className="page-container">
      <Header title="Edit Student" subtitle="Update student details" />

      <div className="content-container">
        <Button variant="ghost" onClick={() => navigate(-1)} className="mb-4">
          <ArrowLeft className="w-4 h-4 mr-2" />
          Back
        </Button>

        <form onSubmit={handleSubmit}>
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">

            {/* Personal */}
            <Card>
              <CardHeader>
                <CardTitle>Personal Information</CardTitle>
              </CardHeader>
              <CardContent className="space-y-4">
                <div>
                  <Label>Full Name</Label>
                  <Input value={formData.name} onChange={e => handleChange("name", e.target.value)} />
                </div>

                <div className="grid grid-cols-2 gap-4">
                  <div>
                    <Label>Roll No</Label>
                    <Input value={formData.rollNo} onChange={e => handleChange("rollNo", e.target.value)} />
                  </div>
                  <div>
                    <Label>USN</Label>
                    <Input value={formData.registerNo} onChange={e => handleChange("registerNo", e.target.value)} />
                  </div>
                </div>

                <div>
                  <Label>Email</Label>
                  <Input value={formData.email} onChange={e => handleChange("email", e.target.value)} />
                </div>

                <div>
                  <Label>Phone</Label>
                  <Input value={formData.phone} onChange={e => handleChange("phone", e.target.value)} />
                </div>

                <div>
                  <Label>Address</Label>
                  <Textarea value={formData.address} onChange={e => handleChange("address", e.target.value)} />
                </div>
              </CardContent>
            </Card>

            {/* Academic */}
            <Card>
              <CardHeader>
                <CardTitle>Academic Information</CardTitle>
              </CardHeader>
              <CardContent className="space-y-4">
                <div>
                  <Label>Department</Label>
                  <Select value={formData.department} onValueChange={v => handleChange("department", v as Department)}>
                    <SelectTrigger><SelectValue /></SelectTrigger>
                    <SelectContent>
                      <SelectItem value="CSE">CSE</SelectItem>
                      <SelectItem value="ECE">ECE</SelectItem>
                      <SelectItem value="ME">ME</SelectItem>
                      <SelectItem value="CIVIL">CIVIL</SelectItem>
                      <SelectItem value="EEE">EEE</SelectItem>
                    </SelectContent>
                  </Select>
                </div>

                <div className="grid grid-cols-2 gap-4">
                  <div>
                    <Label>Year</Label>
                    <Select value={String(formData.year)} onValueChange={v => handleChange("year", Number(v))}>
                      <SelectTrigger><SelectValue /></SelectTrigger>
                      <SelectContent>
                        {[1,2,3,4].map(y => <SelectItem key={y} value={String(y)}>{y}</SelectItem>)}
                      </SelectContent>
                    </Select>
                  </div>

                  <div>
                    <Label>Semester</Label>
                    <Select value={String(formData.semester)} onValueChange={v => handleChange("semester", Number(v))}>
                      <SelectTrigger><SelectValue /></SelectTrigger>
                      <SelectContent>
                        {[1,2,3,4,5,6,7,8].map(s => (
                          <SelectItem key={s} value={String(s)}>Sem {s}</SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                  </div>
                </div>

                <div>
                  <Label>Total Fees</Label>
                  <Input type="number" value={formData.totalFees} onChange={e => handleChange("totalFees", Number(e.target.value))} />
                </div>

                <div>
                  <Label>Status</Label>
                  <Select value={formData.status} onValueChange={v => handleChange("status", v as StudentStatus)}>
                    <SelectTrigger><SelectValue /></SelectTrigger>
                    <SelectContent>
                      <SelectItem value="active">Active</SelectItem>
                      <SelectItem value="inactive">Inactive</SelectItem>
                    </SelectContent>
                  </Select>
                </div>

                <Button type="submit" className="w-full">
                  <Save className="w-4 h-4 mr-2" />
                  Update Student
                </Button>
              </CardContent>
            </Card>

          </div>
        </form>
      </div>
    </div>
  );
};

export default StudentEditForm;
