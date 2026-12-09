import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { api } from '../lib/api';
import { useAuthStore, UserProfile } from '../store/authStore';

const PRIVATE_QUERY_KEYS = ['me', 'my-tickets', 'organizer-tickets', 'organizer-events'];

export function useAuth() {
  const { user, token, clearAuth, setAuth, updateUser } = useAuthStore();
  const queryClient = useQueryClient();

  const clearUserScopedCache = () => {
    PRIVATE_QUERY_KEYS.forEach((key) => {
      queryClient.removeQueries({ queryKey: [key] });
    });
    if (typeof window !== 'undefined') {
      localStorage.removeItem('vybetix-query-cache');
    }
  };

  const loginMutation = useMutation({
    mutationFn: async (credentials: { email: string; password: string; fullName?: string }) => {
      const res = await api.post('/api/auth/login', credentials);
      return res.data.data as { user: UserProfile; token: string; refreshToken: string; expiresAt: number };
    },
    onSuccess: (data) => {
      clearUserScopedCache();
      setAuth(data.user, data.token, data.refreshToken, data.expiresAt);
    }
  });

  const registerMutation = useMutation({
    mutationFn: async (userData: {
      email: string;
      password: string;
      fullName: string;
      phone: string;
      role: 'buyer' | 'organizer';
      business_name?: string;
      bank_name?: string;
      account_number?: string;
      account_name?: string;
    }) => {
      const res = await api.post('/api/auth/register', userData);
      // API returns { user, session } — extract token from session
      const { user: createdUser, session } = res.data.data as {
        user: UserProfile;
        session: { access_token: string; refresh_token?: string; expires_at?: number } | null;
      };
      return {
        user: createdUser,
        token: session?.access_token ?? '',
        refreshToken: session?.refresh_token,
        expiresAt: session?.expires_at,
      };
    },
    onSuccess: (data) => {
      clearUserScopedCache();
      setAuth(data.user, data.token, data.refreshToken, data.expiresAt);
    }
  });

  const updateProfileMutation = useMutation({
    mutationFn: async (updatedData: {
      fullName: string;
      phone: string;
      businessName?: string;
      bankName?: string;
      accountNumber?: string;
      accountName?: string;
    }) => {
      const res = await api.patch('/api/auth/profile', updatedData);
      return res.data.data as UserProfile & { organizerProfile?: any };
    },
    onSuccess: (data) => {
      updateUser({
        full_name: data.full_name,
        phone: data.phone,
        avatar_url: data.avatar_url,
        is_banned: data.is_banned
      });
      queryClient.invalidateQueries({ queryKey: ['me'] });
    }
  });

  const forgotPasswordMutation = useMutation({
    mutationFn: async (email: string) => {
      const res = await api.post('/api/auth/forgot-password', { email });
      return res.data;
    }
  });

  const resetPasswordMutation = useMutation({
    mutationFn: async ({ password, token: resetToken }: { password: string; token: string }) => {
      const res = await api.post('/api/auth/update-password', { password }, {
        headers: { Authorization: `Bearer ${resetToken}` }
      });
      return res.data;
    }
  });

  const logout = () => {
    clearAuth();
    clearUserScopedCache();
    queryClient.clear();
    if (typeof window !== 'undefined') {
      localStorage.removeItem('vybetix-query-cache');
      window.location.href = '/';
    }
  };

  return {
    user,
    token,
    isAuthenticated: !!token && !!user,
    login: loginMutation.mutateAsync,
    isLoggingIn: loginMutation.isPending,
    loginError: loginMutation.error,
    register: registerMutation.mutateAsync,
    isRegistering: registerMutation.isPending,
    registerError: registerMutation.error,
    updateProfile: updateProfileMutation.mutateAsync,
    isUpdatingProfile: updateProfileMutation.isPending,
    updateProfileError: updateProfileMutation.error,
    forgotPassword: forgotPasswordMutation.mutateAsync,
    isForgottingPassword: forgotPasswordMutation.isPending,
    resetPassword: resetPasswordMutation.mutateAsync,
    isResettingPassword: resetPasswordMutation.isPending,
    logout
  };
}

export function useMe() {
  const { token, user } = useAuthStore();
  return useQuery({
    queryKey: ['me', user?.id || 'guest'],
    queryFn: async () => {
      const res = await api.get('/api/auth/me');
      return res.data.data as UserProfile & { organizerProfile?: any };
    },
    enabled: !!token && !!user?.id,
    staleTime: 1000 * 60 * 10, // 10 minutes cache buffer
    gcTime: 1000 * 60 * 15
  });
}
