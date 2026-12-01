import { useAuth } from "@/contexts/AuthContext";
import { Toaster } from "@/components/ui/toaster";
import { Toaster as Sonner } from "@/components/ui/sonner";
import { TooltipProvider } from "@/components/ui/tooltip";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { BrowserRouter, Routes, Route, Navigate } from "react-router-dom";
import { AuthProvider } from "@/contexts/AuthContext";

// Layout
import MainLayout from "@/components/layout/MainLayout";
import ErrorBoundary from "@/components/shared/ErrorBoundary";

// Pages
import Login from "@/pages/Login";
import Dashboard from "@/pages/Dashboard";
import Students from "@/pages/Students";
import StudentForm from "@/pages/StudentForm";
import StudentEditForm from "@/pages/StudentEditForm";
import StudentDetails from "@/pages/StudentDetails";
import FeePayment from "@/pages/FeePayment";
import Refund from "@/pages/Refund"; // ADD THIS IMPORT
import Transactions from "@/pages/Transactions";
import DueStudents from "@/pages/DueStudents";
import Reports from "@/pages/Reports";
import ManageUsers from "@/pages/ManageUsers";
import NotFound from "@/pages/NotFound";

const queryClient = new QueryClient({
  defaultOptions: {
    queries: {
      retry: 1,
      refetchOnWindowFocus: false,
    },
  },
});

// Protected route component for role-based access
const ProtectedRoute = ({
  children,
  allowedRoles,
}: {
  children: React.ReactNode;
  allowedRoles: string[];
}) => {
  const { user } = useAuth(); // You'll need to import useAuth

  if (!user) {
    return <Navigate to="/login" replace />;
  }

  if (!allowedRoles.includes(user.role)) {
    return <Navigate to="/dashboard" replace />;
  }

  return <>{children}</>;
};

const App = () => (
  <QueryClientProvider client={queryClient}>
    <AuthProvider>
      <TooltipProvider>
        <ErrorBoundary>
          <Toaster />
          <Sonner />
          <BrowserRouter>
            <Routes>
              {/* Public Route */}
              <Route path="/login" element={<Login />} />

              {/* Protected Routes */}
              <Route element={<MainLayout />}>
                <Route
                  path="/"
                  element={<Navigate to="/dashboard" replace />}
                />
                <Route path="/dashboard" element={<Dashboard />} />
                <Route path="/students" element={<Students />} />
                <Route
                  path="/students/new"
                  element={
                    <ProtectedRoute allowedRoles={["admin", "staff"]}>
                      <StudentForm />
                    </ProtectedRoute>
                  }
                />

                <Route path="/students/:id" element={<StudentDetails />} />
                <Route
                  path="/students/:id/edit"
                  element={
                    <ProtectedRoute allowedRoles={["admin", "staff"]}>
                      <StudentEditForm />
                    </ProtectedRoute>
                  }
                />

                <Route
                  path="/fee-payment"
                  element={
                    <ProtectedRoute
                      allowedRoles={["admin", "staff", "accountant"]}
                    >
                      <FeePayment />
                    </ProtectedRoute>
                  }
                />

                <Route
                  path="/refund"
                  element={
                    <ProtectedRoute allowedRoles={["admin", "accountant"]}>
                      <Refund />
                    </ProtectedRoute>
                  }
                />

                <Route path="/transactions" element={<Transactions />} />
                <Route
                  path="/due-students"
                  element={
                    <ProtectedRoute allowedRoles={["admin", "accountant"]}>
                      <DueStudents />
                    </ProtectedRoute>
                  }
                />

                <Route path="/reports" element={<Reports />} />
                <Route
                  path="/users"
                  element={
                    <ProtectedRoute allowedRoles={["admin"]}>
                      <ManageUsers />
                    </ProtectedRoute>
                  }
                />
              </Route>

              {/* Catch-all Route */}
              <Route path="*" element={<NotFound />} />
            </Routes>
          </BrowserRouter>
        </ErrorBoundary>
      </TooltipProvider>
    </AuthProvider>
  </QueryClientProvider>
);

export default App;
