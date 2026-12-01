// src/hooks/useTransactions.ts
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import api from '@/services/api';
import { CreateTransactionDto } from '@/types';
import { useToast } from './use-toast';

export const useTransactions = (params?: any) => {
  return useQuery({
    queryKey: ['transactions', params],
    queryFn: () => api.getTransactions(params),
  });
};

export const useCreateTransaction = () => {
  const queryClient = useQueryClient();
  const { toast } = useToast();

  return useMutation({
    mutationFn: (transaction: CreateTransactionDto) => api.createTransaction(transaction),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['transactions'] });
      queryClient.invalidateQueries({ queryKey: ['students'] });
      queryClient.invalidateQueries({ queryKey: ['dashboardStats'] });
      queryClient.invalidateQueries({ queryKey: ['dueStudents'] });
      queryClient.invalidateQueries({ queryKey: ['advanceStudents'] });
    },
    onError: (error: unknown) => {
      const message = (error as Error)?.message || 'Failed to create transaction';
      toast({
        title: 'Error',
        description: message,
        variant: 'destructive',
      });
    },
  });
};

export const useStudentTransactions = (studentId: string) => {
  const { toast } = useToast();
  
  const query = useQuery({
    queryKey: ['studentTransactions', studentId],
    queryFn: () => api.getTransactions({ studentId }),
    enabled: !!studentId, // Only run query when studentId is available
  });

  if (query.error) {
    const message = (query.error as Error)?.message || 'Failed to load student transactions';
    toast({
      title: 'Error',
      description: message,
      variant: 'destructive',
    });
  }

  return query;
};
