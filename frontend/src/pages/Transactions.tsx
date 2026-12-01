import React, { useState, useEffect } from "react";
import { Download, Filter } from "lucide-react";
import Header from "@/components/layout/Header";
import DataTable from "@/components/shared/DataTable";
import { Button } from "@/components/ui/button";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { useTransactions } from "@/hooks/useTransactions";
import { FeeTransaction } from "@/types";
import { useToast } from "@/hooks/use-toast";

const Transactions: React.FC = () => {
  const { toast } = useToast();
  const [departmentFilter, setDepartmentFilter] = useState<string>("all");
  const [methodFilter, setMethodFilter] = useState<string>("all");
  const [filteredTransactions, setFilteredTransactions] = useState<
    FeeTransaction[]
  >([]);
  const [allTransactions, setAllTransactions] = useState<FeeTransaction[]>([]);

  // Fetch all transactions without filters initially
  const {
    data: transactionsData,
    isLoading,
    error,
    refetch,
  } = useTransactions();

  // Store all transactions when data loads
  useEffect(() => {
    if (transactionsData?.data) {
      const transactions = transactionsData.data;
      setAllTransactions(transactions);
      setFilteredTransactions(transactions);
    }
  }, [transactionsData]);

  // Apply client-side filters when filter values change
  useEffect(() => {
    let result = [...allTransactions];

    // Apply department filter
    if (departmentFilter !== "all") {
      result = result.filter(
        (txn) =>
          txn.department?.toLowerCase() === departmentFilter.toLowerCase(),
      );
    }

    // Apply payment method filter
    if (methodFilter !== "all") {
      result = result.filter(
        (txn) =>
          txn.paymentMethod?.toLowerCase() === methodFilter.toLowerCase(),
      );
    }

    setFilteredTransactions(result);
  }, [departmentFilter, methodFilter, allTransactions]);

  const formatCurrency = (value: number) => {
    return new Intl.NumberFormat("en-IN", {
      style: "currency",
      currency: "INR",
      maximumFractionDigits: 0,
    }).format(value);
  };

  const totalAmount = filteredTransactions.reduce(
    (sum, t) => sum + t.amount,
    0,
  );
  const cashTransactions = filteredTransactions.filter(
    (t) => t.paymentMethod === "cash",
  ).length;
  const digitalTransactions = filteredTransactions.filter((t) =>
    ["card", "online", "cheque"].includes(t.paymentMethod),
  ).length;

  const handleExport = () => {
    try {
      // Create CSV content
      const headers = [
        "Receipt No",
        "Student Name",
        "Roll No",
        "Department",
        "Amount",
        "Payment Method",
        "Collected By",
        "Date",
        "Time",
      ];
      const csvContent = [
        headers.join(","),
        ...filteredTransactions.map((txn) =>
          [
            `"${txn.receiptNo || ""}"`,
            `"${txn.studentName || ""}"`,
            `"${txn.rollNo || ""}"`,
            `"${txn.department || ""}"`,
            txn.amount,
            `"${txn.paymentMethod?.replace("_", " ") || ""}"`,
            `"${txn.collectedBy || ""}"`,
            `"${new Date(txn.createdAt).toLocaleDateString()}"`,
            `"${new Date(txn.createdAt).toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" })}"`,
          ].join(","),
        ),
      ].join("\n");

      // Create blob and download
      const blob = new Blob([csvContent], { type: "text/csv;charset=utf-8;" });
      const url = URL.createObjectURL(blob);
      const link = document.createElement("a");
      link.href = url;
      link.setAttribute(
        "download",
        `transactions-${new Date().toISOString().split("T")[0]}.csv`,
      );
      document.body.appendChild(link);
      link.click();
      document.body.removeChild(link);
      URL.revokeObjectURL(url);

      toast({
        title: "Export Successful",
        description: "Transaction data has been exported to CSV",
      });
    } catch (error) {
      toast({
        title: "Export Failed",
        description: "Failed to export transaction data",
        variant: "destructive",
      });
    }
  };

  const handleClearFilters = () => {
    setDepartmentFilter("all");
    setMethodFilter("all");
  };

  const columns = [
    {
      key: "receiptNo",
      header: "Receipt No",
      render: (txn: FeeTransaction) => (
        <span className="font-mono text-sm font-medium">
          {txn.receiptNo || "N/A"}
        </span>
      ),
    },
    {
      key: "studentName",
      header: "Student",
      render: (txn: FeeTransaction) => (
        <div>
          <p className="font-medium">{txn.studentName || "N/A"}</p>
          <p className="text-xs text-muted-foreground">
            Roll No: {txn.rollNo || "N/A"}
          </p>
        </div>
      ),
    },
    {
      key: "department",
      header: "Dept",
      render: (txn: FeeTransaction) => (
        <span className="font-medium">{txn.department || "N/A"}</span>
      ),
    },
    {
      key: "amount",
      header: "Amount",
      render: (txn: FeeTransaction) => {
        const isRefund = txn.amount < 0;

        return (
          <span
            className={`font-semibold ${
              isRefund ? "text-red-600" : "text-green-600"
            }`}
          >
            {isRefund ? "- " : "+ "}
            {formatCurrency(Math.abs(txn.amount))}
          </span>
        );
      },
    },

    {
      key: "paymentMethod",
      header: "Method",
      render: (txn: FeeTransaction) => (
        <div className="flex items-center gap-2">
          <span
            className={`inline-flex items-center px-2 py-1 rounded-full text-xs font-medium ${txn.paymentMethod === "cash" ? "bg-yellow-100 text-yellow-800" : txn.paymentMethod === "online" ? "bg-blue-100 text-blue-800" : txn.paymentMethod === "card" ? "bg-purple-100 text-purple-800" : "bg-gray-100 text-gray-800"}`}
          >
            {txn.paymentMethod?.replace("_", " ") || "N/A"}
          </span>
        </div>
      ),
    },
    {
      key: "collectedBy",
      header: "Collected By",
      render: (txn: FeeTransaction) => (
        <span className="text-sm">{txn.collectedBy || "System"}</span>
      ),
    },
    {
      key: "createdAt",
      header: "Date & Time",
      render: (txn: FeeTransaction) => (
        <div className="text-sm">
          <p className="font-medium">
            {new Date(txn.createdAt).toLocaleDateString()}
          </p>
          <p className="text-xs text-muted-foreground">
            {new Date(txn.createdAt).toLocaleTimeString([], {
              hour: "2-digit",
              minute: "2-digit",
            })}
          </p>
        </div>
      ),
    },
  ];

  if (isLoading) {
    return (
      <div className="page-container">
        <Header title="Transactions" subtitle="Loading..." />
        <div className="content-container flex items-center justify-center">
          <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-primary" />
        </div>
      </div>
    );
  }

  if (error) {
    return (
      <div className="page-container">
        <Header title="Transactions" subtitle="Error loading data" />
        <div className="content-container flex items-center justify-center">
          <div className="text-center">
            <p className="text-destructive mb-4">Failed to load transactions</p>
            <Button onClick={() => refetch()}>Retry</Button>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="page-container">
      <Header
        title="Transactions"
        subtitle={`${filteredTransactions.length} transactions • Total: ${formatCurrency(totalAmount)}`}
      />

      <div className="content-container space-y-4 animate-fade-in">
        {/* Filters and Actions */}
        <div className="flex flex-col sm:flex-row gap-4 justify-between">
          <div className="flex items-center gap-3">
            <Filter className="w-4 h-4 text-muted-foreground" />

            <Select
              value={departmentFilter}
              onValueChange={setDepartmentFilter}
            >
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

            <Select value={methodFilter} onValueChange={setMethodFilter}>
              <SelectTrigger className="w-40">
                <SelectValue placeholder="Payment Method" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="all">All Methods</SelectItem>
                <SelectItem value="cash">Cash</SelectItem>
                <SelectItem value="card">Card</SelectItem>
                <SelectItem value="online">Online</SelectItem>
                <SelectItem value="cheque">Cheque</SelectItem>
              </SelectContent>
            </Select>

            {(departmentFilter !== "all" || methodFilter !== "all") && (
              <Button
                variant="ghost"
                size="sm"
                onClick={handleClearFilters}
                className="h-9"
              >
                Clear Filters
              </Button>
            )}
          </div>

          <Button
            variant="outline"
            onClick={handleExport}
            disabled={filteredTransactions.length === 0}
          >
            <Download className="w-4 h-4 mr-2" />
            Export CSV
          </Button>
        </div>

        {/*
        {(departmentFilter !== "all" || methodFilter !== "all") && (
          <div className="px-4 py-2 bg-muted/50 rounded-lg">
            <div className="flex items-center gap-2 text-sm">
              <span className="text-muted-foreground">Active filters:</span>
              {departmentFilter !== "all" && (
                <span className="inline-flex items-center px-2 py-1 rounded-full bg-primary/10 text-primary text-xs">
                  Department: {departmentFilter}
                </span>
              )}
              {methodFilter !== "all" && (
                <span className="inline-flex items-center px-2 py-1 rounded-full bg-primary/10 text-primary text-xs">
                  Method: {methodFilter}
                </span>
              )}
            </div>
          </div>
        )}
        */}

        {/* Summary Cards */}
        <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
          <Card>
            <CardContent className="pt-6">
              <p className="text-sm text-muted-foreground">
                Total Transactions
              </p>
              <p className="text-2xl font-semibold">
                {filteredTransactions.length}
              </p>
              <p className="text-xs text-muted-foreground mt-1">
                of {allTransactions.length} total
              </p>
            </CardContent>
          </Card>
          <Card>
            <CardContent className="pt-6">
              <p className="text-sm text-muted-foreground">Total Amount</p>
              <p className="text-2xl font-semibold text-green-600">
                {formatCurrency(totalAmount)}
              </p>
            </CardContent>
          </Card>
          <Card>
            <CardContent className="pt-6">
              <p className="text-sm text-muted-foreground">Cash Payments</p>
              <p className="text-2xl font-semibold">{cashTransactions}</p>
              <p className="text-xs text-muted-foreground mt-1">
                {cashTransactions > 0
                  ? formatCurrency(
                      filteredTransactions
                        .filter((t) => t.paymentMethod === "cash")
                        .reduce((sum, t) => sum + t.amount, 0),
                    )
                  : "₹0"}
              </p>
            </CardContent>
          </Card>
          <Card>
            <CardContent className="pt-6">
              <p className="text-sm text-muted-foreground">Digital Payments</p>
              <p className="text-2xl font-semibold">{digitalTransactions}</p>
              <p className="text-xs text-muted-foreground mt-1">
                {digitalTransactions > 0
                  ? formatCurrency(
                      filteredTransactions
                        .filter((t) =>
                          ["card", "online", "cheque"].includes(
                            t.paymentMethod,
                          ),
                        )
                        .reduce((sum, t) => sum + t.amount, 0),
                    )
                  : "₹0"}
              </p>
            </CardContent>
          </Card>
        </div>

        {/* Data Table */}
        {filteredTransactions.length === 0 ? (
          <Card>
            <CardContent className="py-12">
              <div className="text-center text-muted-foreground">
                {departmentFilter !== "all" || methodFilter !== "all" ? (
                  <>
                    <p className="mb-2">No transactions match your filters</p>
                    <p className="text-sm mb-4">Try adjusting your filters</p>
                    <Button variant="outline" onClick={handleClearFilters}>
                      Clear all filters
                    </Button>
                  </>
                ) : (
                  <>
                    <p className="mb-2">No transactions found</p>
                    <p className="text-sm">
                      Transactions will appear here once recorded
                    </p>
                  </>
                )}
              </div>
            </CardContent>
          </Card>
        ) : (
          <div className="border rounded-lg overflow-hidden">
            <DataTable
              data={filteredTransactions}
              columns={columns}
              pageSize={5}
            />
          </div>
        )}
      </div>
    </div>
  );
};

export default Transactions;
