import React, { useState, useEffect } from "react";
import { useNavigate, useSearchParams } from "react-router-dom";
import {
  ArrowLeft,
  CreditCard,
  Receipt,
  Download,
  Search,
  Check,
  Loader2,
  User,
  X,
} from "lucide-react";
import Header from "@/components/layout/Header";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { useStudent } from "@/hooks/useStudents";
import { useCreateTransaction } from "@/hooks/useTransactions";
import { useToast } from "@/hooks/use-toast";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import {
  Command,
  CommandEmpty,
  CommandGroup,
  CommandInput,
  CommandItem,
  CommandList,
} from "@/components/ui/command";
import {
  Popover,
  PopoverContent,
  PopoverTrigger,
} from "@/components/ui/popover";
import { Student, PaymentMode } from "@/types";
import api from "@/services/api";
import { debounce } from "lodash";

const FeePayment: React.FC = () => {
  const [searchParams] = useSearchParams();
  const navigate = useNavigate();
  const { toast } = useToast();
  const studentId = searchParams.get("studentId");

  const { data: studentData, isLoading: studentLoading } = useStudent(
    studentId || "",
  );

  const createTransactionMutation = useCreateTransaction();

  const [selectedStudent, setSelectedStudent] = useState<Student | null>(null);
  const [amount, setAmount] = useState("");
  const [paymentMode, setPaymentMode] = useState<PaymentMode>("cash");
  const [remarks, setRemarks] = useState("");
  const [showReceipt, setShowReceipt] = useState(false);
  const [receiptNo, setReceiptNo] = useState("");
  const [transactionId, setTransactionId] = useState<string | null>(null);
  const [open, setOpen] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);

  // State for student search
  const [searchQuery, setSearchQuery] = useState("");
  const [searchResults, setSearchResults] = useState<Student[]>([]);
  const [isSearching, setIsSearching] = useState(false);
  const [allStudents, setAllStudents] = useState<Student[]>([]);

  useEffect(() => {
    const student = studentData?.data?.student;
    if (!student) return;
    setSelectedStudent(student);
  }, [studentData]);

  // Load all students on component mount and when dropdown opens
  useEffect(() => {
    const loadAllStudents = async () => {
      try {
        setIsSearching(true);
        const response = await api.getStudents({
          limit: 1000, // Load more students initially
        });

        if (response.success) {
          setAllStudents(response.data || []);
          setSearchResults(response.data || []);
        }
      } catch (error) {
        console.error("Failed to load students:", error);
        toast({
          title: "Error",
          description: "Failed to load students list",
          variant: "destructive",
        });
      } finally {
        setIsSearching(false);
      }
    };

    if (open) {
      loadAllStudents();
    }
  }, [open, toast]);

  // Search students with debouncing
  useEffect(() => {
    const debouncedSearch = debounce(async () => {
      if (!searchQuery.trim()) {
        setSearchResults(allStudents);
        return;
      }

      setIsSearching(true);
      try {
        const response = await api.getStudents({
          search: searchQuery,
          limit: 50,
        });

        if (response.success) {
          setSearchResults(response.data || []);
        } else {
          setSearchResults([]);
        }
      } catch (error) {
        console.error("Search error:", error);
        setSearchResults([]);
      } finally {
        setIsSearching(false);
      }
    }, 300);

    if (open && searchQuery.trim()) {
      debouncedSearch();
    } else if (open && !searchQuery.trim()) {
      setSearchResults(allStudents);
    }

    return () => {
      debouncedSearch.cancel();
    };
  }, [searchQuery, open, allStudents]);

  // Clear search when dropdown closes
  useEffect(() => {
    if (!open) {
      setSearchQuery("");
    }
  }, [open]);

  const formatCurrency = (value: number) => {
    return new Intl.NumberFormat("en-IN", {
      style: "currency",
      currency: "INR",
      maximumFractionDigits: 0,
    }).format(value);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();

    if (!selectedStudent || !amount || parseFloat(amount) <= 0) {
      toast({
        title: "Error",
        description: "Please select a student and enter a valid amount",
        variant: "destructive",
      });
      return;
    }

    setIsSubmitting(true);

    try {
      const transactionData = {
        studentId: selectedStudent.id,
        amount: parseFloat(amount),
        paymentMode,
        remarks: remarks || undefined,
        academicYear: new Date().getFullYear().toString(),
        semester: selectedStudent.semester,
      };

      console.log("📤 Sending transaction data:", transactionData);

      const response =
        await createTransactionMutation.mutateAsync(transactionData);

      if (response.success) {
        const newReceiptNo =
          response.data.receiptNo ||
          `RCP${new Date().getFullYear()}${String(new Date().getMonth() + 1).padStart(2, "0")}${String(Math.floor(Math.random() * 100000)).padStart(5, "0")}`;
        setReceiptNo(response.data.receiptNo);
        setTransactionId(response.data.id); 

        toast({
          title: "Payment Recorded",
          description: `${formatCurrency(parseFloat(amount))} received from ${selectedStudent.name}`,
        });

        setShowReceipt(true);
      }
    } catch (error: any) {
      console.error("❌ Payment error:", error);
      toast({
        title: "Error",
        description: error.message || "Failed to record payment",
        variant: "destructive",
      });
    } finally {
      setIsSubmitting(false);
    }
  };

  // In your FeePayment.tsx, update handleDownloadReceipt:
  const handleDownloadReceipt = async () => {
    if (!transactionId) return; // Make sure you store transactionId from payment response

    try {
      toast({
        title: "Generating Receipt",
        description: "PDF receipt is being generated...",
      });

      // Use the PES receipt
      const blob = await api.generatePESReceipt(transactionId);
      const url = window.URL.createObjectURL(blob);

      // Open in new tab for printing
      window.open(url);

      // Also provide download option
      const a = document.createElement("a");
      a.href = url;
      a.download = `receipt-${receiptNo}.pdf`;
      document.body.appendChild(a);
      a.click();
      window.URL.revokeObjectURL(url);
      document.body.removeChild(a);
    } catch (error) {
      console.error("Receipt download error:", error);
      toast({
        title: "Error",
        description: "Failed to generate receipt",
        variant: "destructive",
      });
    }
  };

  const handleNewPayment = () => {
    setSelectedStudent(null);
    setAmount("");
    setPaymentMode("cash");
    setRemarks("");
    setShowReceipt(false);
    setReceiptNo("");
    navigate("/fee-payment");
  };

  const handleStudentSelect = (student: Student) => {
    setSelectedStudent(student);
    setOpen(false);
  };

  const handleClearSearch = () => {
    setSearchQuery("");
    setSearchResults(allStudents);
  };

  if (showReceipt && selectedStudent) {
    return (
      <div className="page-container">
        <Header title="Payment Receipt" subtitle={`Receipt #${receiptNo}`} />

        <div className="content-container animate-fade-in">
          <Card className="max-w-2xl mx-auto">
            <CardHeader className="text-center border-b border-border">
              <div className="flex items-center justify-center gap-2 mb-2">
                <Check className="w-8 h-8 text-green-600" />
              </div>
              <CardTitle className="text-2xl">Payment Successful!</CardTitle>
              <p className="text-muted-foreground">Receipt No: {receiptNo}</p>
            </CardHeader>
            <CardContent className="pt-6">
              <div className="space-y-4">
                <div className="grid grid-cols-2 gap-4 py-3 border-b border-border">
                  <div>
                    <p className="text-sm text-muted-foreground">
                      Student Name
                    </p>
                    <p className="font-medium">{selectedStudent.name}</p>
                  </div>
                  <div>
                    <p className="text-sm text-muted-foreground">Register No</p>
                    <p className="font-medium">{selectedStudent.registerNo}</p>
                  </div>
                </div>

                <div className="grid grid-cols-2 gap-4 py-3 border-b border-border">
                  <div>
                    <p className="text-sm text-muted-foreground">Roll No</p>
                    <p className="font-medium">{selectedStudent.rollNo}</p>
                  </div>
                  <div>
                    <p className="text-sm text-muted-foreground">Department</p>
                    <p className="font-medium">{selectedStudent.department}</p>
                  </div>
                </div>

                <div className="grid grid-cols-2 gap-4 py-3 border-b border-border">
                  <div>
                    <p className="text-sm text-muted-foreground">
                      Payment Method
                    </p>
                    <p className="font-medium capitalize">
                      {paymentMode.replace("_", " ")}
                    </p>
                  </div>
                  <div>
                    <p className="text-sm text-muted-foreground">Year/Sem</p>
                    <p className="font-medium">
                      {selectedStudent.year}/{selectedStudent.semester}
                    </p>
                  </div>
                </div>

                <div className="py-4 border-b border-border">
                  <p className="text-sm text-muted-foreground">
                    Amount Received
                  </p>
                  <p className="text-3xl font-bold text-green-600">
                    {formatCurrency(parseFloat(amount))}
                  </p>
                </div>

                {remarks && (
                  <div className="py-3">
                    <p className="text-sm text-muted-foreground">Remarks</p>
                    <p className="font-medium">{remarks}</p>
                  </div>
                )}

                <div className="text-center text-sm text-muted-foreground py-3">
                  <p>Date: {new Date().toLocaleDateString()}</p>
                  <p>Time: {new Date().toLocaleTimeString()}</p>
                </div>

                <div className="flex gap-4 pt-4">
                  <Button
                    variant="outline"
                    onClick={handleNewPayment}
                    className="flex-1"
                  >
                    New Payment
                  </Button>
                  <Button onClick={handleDownloadReceipt} className="flex-1">
                    <Download className="w-4 h-4 mr-2" />
                    Download Receipt
                  </Button>
                </div>
              </div>
            </CardContent>
          </Card>
        </div>
      </div>
    );
  }

  if (studentLoading) {
    return (
      <div className="page-container">
        <Header title="Fee Payment" subtitle="Loading student..." />
        <div className="content-container flex items-center justify-center">
          <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-primary" />
        </div>
      </div>
    );
  }

  return (
    <div className="page-container">
      <Header
        title="Fee Payment"
        subtitle="Record fee collection from students"
      />

      <div className="content-container animate-fade-in">
        <Button variant="ghost" onClick={() => navigate(-1)} className="mb-4">
          <ArrowLeft className="w-4 h-4 mr-2" />
          Back
        </Button>

        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
          {/* Payment Form */}
          <Card className="lg:col-span-2">
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <CreditCard className="w-5 h-5" />
                Record Payment
              </CardTitle>
            </CardHeader>
            <CardContent>
              <form onSubmit={handleSubmit} className="space-y-6">
                <div className="space-y-2">
                  <Label>Select Student *</Label>

                  {/* Enhanced Student Selector with Search */}
                  <Popover open={open} onOpenChange={setOpen}>
                    <PopoverTrigger asChild>
                      <Button
                        variant="outline"
                        role="combobox"
                        aria-expanded={open}
                        className="w-full justify-between hover:bg-muted/30"
                      >
                        {selectedStudent ? (
                          <div className="flex items-center gap-2 flex-1 text-left overflow-hidden">
                            <User className="h-4 w-4 shrink-0" />
                            <span className="truncate flex-1">
                              {selectedStudent.name} (
                              {selectedStudent.registerNo}) -{" "}
                              {selectedStudent.department}
                            </span>
                          </div>
                        ) : (
                          <div className="flex items-center gap-2">
                            <Search className="h-4 w-4 text-muted-foreground" />
                            <span className="text-muted-foreground">
                              Search and select student...
                            </span>
                          </div>
                        )}
                        <div className="ml-2 h-4 w-4 shrink-0 opacity-50" />
                      </Button>
                    </PopoverTrigger>
                    <PopoverContent
                      className="w-full p-0"
                      align="start"
                      style={{ width: "var(--radix-popover-trigger-width)" }}
                    >
                      <Command className="w-full">
                        <div className="relative">
                          <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 w-4 h-4 text-muted-foreground" />
                          <CommandInput
                            placeholder="Search by name, register no,   email..."
                            value={searchQuery}
                            onValueChange={setSearchQuery}
                            className="h-10 pl-10 pr-10"
                          />
                          {searchQuery && (
                            <Button
                              variant="ghost"
                              size="icon"
                              className="absolute right-1 top-1/2 transform -translate-y-1/2 h-6 w-6"
                              onClick={handleClearSearch}
                              title="Clear search"
                            >
                              <X className="w-3 h-3" />
                            </Button>
                          )}
                        </div>
                        <CommandList className="max-h-[400px]">
                          {isSearching ? (
                            <div className="flex items-center justify-center py-8">
                              <Loader2 className="h-6 w-6 animate-spin mr-3" />
                              <span className="text-sm text-muted-foreground">
                                {searchQuery
                                  ? "Searching..."
                                  : "Loading students..."}
                              </span>
                            </div>
                          ) : (
                            <>
                              <CommandEmpty>
                                {searchQuery ? (
                                  <div className="py-6 text-center">
                                    <p className="font-medium mb-1">
                                      No students found
                                    </p>
                                    <p className="text-sm text-muted-foreground">
                                      No students match your search for "
                                      <span className="font-medium">
                                        {searchQuery}
                                      </span>
                                      "
                                    </p>
                                  </div>
                                ) : (
                                  <div className="py-6 text-center">
                                    <p className="font-medium mb-1">
                                      No students available
                                    </p>
                                    <p className="text-sm text-muted-foreground">
                                      Start typing to search for students
                                    </p>
                                  </div>
                                )}
                              </CommandEmpty>
                              <CommandGroup className="overflow-y-auto">
                                {searchResults.map((student) => (
                                  <CommandItem
                                    key={student.id}
                                    value={`${student.name} ${student.registerNo} ${student.email}`}
                                    onSelect={() =>
                                      handleStudentSelect(student)
                                    }
                                    className="cursor-pointer py-3 px-4 hover:bg-muted/30 data-[selected=true]:bg-muted/30 data-[selected=true]:text-foreground"
                                  >
                                    <div className="flex flex-col flex-1">
                                      <div className="flex items-center justify-between mb-1">
                                        <div className="flex items-center gap-2">
                                          <div className="flex items-center justify-center w-8 h-8 rounded-full bg-primary/10">
                                            <User className="h-4 w-4 text-primary" />
                                          </div>
                                          <span className="font-medium">
                                            {student.name}
                                          </span>
                                        </div>
                                        <span className="text-xs font-mono font-medium bg-muted px-2 py-1 rounded">
                                          {student.registerNo}
                                        </span>
                                      </div>
                                      <div className="flex items-center justify-between text-xs text-muted-foreground">
                                        <div className="flex items-center gap-3">
                                          <span>USN: {student.registerNo}</span>
                                          <span>•</span>
                                          <span>{student.department}</span>
                                          <span>•</span>
                                          <span>Year {student.year}</span>
                                        </div>
                                        <span
                                          className={`font-medium ${student.dueFees > 0 ? "text-red-600" : student.advanceFees > 0 ? "text-blue-600" : "text-green-600"}`}
                                        >
                                          {student.dueFees > 0
                                            ? `Due: ${formatCurrency(student.dueFees)}`
                                            : student.advanceFees > 0
                                              ? `Adv: ${formatCurrency(student.advanceFees)}`
                                              : "Paid"}
                                        </span>
                                      </div>
                                    </div>
                                  </CommandItem>
                                ))}
                              </CommandGroup>
                              {searchResults.length > 0 && (
                                <div className="border-t px-3 py-2 text-xs text-muted-foreground">
                                  <div className="flex items-center justify-between">
                                    <span>
                                      {searchResults.length} students found
                                    </span>
                                    {searchQuery && (
                                      <span>
                                        Searching for: "{searchQuery}"
                                      </span>
                                    )}
                                  </div>
                                </div>
                              )}
                            </>
                          )}
                        </CommandList>
                      </Command>
                    </PopoverContent>
                  </Popover>

                  {selectedStudent && (
                    <div className="mt-3 p-4 bg-muted/50 rounded-lg border">
                      <div className="flex items-start justify-between">
                        <div className="flex-1">
                          <div className="flex items-center gap-3 mb-3">
                            <div className="flex items-center justify-center w-10 h-10 rounded-full bg-primary/20">
                              <User className="h-5 w-5 text-primary" />
                            </div>
                            <div>
                              <h4 className="font-semibold text-lg">
                                {selectedStudent.name}
                              </h4>
                              <div className="flex items-center gap-4 text-sm text-muted-foreground">
                                <span className="font-medium">
                                  Reg: {selectedStudent.registerNo}
                                </span>
                                <span>Roll: {selectedStudent.rollNo}</span>
                                <span>Dept: {selectedStudent.department}</span>
                                <span>
                                  Year/Sem: {selectedStudent.year}/
                                  {selectedStudent.semester}
                                </span>
                              </div>
                            </div>
                          </div>

                          <div className="grid grid-cols-2 gap-4 mt-3 pt-3 border-t">
                            <div className="space-y-1">
                              <span className="text-sm font-medium text-muted-foreground">
                                Contact
                              </span>
                              <p className="font-medium">
                                {selectedStudent.email}
                              </p>
                              <p className="text-sm">
                                {selectedStudent.phone || "No phone"}
                              </p>
                            </div>
                            <div className="space-y-1">
                              <span className="text-sm font-medium text-muted-foreground">
                                Fee Status
                              </span>
                              <div className="flex items-center gap-2">
                                <div
                                  className={`h-2 w-2 rounded-full ${selectedStudent.dueFees > 0 ? "bg-red-500" : selectedStudent.advanceFees > 0 ? "bg-blue-500" : "bg-green-500"}`}
                                />
                                <span
                                  className={`font-medium ${selectedStudent.dueFees > 0 ? "text-red-600" : selectedStudent.advanceFees > 0 ? "text-blue-600" : "text-green-600"}`}
                                >
                                  {selectedStudent.dueFees > 0
                                    ? `₹${selectedStudent.dueFees} Due`
                                    : selectedStudent.advanceFees > 0
                                      ? `₹${selectedStudent.advanceFees} Advance`
                                      : "Fully Paid"}
                                </span>
                              </div>
                            </div>
                          </div>
                        </div>
                        <Button
                          type="button"
                          variant="ghost"
                          size="sm"
                          onClick={() => {
                            setSelectedStudent(null);
                            setAmount("");
                            setSearchQuery("");
                          }}
                          className="h-8 ml-4 mt-1"
                        >
                          Change
                        </Button>
                      </div>
                    </div>
                  )}
                </div>

                <div className="grid grid-cols-2 gap-4">
                  <div className="space-y-2">
                    <Label htmlFor="amount">Amount (₹) *</Label>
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
                      placeholder="Enter amount"
                      min="1"
                      step="1"
                      required
                      disabled={!selectedStudent}
                    />
                    {selectedStudent && selectedStudent.dueFees > 0 && (
                      <div className="flex gap-2 mt-2">
                        <Button
                          type="button"
                          variant="outline"
                          size="sm"
                          onClick={() =>
                            setAmount(String(selectedStudent.dueFees))
                          }
                        >
                          Pay Full Due:{" "}
                          {formatCurrency(selectedStudent.dueFees)}
                        </Button>
                        {selectedStudent.totalFees > 0 && (
                          <Button
                            type="button"
                            variant="outline"
                            size="sm"
                            onClick={() =>
                              setAmount(String(selectedStudent.totalFees))
                            }
                          >
                            Pay Total:{" "}
                            {formatCurrency(selectedStudent.totalFees)}
                          </Button>
                        )}
                      </div>
                    )}
                  </div>

                  <div className="space-y-2">
                    <Label htmlFor="paymentMethod">Payment Method *</Label>
                    <Select
                      value={paymentMode}
                      onValueChange={(value) =>
                        setPaymentMode(value as PaymentMode)
                      }
                      disabled={!selectedStudent}
                    >
                      <SelectTrigger>
                        <SelectValue placeholder="Select method" />
                      </SelectTrigger>
                      <SelectContent>
                        <SelectItem value="cash">Cash</SelectItem>
                        <SelectItem value="card">Card</SelectItem>
                        <SelectItem value="online">Online</SelectItem>
                        <SelectItem value="cheque">Cheque</SelectItem>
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
                    placeholder="Optional remarks..."
                    rows={3}
                    disabled={!selectedStudent}
                  />
                </div>

                <Button
                  type="submit"
                  className="w-full"
                  disabled={
                    isSubmitting ||
                    !selectedStudent ||
                    !amount ||
                    parseFloat(amount) <= 0
                  }
                >
                  {isSubmitting ? (
                    <>
                      <Loader2 className="w-4 h-4 mr-2 animate-spin" />
                      Processing...
                    </>
                  ) : (
                    <>
                      <CreditCard className="w-4 h-4 mr-2" />
                      Record Payment
                    </>
                  )}
                </Button>
              </form>
            </CardContent>
          </Card>

          {/* Student Fee Summary */}
          <Card>
            <CardHeader>
              <CardTitle>Fee Summary</CardTitle>
            </CardHeader>
            <CardContent>
              {selectedStudent ? (
                <div className="space-y-4">
                  <div className="text-center pb-4 border-b border-border">
                    <p className="font-semibold text-lg">
                      {selectedStudent.name}
                    </p>
                    <p className="text-sm text-muted-foreground">
                      {selectedStudent.registerNo} • Roll:{" "}
                      {selectedStudent.rollNo} • {selectedStudent.department}
                    </p>
                  </div>

                  <div className="space-y-3">
                    <div className="flex justify-between items-center">
                      <span className="text-muted-foreground">Total Fees</span>
                      <span className="font-medium">
                        {formatCurrency(selectedStudent.totalFees)}
                      </span>
                    </div>
                    <div className="flex justify-between items-center">
                      <span className="text-muted-foreground">Paid</span>
                      <span className="font-medium text-green-600">
                        {formatCurrency(selectedStudent.paidFees)}
                      </span>
                    </div>
                    {selectedStudent.dueFees > 0 && (
                      <div className="flex justify-between items-center">
                        <span className="text-muted-foreground">Due</span>
                        <span className="font-medium text-red-600">
                          {formatCurrency(selectedStudent.dueFees)}
                        </span>
                      </div>
                    )}
                    {selectedStudent.advanceFees > 0 && (
                      <div className="flex justify-between items-center">
                        <span className="text-muted-foreground">Advance</span>
                        <span className="font-medium text-blue-600">
                          {formatCurrency(selectedStudent.advanceFees)}
                        </span>
                      </div>
                    )}
                  </div>

                  <div className="pt-4">
                    <div className="flex justify-between text-sm mb-1">
                      <span>Payment Progress</span>
                      <span>
                        {(
                          (selectedStudent.paidFees /
                            selectedStudent.totalFees) *
                          100
                        ).toFixed(1)}
                        %
                      </span>
                    </div>
                    <div className="w-full bg-gray-200 rounded-full h-2">
                      <div
                        className="bg-primary h-2 rounded-full transition-all"
                        style={{
                          width: `${Math.min((selectedStudent.paidFees / selectedStudent.totalFees) * 100, 100)}%`,
                        }}
                      />
                    </div>
                  </div>

                  {selectedStudent.dueFees > 0 && (
                    <div className="pt-4">
                      <Button
                        variant="outline"
                        size="sm"
                        className="w-full"
                        onClick={() =>
                          setAmount(String(selectedStudent.dueFees))
                        }
                      >
                        Pay Due Amount:{" "}
                        {formatCurrency(selectedStudent.dueFees)}
                      </Button>
                    </div>
                  )}

                  <div className="pt-4 text-center text-sm text-muted-foreground">
                    <p>
                      Click "Pay Full Due" to automatically set the due amount
                    </p>
                  </div>
                </div>
              ) : (
                <div className="text-center py-8 text-muted-foreground">
                  <Search className="w-12 h-12 mx-auto mb-3 opacity-50" />
                  <p>Select a student to view fee summary</p>
                  <p className="text-sm mt-1">
                    Use the search box to find a student
                  </p>
                </div>
              )}
            </CardContent>
          </Card>
        </div>
      </div>
    </div>
  );
};

export default FeePayment;
