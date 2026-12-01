// src/pages/Refund.tsx
import { useAuth } from "@/contexts/AuthContext";
import { Navigate } from "react-router-dom";
import React, { useState, useEffect } from "react";
import { ArrowLeft, IndianRupee, AlertCircle, RefreshCw } from "lucide-react";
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
import { useNavigate } from "react-router-dom";
import api from "@/services/api";

const Refund: React.FC = () => {
  const { user } = useAuth();

  // Redirect if user doesn't have permission
  if (!user || !["admin", "accountant"].includes(user.role)) {
    return <Navigate to="/dashboard" replace />;
  }

  const { toast } = useToast();
  const navigate = useNavigate();

  const [studentId, setStudentId] = useState("");
  const [amount, setAmount] = useState("");
  const [paymentMode, setPaymentMode] = useState("cash");
  const [remarks, setRemarks] = useState("");
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [student, setStudent] = useState<any>(null);
  const [isLoading, setIsLoading] = useState(false);

  const formatCurrency = (value: number) => {
    return new Intl.NumberFormat("en-IN", {
      style: "currency",
      currency: "INR",
      maximumFractionDigits: 0,
    }).format(value);
  };

  const handleSearchStudent = async () => {
    if (!studentId.trim()) {
      toast({
        title: "Error",
        description: "Please enter a student ID or Register No",
        variant: "destructive",
      });
      return;
    }

    setIsLoading(true);
    try {
      const response = await api.getStudent(studentId);
      if (response.success && response.data?.student) {
        setStudent(response.data.student);

        if (response.data.student.advanceFees <= 0) {
          toast({
            title: "No Advance Available",
            description:
              "This student has no advance amount available for refund",
            variant: "destructive",
          });
        }
      } else {
        toast({
          title: "Student Not Found",
          description: "No student found with the provided ID",
          variant: "destructive",
        });
      }
    } catch (error) {
      toast({
        title: "Error",
        description: "Failed to fetch student details",
        variant: "destructive",
      });
    } finally {
      setIsLoading(false);
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();

    if (!student || !amount || parseFloat(amount) <= 0) {
      toast({
        title: "Error",
        description: "Please select a student and enter a valid amount",
        variant: "destructive",
      });
      return;
    }

    if (parseFloat(amount) > student.advanceFees) {
      toast({
        title: "Insufficient Advance",
        description: `Maximum refundable amount is ${formatCurrency(student.advanceFees)}`,
        variant: "destructive",
      });
      return;
    }

    setIsSubmitting(true);

    try {
      const refundData = {
        studentId: student.id,
        amount: parseFloat(amount),
        paymentMode,
        remarks: remarks || "Refund processed",
      };

      const response = await api.processRefund(refundData);

      if (response.success) {
        // ✅ AUTO-DOWNLOAD REFUND RECEIPT (COLLEGE STANDARD)
        try {
          const refundTxnId = response.data._id || response.data.id;

          const pdfBlob = await api.generatePESReceipt(refundTxnId);

          const url = window.URL.createObjectURL(pdfBlob);
          const link = document.createElement("a");

          link.href = url;
          link.download = `Refund-Receipt-${refundTxnId}.pdf`;
          document.body.appendChild(link);
          link.click();

          document.body.removeChild(link);
          window.URL.revokeObjectURL(url);
        } catch (err) {
          console.error("Refund receipt download failed:", err);
        }

        toast({
          title: "Refund Processed",
          description: `${formatCurrency(parseFloat(amount))} refunded to ${student.name}`,
        });

        // Reset form
        setStudent(null);
        setAmount("");
        setRemarks("");
        setStudentId("");

        navigate("/transactions");
      }
    } catch (error: any) {
      toast({
        title: "Error",
        description: error.message || "Failed to process refund",
        variant: "destructive",
      });
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <div className="page-container">
      <Header
        title="Process Refund"
        subtitle="Refund advance payments to students"
      />

      <div className="content-container animate-fade-in">
        <Button variant="ghost" onClick={() => navigate(-1)} className="mb-4">
          <ArrowLeft className="w-4 h-4 mr-2" />
          Back
        </Button>

        <Card className="max-w-2xl mx-auto">
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <IndianRupee className="w-5 h-5" />
              Process Refund
            </CardTitle>
          </CardHeader>
          <CardContent>
            <form onSubmit={handleSubmit} className="space-y-6">
              {/* Student Search */}
              <div className="space-y-2">
                <Label>Search Student</Label>
                <div className="flex gap-2">
                  <Input
                    value={studentId}
                    onChange={(e) => setStudentId(e.target.value)}
                    placeholder="Enter Student ID or Register No"
                    disabled={isSubmitting}
                  />
                  <Button
                    type="button"
                    onClick={handleSearchStudent}
                    disabled={isLoading || isSubmitting}
                  >
                    {isLoading ? (
                      <RefreshCw className="w-4 h-4 mr-2 animate-spin" />
                    ) : null}
                    Search
                  </Button>
                </div>
              </div>

              {/* Student Info */}
              {student && (
                <Card className="bg-blue-50 border-blue-200">
                  <CardContent className="pt-6">
                    <div className="flex items-start justify-between">
                      <div>
                        <h4 className="font-semibold text-lg">
                          {student.name}
                        </h4>
                        <div className="space-y-1 mt-2">
                          <p className="text-sm">
                            <span className="font-medium">Reg No:</span>{" "}
                            {student.registerNo}
                          </p>
                          <p className="text-sm">
                            <span className="font-medium">Department:</span>{" "}
                            {student.department}
                          </p>
                          <p className="text-sm">
                            <span className="font-medium">
                              Current Advance:
                            </span>{" "}
                            <span className="font-bold text-blue-600">
                              {formatCurrency(student.advanceFees)}
                            </span>
                          </p>
                        </div>
                      </div>
                      <AlertCircle className="w-8 h-8 text-blue-500" />
                    </div>
                  </CardContent>
                </Card>
              )}

              {/* Refund Details */}
              {student && (
                <>
                  <div className="grid grid-cols-2 gap-4">
                    <div className="space-y-2">
                      <Label htmlFor="amount">Refund Amount (₹) *</Label>
                      <Input
                        id="amount"
                        type="number"
                        value={amount}
                        onChange={(e) => {
                          const value = e.target.value;
                          if (value === "" || parseFloat(value) >= 0) {
                            setAmount(value);
                          }
                        }}
                        placeholder="Enter refund amount"
                        min="1"
                        max={student.advanceFees}
                        required
                        disabled={isSubmitting}
                      />
                      <p className="text-xs text-gray-500">
                        Maximum: {formatCurrency(student.advanceFees)}
                      </p>
                    </div>

                    <div className="space-y-2">
                      <Label htmlFor="paymentMode">Payment Mode *</Label>
                      <Select
                        value={paymentMode}
                        onValueChange={setPaymentMode}
                        disabled={isSubmitting}
                      >
                        <SelectTrigger>
                          <SelectValue placeholder="Select method" />
                        </SelectTrigger>
                        <SelectContent>
                          <SelectItem value="cash">Cash</SelectItem>
                          <SelectItem value="cheque">Cheque</SelectItem>
                          <SelectItem value="online">
                            Online Transfer
                          </SelectItem>
                        </SelectContent>
                      </Select>
                    </div>
                  </div>

                  <div className="space-y-2">
                    <Label htmlFor="remarks">Remarks</Label>
                    <Textarea
                      id="remarks"
                      value={remarks}
                      onChange={(e) => setRemarks(e.target.value)}
                      placeholder="Reason for refund..."
                      rows={3}
                      disabled={isSubmitting}
                    />
                  </div>

                  <Button
                    type="submit"
                    className="w-full"
                    variant="destructive"
                    disabled={
                      isSubmitting || !amount || parseFloat(amount) <= 0
                    }
                  >
                    {isSubmitting ? (
                      <>
                        <RefreshCw className="w-4 h-4 mr-2 animate-spin" />
                        Processing Refund...
                      </>
                    ) : (
                      "Process Refund"
                    )}
                  </Button>
                </>
              )}

              {!student && (
                <div className="text-center py-8 text-gray-500">
                  <p>Search for a student to process refund</p>
                  <p className="text-sm mt-1">
                    Only students with advance amount are eligible
                  </p>
                </div>
              )}
            </form>
          </CardContent>
        </Card>
      </div>
    </div>
  );
};

export default Refund;
