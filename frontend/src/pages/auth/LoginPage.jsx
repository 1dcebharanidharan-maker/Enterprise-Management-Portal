import { useState } from 'react';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { Link, useNavigate, useLocation } from 'react-router-dom';
import { login as loginService } from '../../services/authService';
import axiosInstance, { setAccessToken } from '../../services/axiosInstance';
import { useAuth } from '../../context/AuthContext';
import Input  from '../../components/common/Input';
import Button from '../../components/common/Button';
import { FiShield } from 'react-icons/fi';
import toast  from 'react-hot-toast';

const loginSchema = z.object({
  email:    z.string().email('Invalid email'),
  password: z.string().min(1,'Password required'),
});

const totpSchema = z.object({
  token: z.string().regex(/^\d{6}$/, 'Enter the 6-digit code'),
});

export default function LoginPage() {
  const { login }    = useAuth();
  const navigate     = useNavigate();
  const location     = useLocation();
  const from         = location.state?.from?.pathname || '/dashboard';

  const [loading, setLoading]   = useState(false);
  const [stage,   setStage]      = useState('credentials'); // credentials | twofactor
  const [userId,  setUserId]     = useState(null);
  const [totpLoading, setTotpLoading] = useState(false);

  // ── Stage 1: email + password ────────────────────────────────────────────
  const credForm = useForm({ resolver: zodResolver(loginSchema) });

  const onCredentials = async (data) => {
    setLoading(true);
    try {
      const res = await loginService(data.email, data.password);

      if (res.data?.requiresTwoFactor) {
        // 2FA challenge — move to stage 2
        setUserId(res.data.userId);
        setStage('twofactor');
        return;
      }

      // Normal login — tokens issued
      const { accessToken, user } = res;
      login(user, accessToken);
      toast.success(`Welcome back, ${user.name}!`);
      navigate(from, { replace: true });
    } catch (err) {
      const msg = err.response?.data?.message || 'Login failed';
      toast.error(msg);
      credForm.setError('password', { message: msg });
    } finally {
      setLoading(false);
    }
  };

  // ── Stage 2: TOTP code ───────────────────────────────────────────────────
  const totpForm = useForm({ resolver: zodResolver(totpSchema) });

  const onTotp = async (data) => {
    setTotpLoading(true);
    try {
      const res = await axiosInstance.post('/auth/2fa/verify', { userId, token: data.token });
      const { accessToken, user } = res.data.data;
      setAccessToken(accessToken);
      login(user, accessToken);
      toast.success(`Welcome back, ${user.name}!`);
      navigate(from, { replace: true });
    } catch (err) {
      const msg = err.response?.data?.message || 'Invalid verification code';
      toast.error(msg);
      totpForm.setError('token', { message: msg });
    } finally {
      setTotpLoading(false);
    }
  };

  return (
    <div className="min-h-screen flex items-center justify-center bg-gray-50 dark:bg-gray-950 p-4">
      <div className="w-full max-w-md">
        <div className="text-center mb-8">
          <div className="inline-flex h-14 w-14 items-center justify-center rounded-2xl bg-primary-600 text-white text-2xl font-bold mb-4">E</div>
          <h1 className="text-2xl font-bold text-gray-900 dark:text-gray-100">Enterprise Portal</h1>
          <p className="text-gray-500 dark:text-gray-400 mt-1">
            {stage === 'credentials' ? 'Sign in to your account' : 'Two-factor verification'}
          </p>
        </div>

        <div className="card p-8">
          {stage === 'credentials' && (
            <form onSubmit={credForm.handleSubmit(onCredentials)} className="space-y-5">
              <Input label="Email Address" name="email" type="email" required
                register={credForm.register} error={credForm.formState.errors.email?.message} placeholder="admin@enterprise.com" />
              <Input label="Password" name="password" type="password" required
                register={credForm.register} error={credForm.formState.errors.password?.message} placeholder="••••••••" />

              <div className="flex justify-end">
                <Link to="/forgot-password" className="text-sm text-primary-600 hover:text-primary-700">
                  Forgot password?
                </Link>
              </div>

              <Button type="submit" loading={loading} className="w-full justify-center">
                Sign In
              </Button>
            </form>
          )}

          {stage === 'twofactor' && (
            <form onSubmit={totpForm.handleSubmit(onTotp)} className="space-y-5">
              <div className="flex flex-col items-center gap-3 text-center">
                <div className="inline-flex h-14 w-14 items-center justify-center rounded-full bg-primary-100 text-primary-600 dark:bg-primary-900/30 dark:text-primary-400">
                  <FiShield size={28} />
                </div>
                <p className="text-sm text-gray-500">
                  Enter the 6-digit code from your authenticator app
                  (Google Authenticator, Authy, etc.)
                </p>
              </div>

              <Input label="Verification Code" name="token" type="text" inputMode="numeric"
                maxLength={6} placeholder="123456" required
                register={totpForm.register} error={totpForm.formState.errors.token?.message}
                className="text-center text-2xl tracking-[0.5em]" />

              <Button type="submit" loading={totpLoading} className="w-full justify-center">
                Verify & Sign In
              </Button>

              <button type="button" onClick={() => setStage('credentials')}
                className="w-full text-sm text-gray-500 hover:text-gray-700 dark:hover:text-gray-300">
                ← Back to sign in
              </button>
            </form>
          )}

          {stage === 'credentials' && (
            <p className="text-center text-sm text-gray-500 mt-6">
              Don't have an account?{' '}
              <Link to="/register" className="text-primary-600 hover:text-primary-700 font-medium">Register</Link>
            </p>
          )}
        </div>
      </div>
    </div>
  );
}
