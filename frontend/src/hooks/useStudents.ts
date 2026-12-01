// src/hooks/useStudents.ts
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import api from '@/services/api';
import { Student, CreateStudentDto } from '@/types';
import { useToast } from './use-toast';

// Define the parameters type for getStudents
interface GetStudentsParams {
  page?: number;
  limit?: number;
  search?: string;
  department?: string;
  status?: string;
  year?: string;
}

export const useStudents = (params?: GetStudentsParams) => {
  return useQuery({
    queryKey: ['students', params],
    queryFn: () => api.getStudents(params),
    keepPreviousData: true,
    staleTime: 2 * 60 * 1000, // 2 minutes
    cacheTime: 5 * 60 * 1000, // 5 minutes
    onError: (error: any) => {
      console.error('Error fetching students:', error);
    },
  });
};

export const useStudent = (id: string) => {
  return useQuery({
    queryKey: ['student', id],
    queryFn: () => api.getStudent(id),
    enabled: !!id,
    staleTime: 5 * 60 * 1000,
    onError: (error: any) => {
      console.error(`Error fetching student ${id}:`, error);
    },
  });
};

export const useCreateStudent = () => {
  const queryClient = useQueryClient();
  const { toast } = useToast();

  return useMutation({
    mutationFn: (student: CreateStudentDto) => api.createStudent(student),
    onSuccess: (response) => {
      queryClient.invalidateQueries({ queryKey: ['students'] });
      queryClient.invalidateQueries({ queryKey: ['dashboard'] });
      
      toast({
        title: 'Success',
        description: 'Student created successfully',
      });
      
      return response;
    },
    onError: (error: any) => {
      console.error('Error creating student:', error);
      toast({
        title: 'Error',
        description: error.message || 'Failed to create student',
        variant: 'destructive',
      });
      throw error;
    },
  });
};

export const useUpdateStudent = () => {
  const queryClient = useQueryClient();
  const { toast } = useToast();

  return useMutation({
    mutationFn: ({ id, student }: { id: string; student: Partial<Student> }) => 
      api.updateStudent(id, student),
    onSuccess: (response, variables) => {
      queryClient.invalidateQueries({ queryKey: ['student', variables.id] });
      queryClient.invalidateQueries({ queryKey: ['students'] });
      
      toast({
        title: 'Success',
        description: 'Student updated successfully',
      });
      
      return response;
    },
    onError: (error: any) => {
      console.error('Error updating student:', error);
      toast({
        title: 'Error',
        description: error.message || 'Failed to update student',
        variant: 'destructive',
      });
      throw error;
    },
  });
};

export const useDeleteStudent = () => {
  const queryClient = useQueryClient();
  const { toast } = useToast();

  return useMutation({
    mutationFn: (id: string) => api.deleteStudent(id),
    onMutate: async (id: string) => {
      await queryClient.cancelQueries({ queryKey: ['students'] });
      const previousStudents = queryClient.getQueryData(['students']);
      
      queryClient.setQueryData(['students'], (oldData: any) => {
        if (!oldData) return oldData;
        
        return {
          ...oldData,
          data: oldData.data.filter((s: Student) => s.id !== id),
          total: oldData.total - 1,
        };
      });
      
      return { previousStudents };
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['students'] });
      queryClient.invalidateQueries({ queryKey: ['dashboard'] });
      
      toast({
        title: 'Success',
        description: 'Student deleted successfully',
      });
    },
    onError: (error: any, id: string, context: any) => {
      console.error('Error deleting student:', error);
      
      if (context?.previousStudents) {
        queryClient.setQueryData(['students'], context.previousStudents);
      }
      
      toast({
        title: 'Error',
        description: error.message || 'Failed to delete student',
        variant: 'destructive',
      });
      throw error;
    },
  });
};