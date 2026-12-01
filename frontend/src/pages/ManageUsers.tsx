import React, { useEffect, useState } from "react";
import {
  Plus,
  Edit,
  Trash2,
  Shield,
  User as UserIcon,
  RefreshCw,
} from "lucide-react";
import Header from "@/components/layout/Header";
import DataTable from "@/components/shared/DataTable";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Card, CardContent } from "@/components/ui/card";
import { User, UserRole } from "@/types";
import { useToast } from "@/hooks/use-toast";
import api from "@/services/api";
import { Skeleton } from "@/components/ui/skeleton"; // Add this import

const ManageUsers: React.FC = () => {
  const { toast } = useToast();

  const [users, setUsers] = useState<User[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [isDialogOpen, setIsDialogOpen] = useState(false);
  const [editingUser, setEditingUser] = useState<User | null>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [deleteDialog, setDeleteDialog] = useState<{
    open: boolean;
    user: User | null;
  }>({
    open: false,
    user: null,
  });

  const [formData, setFormData] = useState({
    name: "",
    username: "",
    email: "",
    role: "staff" as UserRole,
    password: "",
  });

  const [formErrors, setFormErrors] = useState<Record<string, string>>({});

  // 🔹 Load users from backend
  useEffect(() => {
    loadUsers();
  }, []);

  const loadUsers = async () => {
    try {
      setIsLoading(true);
      const res = await api.getUsers();
      // Handle both array response and object with data property
      const usersData = Array.isArray(res) ? res : res.data || [];
      const normalizedUsers = usersData.map((u: any) => ({
        id: u._id || u.id,
        name: u.fullName || "",
        username: u.username || "",
        email: u.email || "",
        role: u.role || "staff",
        createdAt: u.createdAt || new Date().toISOString(),
      }));

      setUsers(normalizedUsers);
    } catch (error: any) {
      toast({
        title: "Error",
        description: error.message || "Failed to load users",
        variant: "destructive",
      });
    } finally {
      setIsLoading(false);
    }
  };

  const validateForm = (): boolean => {
    const errors: Record<string, string> = {};

    if (!formData.name.trim()) {
      errors.name = "Name is required";
    }

    if (!formData.username.trim()) {
      errors.username = "Username is required";
    } else if (
      users.some(
        (u) =>
          u.username === formData.username &&
          (!editingUser || u.id !== editingUser.id),
      )
    ) {
      errors.username = "Username already exists";
    }

    if (!formData.email.trim()) {
      errors.email = "Email is required";
    } else if (!/^\S+@\S+\.\S+$/.test(formData.email)) {
      errors.email = "Invalid email format";
    } else if (
      users.some(
        (u) =>
          u.email === formData.email &&
          (!editingUser || u.id !== editingUser.id),
      )
    ) {
      errors.email = "Email already exists";
    }

    if (!editingUser && !formData.password) {
      errors.password = "Password is required";
    } else if (!editingUser && formData.password.length < 6) {
      errors.password = "Password must be at least 6 characters";
    }

    setFormErrors(errors);
    return Object.keys(errors).length === 0;
  };

  const handleOpenDialog = (user?: User) => {
    if (user) {
      setEditingUser(user);
      setFormData({
        name: user.name ?? "",
        username: user.username ?? "",
        email: user.email ?? "",
        role: user.role ?? "staff",
        password: "",
      });
    } else {
      setEditingUser(null);
      setFormData({
        name: "",
        username: "",
        email: "",
        role: "staff",
        password: "",
      });
    }
    setFormErrors({});
    setIsDialogOpen(true);
  };

  // 🔹 Create / Update user
  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();

    if (!validateForm()) {
      return;
    }

    setIsSubmitting(true);

    try {
      if (editingUser) {
        // Update user - remove username from update if it shouldn't be changed
        const updateData = {
          fullName: formData.name,
          email: formData.email,
          role: formData.role,
          ...(formData.password && { password: formData.password }),
        };

        const res = await api.updateUser(editingUser.id, updateData);
        const apiUser = res.data; // ✅ FIX

        const updatedUser = {
          ...apiUser,
          id: apiUser.id,
          name: apiUser.fullName, // ✅ FIX
        };

        setUsers((prev) =>
          prev.map((u) => (u.id === updatedUser.id ? updatedUser : u)),
        );

        toast({
          title: "User Updated",
          description: `${formData.name}'s account has been updated.`,
        });
      } else {
        // Create new user - use the correct payload structure
        const userPayload = {
          name: formData.name,
          username: formData.username,
          email: formData.email,
          password: formData.password,
          role: formData.role,
        };

        console.log("Creating user payload:", userPayload);

        const res = await api.createUser(userPayload);
        console.log("Create user response:", res);

        const newUser = res.data || res;
        console.log("New user data:", newUser);

        // Ensure the user object has the expected structure
        const formattedUser = {
          id: newUser.id || newUser._id,
          name: newUser.fullName || newUser.name,
          username: newUser.username,
          email: newUser.email,
          role: newUser.role,
          createdAt: newUser.createdAt || new Date().toISOString(),
        };

        setUsers((prev) => [...prev, formattedUser]);

        toast({
          title: "User Created",
          description: `Account for ${formData.name} has been created.`,
        });
      }

      setIsDialogOpen(false);
      setFormData({
        name: "",
        username: "",
        email: "",
        role: "staff",
        password: "",
      });
      setEditingUser(null);
    } catch (error: any) {
      console.error("User operation error:", error);
      toast({
        title: "Error",
        description:
          error.message ||
          "Operation failed. Please check if you have admin privileges.",
        variant: "destructive",
      });
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleDelete = (user: User) => {
    setDeleteDialog({ open: true, user });
  };

  // 🔹 Delete user
  const confirmDelete = async () => {
    if (!deleteDialog.user) return;

    try {
      await api.deleteUser(deleteDialog.user.id);
      setUsers(users.filter((u) => u.id !== deleteDialog.user!.id));

      toast({
        title: "User Deleted",
        description: `${deleteDialog.user.name}'s account has been removed.`,
      });
    } catch (error: any) {
      toast({
        title: "Error",
        description:
          error.response?.data?.message ||
          error.message ||
          "Failed to delete user",
        variant: "destructive",
      });
    } finally {
      setDeleteDialog({ open: false, user: null });
    }
  };

  const getRoleBadgeColor = (role: UserRole) => {
    const colors: Record<UserRole, string> = {
      admin: "bg-primary/10 text-primary",
      staff: "bg-accent/10 text-accent",
      accountant: "bg-success/10 text-success",
      viewer: "bg-muted text-muted-foreground",
    };
    return colors[role] || "bg-muted text-muted-foreground";
  };

  const getRoleIconColor = (role: UserRole) => {
    const colors: Record<UserRole, string> = {
      admin: "text-primary",
      staff: "text-accent",
      accountant: "text-success",
      viewer: "text-muted-foreground",
    };
    return colors[role] || "text-muted-foreground";
  };

  const columns = [
    {
      key: "name",
      header: "User",
      render: (user: User) => (
        <div className="flex items-center gap-3">
          <div
            className={`w-10 h-10 rounded-full ${getRoleBadgeColor(user.role)} flex items-center justify-center`}
          >
            {user.role === "admin" ? (
              <Shield className="w-5 h-5" />
            ) : (
              <UserIcon className="w-5 h-5" />
            )}
          </div>
          <div>
            <p className="font-medium">{user.name}</p>
            <p className="text-xs text-muted-foreground">@{user.username}</p>
          </div>
        </div>
      ),
    },
    { key: "email", header: "Email" },
    {
      key: "role",
      header: "Role",
      render: (user: User) => (
        <span
          className={`px-2.5 py-1 rounded-full text-xs font-medium capitalize ${getRoleBadgeColor(user.role)}`}
        >
          {user.role}
        </span>
      ),
    },
    {
      key: "createdAt",
      header: "Created",
      render: (user: User) => {
        try {
          return new Date(user.createdAt).toLocaleDateString();
        } catch {
          return "Invalid date";
        }
      },
    },
    {
      key: "actions",
      header: "Actions",
      render: (user: User) => (
        <div className="flex items-center gap-2">
          <Button
            variant="ghost"
            size="icon"
            onClick={() => handleOpenDialog(user)}
            title="Edit user"
          >
            <Edit className="w-4 h-4" />
          </Button>
          {user.role !== "admin" && (
            <Button
              variant="ghost"
              size="icon"
              onClick={() => handleDelete(user)}
              className="text-destructive hover:text-destructive hover:bg-destructive/10"
              title="Delete user"
            >
              <Trash2 className="w-4 h-4" />
            </Button>
          )}
        </div>
      ),
    },
  ];

  if (isLoading) {
    return (
      <div className="page-container">
        <Header
          title="Manage Users"
          subtitle="Create and manage system users"
        />
        <div className="content-container space-y-6">
          <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
            {[1, 2, 3, 4].map((i) => (
              <Card key={i}>
                <CardContent className="pt-6">
                  <Skeleton className="h-8 w-8 rounded-full" />
                  <Skeleton className="h-6 w-16 mt-2" />
                  <Skeleton className="h-4 w-12 mt-1" />
                </CardContent>
              </Card>
            ))}
          </div>
          <Skeleton className="h-10 w-32 ml-auto" />
          <div className="space-y-2">
            {[1, 2, 3, 4, 5].map((i) => (
              <Skeleton key={i} className="h-16 w-full" />
            ))}
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="page-container">
      <Header title="Manage Users" subtitle="Create and manage system users" />

      <div className="content-container space-y-6 animate-fade-in">
        {/* Role Overview */}
        <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
          {(["admin", "staff", "accountant", "viewer"] as UserRole[]).map(
            (role) => (
              <Card key={role}>
                <CardContent className="pt-6">
                  <div className="flex items-center gap-3">
                    <div
                      className={`p-2 rounded-full ${getRoleBadgeColor(role)}`}
                    >
                      {role === "admin" ? (
                        <Shield
                          className={`w-6 h-6 ${getRoleIconColor(role)}`}
                        />
                      ) : (
                        <UserIcon
                          className={`w-6 h-6 ${getRoleIconColor(role)}`}
                        />
                      )}
                    </div>
                    <div>
                      <p className="text-2xl font-bold">
                        {users.filter((u) => u.role === role).length}
                      </p>
                      <p className="text-sm text-muted-foreground capitalize">
                        {role}s
                      </p>
                    </div>
                  </div>
                </CardContent>
              </Card>
            ),
          )}
        </div>

        <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4">
          <div>
            <h3 className="text-lg font-semibold">User Accounts</h3>
            <p className="text-sm text-muted-foreground">
              Total {users.length} user{users.length !== 1 ? "s" : ""}
            </p>
          </div>
          <div className="flex gap-2">
            <Button variant="outline" onClick={loadUsers} size="sm">
              <RefreshCw className="w-4 h-4 mr-2" />
              Refresh
            </Button>
            <Button onClick={() => handleOpenDialog()}>
              <Plus className="w-4 h-4 mr-2" />
              Add User
            </Button>
          </div>
        </div>

        <DataTable
          data={users}
          columns={columns}
          searchPlaceholder="Search users..."
          searchKeys={["name", "username", "email"]}
          pageSize={10}
        />
      </div>

      {/* Add/Edit User Dialog */}
      <Dialog open={isDialogOpen} onOpenChange={setIsDialogOpen}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>
              {editingUser ? "Edit User" : "Add New User"}
            </DialogTitle>
            <DialogDescription>
              {editingUser
                ? "Update user information and permissions."
                : "Create a new user account with role-based access."}
            </DialogDescription>
          </DialogHeader>

          <form onSubmit={handleSubmit} className="space-y-4">
            <div className="space-y-2">
              <Label htmlFor="name">Full Name *</Label>
              <Input
                id="name"
                value={formData.name}
                onChange={(e) =>
                  setFormData({ ...formData, name: e.target.value })
                }
                placeholder="Enter full name"
                className={formErrors.name ? "border-destructive" : ""}
              />
              {formErrors.name && (
                <p className="text-sm text-destructive">{formErrors.name}</p>
              )}
            </div>

            <div className="space-y-2">
              <Label htmlFor="username">Username *</Label>
              <Input
                id="username"
                value={formData.username}
                onChange={(e) =>
                  setFormData({ ...formData, username: e.target.value })
                }
                placeholder="Enter username"
                disabled={!!editingUser} // Username usually shouldn't be changed
                className={formErrors.username ? "border-destructive" : ""}
              />
              {formErrors.username && (
                <p className="text-sm text-destructive">
                  {formErrors.username}
                </p>
              )}
            </div>

            <div className="space-y-2">
              <Label htmlFor="email">Email *</Label>
              <Input
                id="email"
                type="email"
                value={formData.email}
                onChange={(e) =>
                  setFormData({ ...formData, email: e.target.value })
                }
                placeholder="Enter email address"
                className={formErrors.email ? "border-destructive" : ""}
              />
              {formErrors.email && (
                <p className="text-sm text-destructive">{formErrors.email}</p>
              )}
            </div>

            <div className="space-y-2">
              <Label htmlFor="role">Role *</Label>
              <Select
                value={formData.role}
                onValueChange={(value) =>
                  setFormData({ ...formData, role: value as UserRole })
                }
              >
                <SelectTrigger>
                  <SelectValue placeholder="Select role" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="admin">Admin</SelectItem>
                  <SelectItem value="staff">Staff</SelectItem>
                  <SelectItem value="accountant">Accountant</SelectItem>
                  <SelectItem value="viewer">Viewer</SelectItem>
                </SelectContent>
              </Select>
            </div>

            <div className="space-y-2">
              <Label htmlFor="password">
                {editingUser
                  ? "New Password (leave empty to keep current)"
                  : "Password *"}
              </Label>
              <Input
                id="password"
                type="password"
                value={formData.password}
                onChange={(e) =>
                  setFormData({ ...formData, password: e.target.value })
                }
                placeholder={
                  editingUser
                    ? "Enter new password"
                    : "Enter password (min. 6 characters)"
                }
                className={formErrors.password ? "border-destructive" : ""}
              />
              {formErrors.password && (
                <p className="text-sm text-destructive">
                  {formErrors.password}
                </p>
              )}
            </div>

            <DialogFooter>
              <Button
                type="button"
                variant="outline"
                onClick={() => setIsDialogOpen(false)}
                disabled={isSubmitting}
              >
                Cancel
              </Button>
              <Button type="submit" disabled={isSubmitting}>
                {isSubmitting ? (
                  <>
                    <RefreshCw className="w-4 h-4 mr-2 animate-spin" />
                    {editingUser ? "Updating..." : "Creating..."}
                  </>
                ) : editingUser ? (
                  "Update User"
                ) : (
                  "Create User"
                )}
              </Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>

      {/* Delete Confirmation Dialog */}
      <Dialog
        open={deleteDialog.open}
        onOpenChange={(open) => setDeleteDialog({ open, user: null })}
      >
        <DialogContent>
          <DialogHeader>
            <DialogTitle className="text-destructive">Delete User</DialogTitle>
            <DialogDescription>
              Are you sure you want to delete{" "}
              <strong>{deleteDialog.user?.name}</strong>?
              <br />
              <span className="text-destructive font-medium">
                This action cannot be undone.
              </span>
            </DialogDescription>
          </DialogHeader>
          <DialogFooter>
            <Button
              variant="outline"
              onClick={() => setDeleteDialog({ open: false, user: null })}
            >
              Cancel
            </Button>
            <Button variant="destructive" onClick={confirmDelete}>
              Delete User
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
};

export default ManageUsers;
