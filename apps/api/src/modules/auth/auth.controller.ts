import { Request, Response } from 'express';
import { supabase } from '../../config/supabase';
import { success, error } from '../../utils/response';
import { AuthRequest, clearUserCache } from '../../middleware/auth';
import { z } from 'zod';
import { paystackClient } from '../../config/paystack';

// --- /api/auth/me Response Cache ---
// Caches full user+organizerProfile so page reloads don't hit Supabase every time.
// TTL: 10 minutes. Evicted on profile update or ban.
interface CachedMeRecord { data: any; cachedAt: number; }
const ME_CACHE = new Map<string, CachedMeRecord>();
const ME_CACHE_TTL_MS = 10 * 60 * 1000; // 10 minutes
export function clearMeCache(userId: string) { ME_CACHE.delete(userId); }

const COMMON_NIGERIAN_BANKS: Record<string, string> = {
  'access': '044',
  'access bank': '044',
  'gtb': '058',
  'gtbank': '058',
  'guaranty trust': '058',
  'guaranty trust bank': '058',
  'zenith': '057',
  'zenith bank': '057',
  'first bank': '011',
  'firstbank': '011',
  'uba': '033',
  'united bank for africa': '033',
  'kuda': '50211',
  'kuda bank': '50211',
  'opay': '999992',
  'palmpay': '999991',
  'moniepoint': '50515',
  'wema': '035',
  'wema bank': '035',
  'stanbic': '221',
  'stanbic ibtc': '221',
  'sterling': '232',
  'sterling bank': '232',
  'fidelity': '070',
  'fidelity bank': '070',
  'union': '032',
  'union bank': '032',
  'fcmb': '214',
  'ecobank': '050'
};

export function resolveBankCode(bankInput?: string): { bankCode: string; bankName: string } {
  if (!bankInput) return { bankCode: '', bankName: '' };
  if (bankInput.includes(':')) {
    const parts = bankInput.split(':');
    return { bankCode: parts[0].trim(), bankName: parts.slice(1).join(':').trim() };
  }
  if (/^\d{3,6}$/.test(bankInput.trim())) {
    return { bankCode: bankInput.trim(), bankName: bankInput.trim() };
  }
  const clean = bankInput.toLowerCase().replace(/plc|\./g, '').trim();
  for (const [key, code] of Object.entries(COMMON_NIGERIAN_BANKS)) {
    if (clean.includes(key)) {
      return { bankCode: code, bankName: bankInput };
    }
  }
  return { bankCode: '', bankName: bankInput };
}

// 1. Zod Validation Schemas
export const registerSchema = z.object({
  email: z.string().email('Invalid email address'),
  password: z.string().min(6, 'Password must be at least 6 characters long'),
  fullName: z.string().min(2, 'Full name must be at least 2 characters long'),
  phone: z.string().optional().transform((val) => {
    if (!val || !val.trim()) return '+2348000000000';
    let cleaned = val.replace(/[\s-]/g, '');
    if (cleaned.startsWith('0')) {
      cleaned = '+234' + cleaned.slice(1);
    } else if (cleaned.startsWith('234')) {
      cleaned = '+' + cleaned;
    } else if (!cleaned.startsWith('+')) {
      cleaned = '+234' + cleaned;
    }
    return cleaned;
  }),
  role: z.enum(['buyer', 'organizer'] as const).default('buyer'),
  business_name: z.string().optional(),
  bank_name: z.string().optional(),
  account_number: z.string().optional(),
  account_name: z.string().optional()
});

import { createClient } from '@supabase/supabase-js';

// Create a dedicated auth client so we don't pollute the global service-role client with user sessions
const authClient = createClient(
  process.env.SUPABASE_URL as string,
  (process.env.SUPABASE_ANON_KEY || process.env.SUPABASE_SERVICE_ROLE_KEY) as string,
  { auth: { persistSession: false, autoRefreshToken: false } }
);

// Helper: link any pending event_staff invitations for this email and upgrade buyer -> gate_staff
async function activatePendingStaffInvites(userId: string, email: string, currentRole: string): Promise<string> {
  try {
    const normalizedEmail = email.trim().toLowerCase();
    const { data: pendingInvites } = await supabase
      .from('event_staff')
      .select('id')
      .ilike('email', normalizedEmail)
      .is('user_id', null);

    if (!pendingInvites || pendingInvites.length === 0) {
      return currentRole;
    }

    const inviteIds = pendingInvites.map((inv: any) => inv.id);
    await supabase
      .from('event_staff')
      .update({ user_id: userId })
      .in('id', inviteIds);

    if (currentRole === 'buyer') {
      await supabase
        .from('users')
        .update({ role: 'gate_staff' })
        .eq('id', userId);
      clearUserCache(userId);
      clearMeCache(userId);
      return 'gate_staff';
    }
    return currentRole;
  } catch (err) {
    console.error('[Staff Activation] Non-fatal error activating pending invites:', err);
    return currentRole;
  }
}

export const loginSchema = z.object({
  email: z.string().email('Invalid email address'),
  password: z.string().min(1, 'Password is required')
});

/**
 * Controller managing Vybetix customer and organizer authentication.
 */
export const authController = {
  /**
   * Registers a new user. Registers in Supabase auth.users, triggering public.users sync,
   * then updates the user's role and phone number inside public.users.
   */
  register: async (req: Request, res: Response) => {
    try {
      const parsedBody = registerSchema.parse(req.body);
      
      // 1. Register in Supabase auth service using dedicated auth client
      const { data: authData, error: authError } = await authClient.auth.signUp({
        email: parsedBody.email,
        password: parsedBody.password,
        options: {
          data: {
            full_name: parsedBody.fullName,
            phone: parsedBody.phone
          }
        }
      });

      if (authError || !authData.user) {
        return error(res, 'Signup failed', authError?.message || 'Could not create auth session', 400);
      }

      const userId = authData.user.id;

      // Ensure user email is confirmed so session is immediately active
      try {
        await supabase.auth.admin.updateUserById(userId, { email_confirm: true });
      } catch (confirmErr) {
        // non-fatal
      }

      // 2. Wait for the Supabase trigger to sync the new auth user into public.users
      // The trigger is asynchronous — retry up to 6 times over 3 seconds
      let dbUser: any = null;
      let dbError: any = null;
      for (let attempt = 0; attempt < 6; attempt++) {
        await new Promise((resolve) => setTimeout(resolve, 500));
        const result = await supabase
          .from('users')
          .select('id')
          .eq('id', userId)
          .maybeSingle();
        if (result.data) {
          dbUser = result.data;
          break;
        }
        dbError = result.error;
      }

      if (!dbUser) {
        // Trigger never ran — rollback the auth user
        await supabase.auth.admin.deleteUser(userId);
        return error(res, 'Profile sync failed', dbError?.message || 'User record was not created in time. Please try again.', 500);
      }

      // 3. Now update role, phone, and full_name on the synced row
      const { data: updatedUser, error: updateError } = await supabase
        .from('users')
        .update({
          role: parsedBody.role,
          phone: parsedBody.phone,
          full_name: parsedBody.fullName
        })
        .eq('id', userId)
        .select()
        .single();

      if (updateError) {
        await supabase.auth.admin.deleteUser(userId);
        return error(res, 'Profile sync failed', updateError.message, 500);
      }

      dbUser = updatedUser;

      // Activate any pending gate_staff invitations sent to this email before signup
      const activatedRole = await activatePendingStaffInvites(userId, parsedBody.email, dbUser.role);
      if (activatedRole !== dbUser.role) {
        dbUser = { ...dbUser, role: activatedRole };
      }

      // If user registered as an organizer, initialize the organizer profile & create Paystack subaccount
      if (parsedBody.role === 'organizer') {
        const { bankCode: parsedBankCode, bankName: parsedBankName } = resolveBankCode(parsedBody.bank_name);

        // Automatically create paystack subaccount if bank details are supplied
        let subaccountCode: string | null = null;
        const businessName = parsedBody.business_name || `${parsedBody.fullName} Events`;
        if (businessName && parsedBankCode && parsedBody.account_number) {
          try {
            const subaccount = await paystackClient.createSubaccount(
              businessName,
              parsedBankCode,
              parsedBody.account_number
            );
            subaccountCode = subaccount.subaccount_code;
            console.log(`[Register] Created Paystack subaccount ${subaccountCode} for organizer ${userId}`);
          } catch (paystackError) {
            console.error('Failed to create Paystack subaccount during register:', paystackError);
          }
        }

        const { error: profileError } = await supabase
          .from('organizer_profiles')
          .insert({
            user_id: userId,
            business_name: businessName,
            bank_name: parsedBankName || 'Settlement Bank',
            account_number: parsedBody.account_number || '0000000000',
            account_name: parsedBody.account_name || parsedBody.fullName,
            paystack_subaccount_code: subaccountCode,
            verified: !!subaccountCode
          });

        if (profileError) {
          console.error('Organizer profile setup error:', profileError);
        }
      }

      let activeSession = authData.session;
      if (!activeSession) {
        try {
          const { data: signInData } = await authClient.auth.signInWithPassword({
            email: parsedBody.email,
            password: parsedBody.password
          });
          if (signInData?.session) {
            activeSession = signInData.session;
          }
        } catch (signInErr) {
          console.error('Auto-login session generation error:', signInErr);
        }
      }

      return success(res, {
        user: dbUser,
        session: activeSession
      }, 'User registered successfully!', 201);

    } catch (err: any) {
      if (err instanceof z.ZodError) {
        return error(res, 'Validation failed', err.errors.map(e => `${e.path.join('.')}: ${e.message}`).join(', '), 400);
      }
      console.error('Register error:', err);
      return error(res, 'Registration error', err.message, 500);
    }
  },

  /**
   * Logins a user and returns a Supabase JWT.
   */
  login: async (req: Request, res: Response) => {
    try {
      const parsedBody = loginSchema.parse(req.body);

      // 1. Authenticate with Supabase Auth using dedicated auth client
      const { data: authData, error: authError } = await authClient.auth.signInWithPassword({
        email: parsedBody.email,
        password: parsedBody.password
      });

      if (authError || !authData.user || !authData.session) {
        return error(res, 'Authentication failed', authError?.message || 'Invalid credentials', 400);
      }

      // 2. Fetch full public user record
      const { data: dbUser, error: dbError } = await supabase
        .from('users')
        .select('*')
        .eq('id', authData.user.id)
        .single();

      if (dbError || !dbUser) {
        return error(res, 'Profile missing', 'Could not locate matched public user record', 400);
      }

      if (dbUser.is_banned) {
        return error(res, 'Access denied', 'Your account has been suspended', 403);
      }

      // Link any pending gate_staff invitations for this email on login
      const activatedRole = await activatePendingStaffInvites(authData.user.id, dbUser.email || parsedBody.email, dbUser.role);
      if (activatedRole !== dbUser.role) {
        dbUser.role = activatedRole;
      }

      return success(res, {
        user: dbUser,
        token: authData.session.access_token,
        refreshToken: authData.session.refresh_token,
        expiresAt: authData.session.expires_at, // Unix timestamp (seconds)
        expiresIn: authData.session.expires_in
      }, 'Login completed successfully!');

    } catch (err: any) {
      if (err instanceof z.ZodError) {
        return error(res, 'Validation failed', err.errors.map(e => `${e.path.join('.')}: ${e.message}`).join(', '), 400);
      }
      console.error('Login error:', err);
      return error(res, 'Login error', err.message, 500);
    }
  },

  /**
   * Initiates Google OAuth authentication URL callback endpoints.
   */
  googleOAuth: async (req: Request, res: Response) => {
    try {
      const { data, error: oauthError } = await authClient.auth.signInWithOAuth({
        provider: 'google',
        options: {
          redirectTo: `${process.env.FRONTEND_URL || 'http://localhost:3000'}/auth/callback`
        }
      });

      if (oauthError) {
        return error(res, 'Google OAuth failed', oauthError.message, 400);
      }

      return success(res, { url: data.url }, 'Google OAuth initiated successfully');
    } catch (err: any) {
      console.error('Google OAuth error:', err);
      return error(res, 'OAuth setup error', err.message, 500);
    }
  },

  /**
   * Silently refreshes an expired access token using the stored refresh token.
   * This prevents users from being auto-logged out after the 1-hour JWT expiry.
   */
  refreshSession: async (req: Request, res: Response) => {
    try {
      const { refreshToken } = req.body;
      if (!refreshToken) {
        return error(res, 'Refresh failed', 'Missing refresh token', 400);
      }

      const { data, error: refreshError } = await authClient.auth.refreshSession({
        refresh_token: refreshToken
      });

      if (refreshError || !data.session) {
        return error(res, 'Session expired', 'Could not refresh session — please log in again', 401);
      }

      return success(res, {
        token: data.session.access_token,
        refreshToken: data.session.refresh_token,
        expiresAt: data.session.expires_at
      }, 'Session refreshed successfully');
    } catch (err: any) {
      console.error('Refresh session error:', err);
      return error(res, 'Refresh error', err.message, 500);
    }
  },

  /**
   * Logouts the active user session.
   */
  logout: async (req: Request, res: Response) => {
    try {
      const { error: logoutError } = await authClient.auth.signOut();
      if (logoutError) {
        return error(res, 'Logout failed', logoutError.message, 400);
      }
      return success(res, null, 'Logged out successfully');
    } catch (err: any) {
      console.error('Logout error:', err);
      return error(res, 'Logout error', err.message, 500);
    }
  },

  /**
   * Retrieves profile details of the current authenticated user session.
   * Response is cached for 10 minutes to avoid repeated DB hits on page reloads.
   */
  getCurrentUser: async (req: AuthRequest, res: Response) => {
    try {
      if (!req.user) {
        return error(res, 'Unauthorized', 'User context not found', 401);
      }

      const now = Date.now();
      const cached = ME_CACHE.get(req.user.id);
      if (cached && now - cached.cachedAt < ME_CACHE_TTL_MS) {
        return success(res, cached.data, 'Current user retrieved successfully');
      }

      // Cache MISS — fetch from Supabase
      const { data: dbUser, error: dbError } = await supabase
        .from('users')
        .select('*')
        .eq('id', req.user.id)
        .single();

      if (dbError || !dbUser) {
        return error(res, 'Profile error', 'Could not locate matching user profile', 404);
      }

      let organizerProfile = null;
      if (dbUser.role === 'organizer') {
        const { data: profile } = await supabase
          .from('organizer_profiles')
          .select('*')
          .eq('user_id', dbUser.id)
          .maybeSingle();
        organizerProfile = profile;
      }

      const responseData = { ...dbUser, organizerProfile };
      ME_CACHE.set(req.user.id, { data: responseData, cachedAt: now });
      return success(res, responseData, 'Current user retrieved successfully');
    } catch (err: any) {
      console.error('Get profile error:', err);
      return error(res, 'Profile error', err.message, 500);
    }
  },

  /**
   * Updates profile details of the current authenticated user session.
   */
  updateProfile: async (req: AuthRequest, res: Response) => {
    try {
      if (!req.user) {
        return error(res, 'Unauthorized', 'User context not found', 401);
      }

      const { fullName, phone, businessName, bankName, accountNumber, accountName } = req.body;

      // Update public.users database
      const { data: dbUser, error: dbError } = await supabase
        .from('users')
        .update({
          full_name: fullName,
          phone: phone
        })
        .eq('id', req.user.id)
        .select()
        .single();

      if (dbError) {
        return error(res, 'Profile update failed', dbError.message, 500);
      }

      // If user is organizer, also update organizer_profiles and sync with Paystack subaccount
      let organizerProfile = null;
      let paystackWarning: string | null = null;
      if (dbUser.role === 'organizer') {
        // Fetch current profile to get existing paystack_subaccount_code safely
        const { data: currentProfile } = await supabase
          .from('organizer_profiles')
          .select('*')
          .eq('user_id', req.user.id)
          .maybeSingle();

        const { bankCode: parsedBankCode, bankName: parsedBankName } = resolveBankCode(bankName || currentProfile?.bank_name);
        const resolvedBizName = businessName || currentProfile?.business_name || fullName || 'Vybetix Organizer';
        const resolvedAccNum = accountNumber || currentProfile?.account_number;

        let subaccountCode = currentProfile?.paystack_subaccount_code;

        // Auto-create or update on Paystack if real bank details exist
        if (resolvedBizName && parsedBankCode && resolvedAccNum && resolvedAccNum !== '0000000000') {
          try {
            if (!subaccountCode) {
              const subaccount = await paystackClient.createSubaccount(
                resolvedBizName,
                parsedBankCode,
                resolvedAccNum
              );
              subaccountCode = subaccount.subaccount_code;
              console.log(`[Profile Update] Created Paystack subaccount ${subaccountCode} for organizer ${req.user.id}`);
            } else {
              await paystackClient.updateSubaccount(
                subaccountCode,
                resolvedBizName,
                parsedBankCode,
                resolvedAccNum,
                4
              );
              console.log(`[Profile Update] Updated Paystack subaccount ${subaccountCode}`);
            }
          } catch (paystackError: any) {
            console.error('Failed to sync Paystack subaccount:', paystackError);
            paystackWarning =
              paystackError?.response?.data?.message ||
              paystackError?.message ||
              'Bank details were saved, but Paystack payout account verification failed. Please double-check your bank and account number.';
          }
        }

        const profilePayload: any = {
          user_id: req.user.id,
          business_name: resolvedBizName,
          bank_name: parsedBankName || 'Settlement Bank',
          account_number: resolvedAccNum || '0000000000',
          account_name: accountName || fullName
        };

        if (subaccountCode) {
          profilePayload.paystack_subaccount_code = subaccountCode;
          profilePayload.verified = true;
        }

        let { data: profile, error: profileError } = await supabase
          .from('organizer_profiles')
          .upsert(profilePayload, { onConflict: 'user_id' })
          .select()
          .single();

        if (profileError && (profileError.message?.includes('paystack_subaccount_code') || profileError.code === 'PGRST204')) {
          console.warn('[Profile Update] paystack_subaccount_code column missing in database. Retrying without it...');
          delete profilePayload.paystack_subaccount_code;
          const retryResult = await supabase
            .from('organizer_profiles')
            .upsert(profilePayload, { onConflict: 'user_id' })
            .select()
            .single();
          profile = retryResult.data;
          profileError = retryResult.error;
        }

        if (profileError) {
          console.error('Organizer profile update error:', profileError);
        } else {
          organizerProfile = profile;
        }
      }

      // Evict cached profile so next /me call fetches fresh data
      clearMeCache(req.user.id);
      clearUserCache(req.user.id);
      return success(res, {
        ...dbUser,
        organizerProfile,
        paystackWarning
      }, paystackWarning ? 'Profile saved with payout warning' : 'Profile updated successfully');
    } catch (err: any) {
      console.error('Update profile error:', err);
      return error(res, 'Update profile error', err.message, 500);
    }
  },

  /**
   * Initiates a password reset email
   */
  forgotPassword: async (req: Request, res: Response) => {
    try {
      const { email } = req.body;
      if (!email) return error(res, 'Email required', 'Please provide an email address', 400);
      
      const { error: resetError } = await authClient.auth.resetPasswordForEmail(email, {
        redirectTo: `${process.env.FRONTEND_URL || 'http://localhost:3000'}/reset-password`,
      });
      
      if (resetError) return error(res, 'Reset failed', resetError.message, 400);
      return success(res, null, 'Password reset email sent. Please check your inbox.');
    } catch (err: any) {
      console.error('Forgot password error:', err);
      return error(res, 'Reset error', err.message, 500);
    }
  },

  /**
   * Updates the user's password using an authenticated session
   */
  updatePassword: async (req: AuthRequest, res: Response) => {
    try {
      if (!req.user) {
        return error(res, 'Unauthorized', 'User context not found', 401);
      }

      const { password } = req.body;
      if (!password || password.length < 6) {
        return error(res, 'Invalid password', 'Password must be at least 6 characters long', 400);
      }

      const { error: updateError } = await supabase.auth.admin.updateUserById(req.user.id, {
        password: password
      });

      if (updateError) {
        return error(res, 'Password update failed', updateError.message, 500);
      }

      return success(res, null, 'Password updated successfully');
    } catch (err: any) {
      console.error('Update password error:', err);
      return error(res, 'Update password error', err.message, 500);
    }
  }
};
