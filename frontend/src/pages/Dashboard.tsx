import React, { useEffect } from "react";
import {
  Users,
  IndianRupee,
  AlertCircle,
  TrendingUp,
  CreditCard,
  ArrowUpRight,
} from "lucide-react";
import {
  BarChart,
  Bar,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  ResponsiveContainer,
  PieChart,
  Pie,
  Cell,
} from "recharts";
import Header from "@/components/layout/Header";
import StatCard from "@/components/shared/StatCard";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import {
  useDashboardStats,
  useDepartmentStats,
  useMonthlyCollections,
  useRecentTransactions,
} from "@/hooks/useDashboard";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";

const Dashboard: React.FC = () => {
  const { data: statsData, isLoading: statsLoading } = useDashboardStats();
  const { data: deptStatsData, isLoading: deptLoading } = useDepartmentStats();
  const { data: monthlyCollectionsData, isLoading: monthlyLoading } =
    useMonthlyCollections();
  const { data: recentTransactionsData, isLoading: transactionsLoading } =
    useRecentTransactions();

  // Debug: Check what data is actually being returned
  useEffect(() => {
    console.log("🔍 DEBUG - Dashboard Data:");
    console.log("statsData:", statsData);
    console.log("deptStatsData:", deptStatsData);
    console.log("monthlyCollectionsData:", monthlyCollectionsData);
    console.log("recentTransactionsData:", recentTransactionsData);
    console.log("---");
  }, [
    statsData,
    deptStatsData,
    monthlyCollectionsData,
    recentTransactionsData,
  ]);

  // Extract data - NO .Data property needed anymore
  const stats = statsData || {
    totalStudents: 0,
    activeStudents: 0,
    totalFeesCollected: 0,
    totalDueAmount: 0,
    totalAdvanceAmount: 0,
    studentsWithDues: 0,
    studentsWithAdvance: 0,
    totalCollections: 0,
  };

  const deptStats = deptStatsData || [];
  const monthlyCollections = monthlyCollectionsData || [];
  const recentTransactions = recentTransactionsData || [];

  const isLoading =
    statsLoading || deptLoading || monthlyLoading || transactionsLoading;

  const formatCurrency = (value: number) => {
    if (value >= 100000) {
      return `₹${(value / 100000).toFixed(1)}L`;
    }
    if (value >= 1000) {
      return `₹${(value / 1000).toFixed(1)}K`;
    }
    return new Intl.NumberFormat("en-IN", {
      style: "currency",
      currency: "INR",
      maximumFractionDigits: 0,
    }).format(value);
  };

  const COLORS = [
    "#3b82f6", // blue-500
    "#10b981", // emerald-500
    "#f59e0b", // amber-500
    "#8b5cf6", // violet-500
    "#ef4444", // red-500
    "#06b6d4", // cyan-500
  ];

  // Loading skeleton
  if (isLoading) {
    return (
      <div className="page-container">
        <Header title="Dashboard" subtitle="Loading..." />
        <div className="content-container space-y-6">
          {/* Stats Grid Skeleton */}
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
            {Array(4)
              .fill(0)
              .map((_, i) => (
                <Skeleton key={i} className="h-32 w-full" />
              ))}
          </div>

          {/* Charts Row Skeleton */}
          <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
            <Skeleton className="lg:col-span-2 h-80" />
            <Skeleton className="h-80" />
          </div>

          {/* Bottom Row Skeleton */}
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
            <Skeleton className="h-96" />
            <Skeleton className="h-96" />
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="page-container">
      <Header
        title="Dashboard"
        subtitle="Overview of college office operations"
      />

      <div className="content-container space-y-6 animate-fade-in">
        {/* Stats Grid */}
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
          <StatCard
            title="Total Students"
            value={stats.totalStudents || 0}
            subtitle={`${stats.activeStudents || 0} active`}
            icon={Users}
            variant="primary"
          />
          <StatCard
            title="Fees Collected"
            value={formatCurrency(stats.totalFeesCollected || 0)}
            subtitle={`${stats.totalStudents ? Math.round((stats.totalFeesCollected / (stats.totalFeesCollected + stats.totalDueAmount)) * 100) : 0}% collected`}
            icon={IndianRupee}
            variant="success"
            trend={{ value: 12, isPositive: true }}
          />
          <StatCard
            title="Due Amount"
            value={formatCurrency(stats.totalDueAmount || 0)}
            subtitle={`${stats.studentsWithDues || "Some"} students have dues`}
            icon={AlertCircle}
            variant="destructive"
          />
          <StatCard
            title="Collection Rate"
            value={`${stats.totalFeesCollected && stats.totalDueAmount ? Math.round((stats.totalFeesCollected / (stats.totalFeesCollected + stats.totalDueAmount)) * 100) : 0}%`}
            subtitle="Overall collection"
            icon={TrendingUp}
            variant="default"
          />
        </div>

        {/* Charts Row */}
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
          {/* Monthly Collection Chart */}
          <Card className="lg:col-span-2">
            <CardHeader>
              <CardTitle className="text-lg font-semibold">
                Monthly Fee Collection
              </CardTitle>
            </CardHeader>
            <CardContent>
              <div className="h-72">
                {monthlyCollections.length > 0 ? (
                  <ResponsiveContainer width="100%" height="100%">
                    <BarChart data={monthlyCollections}>
                      <CartesianGrid
                        strokeDasharray="3 3"
                        className="stroke-border"
                      />
                      <XAxis
                        dataKey="month"
                        tick={{
                          fill: "hsl(var(--muted-foreground))",
                          fontSize: 12,
                        }}
                        axisLine={{ stroke: "hsl(var(--border))" }}
                      />
                      <YAxis
                        tick={{
                          fill: "hsl(var(--muted-foreground))",
                          fontSize: 12,
                        }}
                        axisLine={{ stroke: "hsl(var(--border))" }}
                        tickFormatter={(value) =>
                          `₹${(value / 1000).toFixed(0)}k`
                        }
                      />
                      <Tooltip
                        formatter={(value: number) => formatCurrency(value)}
                        labelFormatter={(label) => `Month: ${label}`}
                        contentStyle={{
                          backgroundColor: "hsl(var(--card))",
                          border: "1px solid hsl(var(--border))",
                          borderRadius: "8px",
                        }}
                      />
                      <Bar
                        dataKey="amount"
                        fill="hsl(var(--primary))"
                        radius={[4, 4, 0, 0]}
                      />
                    </BarChart>
                  </ResponsiveContainer>
                ) : (
                  <div className="h-full flex items-center justify-center text-muted-foreground">
                    No monthly collection data available
                  </div>
                )}
              </div>
            </CardContent>
          </Card>

          {/* Department Pie Chart */}
          <Card>
            <CardHeader>
              <CardTitle className="text-lg font-semibold">
                Students by Department
              </CardTitle>
            </CardHeader>
            <CardContent>
              <div className="h-72">
                {deptStats.length > 0 ? (
                  <ResponsiveContainer width="100%" height="100%">
                    <PieChart>
                      <Pie
                        data={deptStats}
                        cx="50%"
                        cy="50%"
                        innerRadius={60}
                        outerRadius={90}
                        paddingAngle={2}
                        dataKey="totalStudents"
                        nameKey="department"
                      >
                        {deptStats.map((entry: any, index: number) => (
                          <Cell
                            key={`cell-${index}`}
                            fill={COLORS[index % COLORS.length]}
                          />
                        ))}
                      </Pie>
                      <Tooltip
                        formatter={(value: number, name: string) => {
                          if (name === "totalStudents")
                            return [value, "Students"];
                          if (name === "feesCollected")
                            return [formatCurrency(value), "Collected"];
                          if (name === "dueAmount")
                            return [formatCurrency(value), "Due"];
                          return [value, name];
                        }}
                        contentStyle={{
                          backgroundColor: "hsl(var(--card))",
                          border: "1px solid hsl(var(--border))",
                          borderRadius: "8px",
                        }}
                      />
                    </PieChart>
                  </ResponsiveContainer>
                ) : (
                  <div className="h-full flex items-center justify-center text-muted-foreground">
                    No department data available
                  </div>
                )}
              </div>
              {deptStats.length > 0 && (
                <div className="flex flex-wrap gap-3 justify-center mt-2">
                  {deptStats.map((dept: any, index: number) => (
                    <div
                      key={dept.department || index}
                      className="flex items-center gap-2"
                    >
                      <div
                        className="w-3 h-3 rounded-full"
                        style={{
                          backgroundColor: COLORS[index % COLORS.length],
                        }}
                      />
                      <span className="text-xs text-muted-foreground">
                        {dept.department || "Unknown"}
                      </span>
                    </div>
                  ))}
                </div>
              )}
            </CardContent>
          </Card>
        </div>

        {/* Bottom Row */}
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          {/* Recent Transactions */}
          <Card>
            <CardHeader className="flex flex-row items-center justify-between">
              <CardTitle className="text-lg font-semibold">
                Recent Transactions
              </CardTitle>
              <Button variant="ghost" size="sm" asChild>
                <a
                  href="/transactions"
                  className="text-sm text-primary flex items-center gap-1 hover:underline"
                >
                  View all <ArrowUpRight className="w-4 h-4" />
                </a>
              </Button>
            </CardHeader>
            <CardContent>
              {recentTransactions.length > 0 ? (
                <div className="space-y-4">
                  {recentTransactions.slice(0, 5).map((txn: any) => (
                    <div
                      key={txn.id || txn._id || Math.random()}
                      className="flex items-center justify-between py-2 border-b border-border last:border-0"
                    >
                      <div className="flex items-center gap-3">
                        <div className="w-10 h-10 rounded-full bg-primary/10 flex items-center justify-center">
                          <CreditCard className="w-5 h-5 text-primary" />
                        </div>
                        <div>
                          <p className="font-medium text-sm">
                            {txn.studentName || txn.student?.name || "N/A"}
                          </p>
                          <p className="text-xs text-muted-foreground">
                            {txn.registerNo || txn.student?.registerNo || "N/A"}{" "}
                            •{" "}
                            {txn.department || txn.student?.department || "N/A"}
                          </p>
                        </div>
                      </div>
                      <div className="text-right">
                        <p
                          className={`font-semibold ${
                            txn.amount < 0 ? "text-red-600" : "text-green-600"
                          }`}
                        >
                          {txn.amount < 0 ? "- " : "+ "}
                          {formatCurrency(Math.abs(txn.amount || 0))}
                        </p>

                        <p className="text-xs text-muted-foreground">
                          {txn.createdAt
                            ? new Date(txn.createdAt).toLocaleDateString()
                            : "N/A"}
                        </p>
                      </div>
                    </div>
                  ))}
                </div>
              ) : (
                <div className="text-center py-8 text-muted-foreground">
                  No recent transactions
                </div>
              )}
            </CardContent>
          </Card>

          {/* Department Stats */}
          <Card>
            <CardHeader>
              <CardTitle className="text-lg font-semibold">
                Department Statistics
              </CardTitle>
            </CardHeader>
            <CardContent>
              {deptStats.length > 0 ? (
                <div className="space-y-4">
                  {deptStats.slice(0, 5).map((dept: any, index: number) => (
                    <div
                      key={dept.department || index}
                      className="flex items-center gap-4"
                    >
                      <div
                        className="w-10 h-10 rounded-lg flex items-center justify-center text-white font-semibold text-sm"
                        style={{
                          backgroundColor: COLORS[index % COLORS.length],
                        }}
                      >
                        {(dept.department || "NA").slice(0, 2)}
                      </div>

                      <div className="flex-1">
                        <div className="flex items-center justify-between mb-1">
                          <p className="font-medium text-sm">
                            {dept.department || "Unknown Department"}
                          </p>
                          <p className="text-sm text-muted-foreground">
                            {dept.totalStudents || 0} students
                          </p>
                        </div>

                        <div className="flex items-center gap-4 text-xs">
                          <span className="text-green-600">
                            Collected:{" "}
                            {formatCurrency(
                              dept.feesCollected || dept.collectedAmount || 0,
                            )}
                          </span>
                          <span className="text-red-600">
                            Due:{" "}
                            {formatCurrency(
                              dept.dueAmount || dept.pendingAmount || 0,
                            )}
                          </span>
                        </div>
                      </div>
                    </div>
                  ))}
                </div>
              ) : (
                <div className="text-center py-8 text-muted-foreground">
                  No department statistics available
                </div>
              )}
            </CardContent>
          </Card>
        </div>
      </div>
    </div>
  );
};

export default Dashboard;
