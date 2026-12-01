import React from "react";
import { NavLink, useNavigate } from "react-router-dom";
import Logo from "../../assets/favicon.svg?react";
import {
  LayoutDashboard,
  Users,
  CreditCard,
  Receipt,
  FileText,
  Settings,
  LogOut,
  AlertCircle,
  IndianRupee, // ADD THIS IMPORT
} from "lucide-react";
import { useAuth } from "@/contexts/AuthContext";
import { cn } from "@/lib/utils";

const Sidebar: React.FC = () => {
  const { user, logout, hasRole } = useAuth();
  const navigate = useNavigate();

  const handleLogout = () => {
    logout();
    navigate("/login");
  };

  const navItems = [
    {
      to: "/dashboard",
      icon: LayoutDashboard,
      label: "Dashboard",
      roles: ["admin", "staff", "accountant", "viewer"],
    },
    {
      to: "/students",
      icon: Users,
      label: "Students",
      roles: ["admin", "staff", "accountant", "viewer"],
    },
    {
      to: "/fee-payment",
      icon: CreditCard,
      label: "Fee Payment",
      roles: ["admin", "staff", "accountant"],
    },
    {
      to: "/refund",
      icon: IndianRupee, 
      label: "Refund",
      roles: ["admin", "accountant"],
    },
    {
      to: "/transactions",
      icon: Receipt,
      label: "Transactions",
      roles: ["admin", "staff", "accountant", "viewer"],
    },
    {
      to: "/due-students",
      icon: AlertCircle,
      label: "Due Students",
      roles: ["admin", "accountant"],
    },
    {
      to: "/reports",
      icon: FileText,
      label: "Reports",
      roles: ["admin", "staff", "accountant", "viewer"],
    },
    { to: "/users", icon: Settings, label: "Manage Users", roles: ["admin"] },
  ];

  // Add a guard clause to handle undefined user
  if (!user) {
    return (
      <aside className="fixed left-0 top-0 h-screen w-64 bg-sidebar flex flex-col z-50">
        <div className="flex items-center gap-3 px-6 py-5 border-b border-sidebar-border">
          <Logo className="w-12 h-12 text-sidebar-foreground" />
          <div>
            <h1 className="font-semibold text-sidebar-foreground text-lg">
              Office Automation
            </h1>
            <p className="text-xs text-sidebar-foreground/60">
              Management System
            </p>
          </div>
        </div>
        <div className="flex-1 flex items-center justify-center">
          <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-sidebar-foreground" />
        </div>
      </aside>
    );
  }

  // Consolidate name handling
  const userName = user.name || user.fullName || user.username || "User";
  const userInitial = userName.charAt(0).toUpperCase();

  return (
    <aside className="fixed left-0 top-0 h-screen w-64 bg-sidebar flex flex-col z-50">
      {/* Logo */}
      <div className="flex items-center gap-3 px-6 py-5 border-b border-sidebar-border">
        <Logo className="w-12 h-12 text-sidebar-foreground" />
        <div>
          <h1 className="font-semibold text-sidebar-foreground text-lg">
            Office Automation
          </h1>
          <p className="text-xs text-sidebar-foreground/60">
            Management System
          </p>
        </div>
      </div>

      {/* Navigation */}
      <nav className="flex-1 px-3 py-4 space-y-1 overflow-y-auto">
        {navItems.map((item) => {
          if (!hasRole(item.roles as any)) return null;

          return (
            <NavLink
              key={item.to}
              to={item.to}
              className={({ isActive }) =>
                cn("sidebar-link", isActive && "sidebar-link-active")
              }
            >
              <item.icon className="w-5 h-5" />
              <span>{item.label}</span>
            </NavLink>
          );
        })}
      </nav>

      {/* User Info & Logout */}
      <div className="border-t border-sidebar-border p-4">
        <div className="flex items-center gap-3 mb-3">
          <div className="w-9 h-9 rounded-full bg-primary flex items-center justify-center">
            <span className="text-sm font-medium text-sidebar-foreground">
              {user.name?.charAt(0) ||
                user.fullName?.charAt(0) ||
                user.username?.charAt(0) ||
                "U"}
            </span>
          </div>
          <div className="flex-1 min-w-0">
            <p className="text-sm font-medium text-sidebar-foreground truncate">
              {user.name || user.fullName || user.username || "User"}
            </p>
            <p className="text-xs text-sidebar-foreground/60 capitalize">
              {user.role || "Unknown"}
            </p>
          </div>
        </div>
        <button
          onClick={handleLogout}
          className="w-full flex items-center gap-3 px-3 py-2 rounded-md text-sidebar-foreground/80 hover:bg-sidebar-accent hover:text-sidebar-foreground transition-colors"
        >
          <LogOut className="w-5 h-5" />
          <span>Logout</span>
        </button>
      </div>
    </aside>
  );
};

export default Sidebar;