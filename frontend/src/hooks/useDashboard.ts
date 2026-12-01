// src/hooks/useDashboard.ts - UPDATE THESE HOOKS
// src/hooks/useDashboard.ts
import { useQuery } from "@tanstack/react-query";
import api from "@/services/api";
import { useToast } from "@/hooks/use-toast"; // or wherever your useToast hook is located
import { useEffect } from "react";

export const useDashboardStats = () => {
  const { toast } = useToast();

  const query = useQuery({
    queryKey: ["dashboardStats"],
    queryFn: async () => {
      try {
        const res = await api.getDashboardStats();
        // Return the transformed data from the API
        return res.data || {
          totalStudents: 0,
          activeStudents: 0,
          totalFeesCollected: 0,
          totalDueAmount: 0,
          totalAdvanceAmount: 0,
          studentsWithDues: 0,
          studentsWithAdvance: 0,
        };
      } catch (error) {
        console.error("Failed to fetch dashboard stats:", error);
        return {
          totalStudents: 0,
          activeStudents: 0,
          totalFeesCollected: 0,
          totalDueAmount: 0,
          totalAdvanceAmount: 0,
          studentsWithDues: 0,
          studentsWithAdvance: 0,
        };
      }
    },
  });

  useEffect(() => {
    if (query.error) {
      const message = (query.error as Error)?.message || "Failed to load dashboard stats";
      toast({
        title: "Error",
        description: message,
        variant: "destructive",
      });
    }
  }, [query.error, toast]);

  return query;
};

export const useDepartmentStats = () => {
  const { toast } = useToast();

  const query = useQuery({
    queryKey: ["departmentStats"],
    queryFn: async () => {
      try {
        const res = await api.getDepartmentStats();
        // Return the transformed data from the API
        return res.data || [];
      } catch (error) {
        console.error("Failed to fetch department stats:", error);
        return [];
      }
    },
  });

  useEffect(() => {
    if (query.error) {
      const message = (query.error as Error)?.message || "Failed to load department stats";
      toast({
        title: "Error",
        description: message,
        variant: "destructive",
      });
    }
  }, [query.error, toast]);

  return query;
};

export const useMonthlyCollections = () => {
  const { toast } = useToast();

  const query = useQuery({
    queryKey: ["monthlyCollections"],
    queryFn: async () => {
      try {
        const res = await api.getMonthlyCollections();
        // Return the transformed data from the API
        return res.data || [];
      } catch (error) {
        console.error("Failed to fetch monthly collections:", error);
        return [];
      }
    },
  });

  useEffect(() => {
    if (query.error) {
      const message = (query.error as Error)?.message || "Failed to load monthly collections";
      toast({
        title: "Error",
        description: message,
        variant: "destructive",
      });
    }
  }, [query.error, toast]);

  return query;
};

export const useRecentTransactions = () => {
  const { toast } = useToast();

  const query = useQuery({
    queryKey: ["RecentTransactions"],
    queryFn: async () => {
      try {
        const res = await api.getRecentTransactions();
        // Return the transformed data from the API
        return res.data || [];
      } catch (error) {
        console.error("Failed to Load Recent Transactions :", error);
        return [];
      }
    },
  });

  useEffect(() => {
    if (query.error) {
      const message = (query.error as Error)?.message || "Failed to load recent transactions";
      toast({
        title: "Error",
        description: message,
        variant: "destructive",
      });
    }
  }, [query.error, toast]);

  return query;
};