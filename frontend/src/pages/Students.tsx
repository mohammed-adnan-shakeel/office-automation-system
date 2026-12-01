import React, { useState, useEffect, useCallback } from "react";
import { useNavigate } from "react-router-dom";
import { Plus, Eye, Edit, Trash2, Filter, ChevronLeft, ChevronRight, Search, X } from "lucide-react";
import Header from "@/components/layout/Header";
import DataTable from "@/components/shared/DataTable";
import StatusBadge from "@/components/shared/StatusBadge";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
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
import { useStudents, useDeleteStudent } from "@/hooks/useStudents";
import { Student } from "@/types";
import { useAuth } from "@/contexts/AuthContext";
import { debounce } from "lodash";

const Students: React.FC = () => {
  const navigate = useNavigate();
  const { hasRole } = useAuth();
  
  // State for pagination and filters
  const [currentPage, setCurrentPage] = useState(1);
  const [pageSize, setPageSize] = useState(8);
  const [departmentFilter, setDepartmentFilter] = useState<string>("all");
  const [statusFilter, setStatusFilter] = useState<string>("all");
  const [searchTerm, setSearchTerm] = useState<string>("");
  const [deleteDialog, setDeleteDialog] = useState<{
    open: boolean;
    student: Student | null;
  }>({
    open: false,
    student: null,
  });

  // Create a debounced search function
  const debouncedSearch = useCallback(
    debounce((term: string) => {
      setSearchTerm(term);
      setCurrentPage(1); // Reset to first page when searching
    }, 500), // 500ms delay
    []
  );

  // Cleanup debounce on unmount
  useEffect(() => {
    return () => {
      debouncedSearch.cancel();
    };
  }, [debouncedSearch]);

  // Fetch data with current pagination and filters - INCLUDING SEARCH
  const { data, isLoading, error, refetch } = useStudents({
    page: currentPage,
    limit: pageSize,
    department: departmentFilter !== "all" ? departmentFilter : undefined,
    status: statusFilter !== "all" ? statusFilter : undefined,
    search: searchTerm || undefined, // Send search term to server
  });

  const deleteStudentMutation = useDeleteStudent();

  const canEdit = hasRole(["admin", "staff"]);
  const canDelete = hasRole(["admin"]);

  const formatCurrency = (value: number) => {
    return new Intl.NumberFormat("en-IN", {
      style: "currency",
      currency: "INR",
      maximumFractionDigits: 0,
    }).format(value);
  };

  // Extract data from API response
  const students = data?.data || [];
  const totalStudents = data?.total || 0;
  const totalPages = data?.totalPages || 1;
  const hasNextPage = data?.hasNextPage || false;
  const hasPrevPage = data?.hasPrevPage || false;

  const handleDelete = (student: Student) => {
    setDeleteDialog({ open: true, student });
  };

  const confirmDelete = () => {
    if (deleteDialog.student) {
      deleteStudentMutation.mutate(deleteDialog.student.id, {
        onSuccess: () => {
          refetch();
        },
      });
      setDeleteDialog({ open: false, student: null });
    }
  };

  // Handle filter changes
  const handleDepartmentChange = (value: string) => {
    setDepartmentFilter(value);
    setCurrentPage(1);
  };

  const handleStatusChange = (value: string) => {
    setStatusFilter(value);
    setCurrentPage(1);
  };

  // Handle page size change
  const handlePageSizeChange = (value: string) => {
    setPageSize(parseInt(value));
    setCurrentPage(1);
  };

  // Handle search input change
  const handleSearchInputChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const value = e.target.value;
    debouncedSearch(value);
  };

  // Clear search
  const handleClearSearch = () => {
    setSearchTerm("");
    debouncedSearch.cancel();
    setCurrentPage(1);
  };

  // Pagination controls
  const goToPreviousPage = () => {
    if (hasPrevPage) {
      setCurrentPage(prev => prev - 1);
    }
  };

  const goToNextPage = () => {
    if (hasNextPage) {
      setCurrentPage(prev => prev + 1);
    }
  };

  // Generate page numbers for pagination
  const getPageNumbers = () => {
    const pages = [];
    const maxVisiblePages = 5;
    
    if (totalPages <= maxVisiblePages) {
      for (let i = 1; i <= totalPages; i++) {
        pages.push(i);
      }
    } else {
      let startPage = Math.max(1, currentPage - 2);
      let endPage = Math.min(totalPages, currentPage + 2);
      
      if (currentPage <= 3) {
        endPage = Math.min(maxVisiblePages, totalPages);
      } else if (currentPage >= totalPages - 2) {
        startPage = totalPages - maxVisiblePages + 1;
      }
      
      for (let i = startPage; i <= endPage; i++) {
        pages.push(i);
      }
    }
    
    return pages;
  };

  if (isLoading) {
    return (
      <div className="page-container">
        <Header title="Students" subtitle="Loading..." />
        <div className="content-container flex items-center justify-center">
          <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-primary" />
        </div>
      </div>
    );
  }

  if (error) {
    return (
      <div className="page-container">
        <Header title="Students" subtitle="Error loading data" />
        <div className="content-container flex items-center justify-center flex-col gap-4">
          <p className="text-destructive">
            Failed to load students. Please try again.
          </p>
          <Button onClick={() => refetch()}>Retry</Button>
        </div>
      </div>
    );
  }

  const columns = [
    {
      key: "registerNo",
      header: "Reg. No",
      render: (student: Student) => (
        <span className="font-mono font-medium text-sm">{student.registerNo}</span>
      ),
    },
    {
      key: "name",
      header: "Name",
      render: (student: Student) => (
        <div>
          <p className="font-medium">{student.name}</p>
          <p className="text-xs text-muted-foreground truncate max-w-[200px]">
            {student.email}
          </p>
        </div>
      ),
    },
    {
      key: "department",
      header: "Dept",
      render: (student: Student) => (
        <span className="font-medium">{student.department}</span>
      ),
    },
    {
      key: "year",
      header: "Year/Sem",
      render: (student: Student) => `${student.year}/${student.semester}`,
    },
    {
      key: "dueFees",
      header: "Fee Status",
      render: (student: Student) => {
        if (student.dueFees > 0) {
          return (
            <div className="min-w-[120px]">
              <StatusBadge
                status="due"
                label={`Due: ${formatCurrency(student.dueFees)}`}
              />
            </div>
          );
        }
        if (student.advanceFees > 0) {
          return (
            <div className="min-w-[120px]">
              <StatusBadge
                status="advance"
                label={`Adv: ${formatCurrency(student.advanceFees)}`}
              />
            </div>
          );
        }
        return <StatusBadge status="paid" />;
      },
    },
    {
      key: "status",
      header: "Status",
      render: (student: Student) => <StatusBadge status={student.status} />,
    },
    {
      key: "actions",
      header: "Actions",
      render: (student: Student) => (
        <div className="flex items-center gap-1">
          {canEdit && (
            <Button
              variant="ghost"
              size="icon"
              onClick={(e) => {
                e.stopPropagation();
                navigate(`/students/${student.id}/edit`);
              }}
              title="Edit Student"
              className="h-8 w-8"
            >
              <Edit className="w-4 h-4" />
            </Button>
          )}
          {canDelete && (
            <Button
              variant="ghost"
              size="icon"
              onClick={(e) => {
                e.stopPropagation();
                handleDelete(student);
              }}
              className="h-8 w-8 text-destructive hover:text-destructive hover:bg-destructive/10"
              title="Delete Student"
            >
              <Trash2 className="w-4 h-4" />
            </Button>
          )}
        </div>
      ),
    },
  ];

  return (
    <div className="page-container">
      <Header
        title="Students"
        subtitle={`Showing ${searchTerm ? "search results" : "page"} ${currentPage} of ${totalPages} (${totalStudents} total ${searchTerm ? "found" : "students"})`}
      />

      <div className="content-container space-y-4 animate-fade-in">
        {/* Filters and Actions */}
        <div className="flex flex-col sm:flex-row gap-4 justify-between">
          <div className="flex flex-wrap items-center gap-3">
            <Filter className="w-4 h-4 text-muted-foreground" />
            
            {/* Search Input */}
            <div className="relative w-64">
              <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 w-4 h-4 text-muted-foreground" />
              <Input
                placeholder="Search name, reg. no, roll no, email..."
                onChange={handleSearchInputChange}
                className="pl-10 pr-10"
                defaultValue={searchTerm}
              />
              {searchTerm && (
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
            
            <Select
              value={departmentFilter}
              onValueChange={handleDepartmentChange}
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

            <Select value={statusFilter} onValueChange={handleStatusChange}>
              <SelectTrigger className="w-32">
                <SelectValue placeholder="Status" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="all">All Status</SelectItem>
                <SelectItem value="active">Active</SelectItem>
                <SelectItem value="inactive">Inactive</SelectItem>
              </SelectContent>
            </Select>
          </div>

          {canEdit && (
            <Button onClick={() => navigate("/students/new")} className="whitespace-nowrap">
              <Plus className="w-4 h-4 mr-2" />
              Add Student
            </Button>
          )}
        </div>

        {/* Data Table */}
        <div className="border rounded-lg overflow-hidden">
          {searchTerm && (
            <div className="px-4 py-2 bg-muted/50 border-b">
              <p className="text-sm text-muted-foreground">
                Search results for "<span className="font-medium">{searchTerm}</span>": {totalStudents} students found
              </p>
            </div>
          )}
          <DataTable
            data={students}
            columns={columns}
            onRowClick={(student) => navigate(`/students/${student.id}`)}
            className="min-h-[400px]"
          />
        </div>

        {/* Pagination Controls */}
        {totalStudents > 0 && (
          <div className="flex flex-col sm:flex-row items-center justify-between gap-4 border-t pt-4">
            <div className="text-sm text-muted-foreground">
              Showing {((currentPage - 1) * pageSize) + 1} to {Math.min(currentPage * pageSize, totalStudents)} of {totalStudents} students
            </div>
            
            {totalPages > 1 && (
              <div className="flex items-center gap-2">
                <Button
                  variant="outline"
                  size="sm"
                  onClick={goToPreviousPage}
                  disabled={!hasPrevPage}
                  className="h-8 px-3"
                >
                  <ChevronLeft className="w-4 h-4 mr-1" />
                  Previous
                </Button>
                
                <div className="flex items-center gap-1">
                  {getPageNumbers().map(pageNum => (
                    <Button
                      key={pageNum}
                      variant={currentPage === pageNum ? "default" : "outline"}
                      size="sm"
                      className={`h-8 w-8 p-0 ${currentPage === pageNum ? 'font-bold' : ''}`}
                      onClick={() => setCurrentPage(pageNum)}
                    >
                      {pageNum}
                    </Button>
                  ))}
                  
                  {totalPages > 5 && currentPage < totalPages - 2 && (
                    <span className="px-2">...</span>
                  )}
                  
                  {totalPages > 5 && currentPage < totalPages - 2 && (
                    <Button
                      variant="outline"
                      size="sm"
                      className="h-8 w-8 p-0"
                      onClick={() => setCurrentPage(totalPages)}
                    >
                      {totalPages}
                    </Button>
                  )}
                </div>
                
                <Button
                  variant="outline"
                  size="sm"
                  onClick={goToNextPage}
                  disabled={!hasNextPage}
                  className="h-8 px-3"
                >
                  Next
                  <ChevronRight className="w-4 h-4 ml-1" />
                </Button>
              </div>
            )}
          </div>
        )}

        {totalStudents === 0 && (
          <div className="text-center py-12 border rounded-lg">
            {searchTerm ? (
              <>
                <p className="text-lg font-medium mb-2">No students found</p>
                <p className="text-muted-foreground mb-4">
                  No students match your search for "<span className="font-medium">{searchTerm}</span>"
                </p>
                <Button variant="outline" onClick={handleClearSearch}>
                  Clear search
                </Button>
              </>
            ) : (
              <>
                <p className="text-lg font-medium mb-2">No students yet</p>
                <p className="text-muted-foreground mb-4">
                  Get started by adding your first student
                </p>
                {canEdit && (
                  <Button onClick={() => navigate("/students/new")}>
                    <Plus className="w-4 h-4 mr-2" />
                    Add Student
                  </Button>
                )}
              </>
            )}
          </div>
        )}
      </div>

      {/* Delete Confirmation Dialog */}
      <Dialog
        open={deleteDialog.open}
        onOpenChange={(open) => setDeleteDialog({ open, student: null })}
      >
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Delete Student</DialogTitle>
            <DialogDescription>
              Are you sure you want to delete {deleteDialog.student?.name} (Reg. No: {deleteDialog.student?.registerNo})?
              This action cannot be undone and will remove all associated fee records.
            </DialogDescription>
          </DialogHeader>
          <DialogFooter>
            <Button
              variant="outline"
              onClick={() => setDeleteDialog({ open: false, student: null })}
            >
              Cancel
            </Button>
            <Button 
              variant="destructive" 
              onClick={confirmDelete}
              disabled={deleteStudentMutation.isLoading}
            >
              {deleteStudentMutation.isLoading ? 'Deleting...' : 'Delete'}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
};

export default Students;