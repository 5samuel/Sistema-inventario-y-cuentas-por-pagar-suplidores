import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { usersService, type CreateUserInput } from './service';

export function useUsers() {
  return useQuery({
    queryKey: ['users', 'list'],
    queryFn: () => usersService.list(),
  });
}

export function useCreateUser() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (input: CreateUserInput) => usersService.create(input),
    onSuccess: async () => {
      await queryClient.invalidateQueries({ queryKey: ['users', 'list'] });
    },
  });
}

