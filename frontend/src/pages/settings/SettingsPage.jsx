import { useEffect, useState } from 'react';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { useAuth }  from '../../context/AuthContext';
import { useTheme } from '../../context/ThemeContext';
import { updateUser } from '../../services/userService';
import axiosInstance from '../../services/axiosInstance';
import Input  from '../../components/common/Input';
import Button from '../../components/common/Button';
import { FiSun, FiMoon, FiShield, FiShieldOff } from 'react-icons/fi';
import toast from 'react-hot-toast';

const pwSchema = z.object({
  password:        z.string().min(8,'Min 8 chars').regex(/[A-Z]/,'Uppercase').regex(/[a-z]/,'Lowercase').regex(/\d/,'Digit').regex(/[^A-Za-z0-9]/,'Special char'),
  confirmPassword: z.string(),
}).refine(d => d.password === d.confirmPassword, { message: 'Passwords do not match', path: ['confirmPassword'] });

const totpSchema = z.object({ token: z.string().regex(/^\d{6}$/, 'Enter the 6-digit code') });

export default function SettingsPage() {
  const { user }                 = useAuth();
  const { theme, toggleTheme }    = useTheme();
  const [pwLoading, setPwLoading] = useState(false);
  const [tab, setTab]            = useState('appearance');

  // ── 2FA state ──────────────────────────────────────────────────────────────
  const [twoFA,      setTwoFA]     = useState({ enabled: false, loaded: false });
  const [enroll,    setEnroll]    = useState(null);        // { qrDataUrl, manualSecret }
  const [tfLoading,  setTfLoading] = useState(false);

  const { register: regPw, handleSubmit: pwSubmit, formState: { errors: pwErrors }, reset } =
    useForm({ resolver: zodResolver(pwSchema) });

  const { register: regTotp, handleSubmit: totpSubmit, formState: { errors: totpErrors } } =
    useForm({ resolver: zodResolver(totpSchema) });

  // Load 2FA status on mount
  useEffect(() => {
    axiosInstance.get('/auth/2fa/status')
      .then(r => setTwoFA({ enabled: r.data.data.enabled, loaded: true }))
      .catch(() => setTwoFA({ enabled: false, loaded: true }));
  }, []);

  const changePassword = async (data) => {
    setPwLoading(true);
    try {
      const fd = new FormData();
      fd.append('password', data.password);
      await updateUser(user.id, fd);
      toast.success('Password changed successfully');
      reset();
    } catch (err) {
      toast.error(err.response?.data?.message || 'Failed to change password');
    } finally {
      setPwLoading(false);
    }
  };

  // ── 2FA handlers ──────────────────────────────────────────────────────────
  const startEnrollment = async () => {
    setTfLoading(true);
    try {
      const res = await axiosInstance.post('/auth/2fa/setup');
      setEnroll(res.data.data); // { qrDataUrl, otpauthUrl, manualSecret }
    } catch (err) {
      toast.error(err.response?.data?.message || 'Failed to start 2FA setup');
    } finally {
      setTfLoading(false);
    }
  };

  const confirmEnrollment = async (data) => {
    setTfLoading(true);
    try {
      await axiosInstance.post('/auth/2fa/confirm', { token: data.token });
      toast.success('Two-factor authentication enabled!');
      setEnroll(null);
      setTwoFA({ enabled: true, loaded: true });
    } catch (err) {
      toast.error(err.response?.data?.message || 'Invalid code');
    } finally {
      setTfLoading(false);
    }
  };

  const disableTwoFA = async () => {
    const token = window.prompt('Enter a current 6-digit code to disable 2FA:');
    if (!token || !/^\d{6}$/.test(token)) {
      toast.error('A valid 6-digit code is required');
      return;
    }
    setTfLoading(true);
    try {
      await axiosInstance.post('/auth/2fa/disable', { token });
      toast.success('Two-factor authentication disabled');
      setTwoFA({ enabled: false, loaded: true });
    } catch (err) {
      toast.error(err.response?.data?.message || 'Invalid code');
    } finally {
      setTfLoading(false);
    }
  };

  return (
    <div className="max-w-xl space-y-5">
      <h1 className="text-xl font-semibold text-gray-900 dark:text-gray-100">Settings</h1>

      {/* Tabs */}
      <div className="flex gap-1 p-1 bg-gray-100 dark:bg-gray-800 rounded-xl w-fit">
        {['appearance', 'security'].map(t => (
          <button key={t} onClick={() => setTab(t)}
            className={`px-4 py-2 rounded-lg text-sm font-medium capitalize transition-colors ${tab === t ? 'bg-white dark:bg-gray-700 shadow text-gray-900 dark:text-gray-100' : 'text-gray-600 dark:text-gray-400'}`}>
            {t}
          </button>
        ))}
      </div>

      {tab === 'appearance' && (
        <div className="card p-6 space-y-4">
          <h2 className="text-base font-semibold text-gray-900 dark:text-gray-100">Appearance</h2>
          <div className="flex items-center justify-between p-4 rounded-xl border border-gray-200 dark:border-gray-700">
            <div>
              <p className="text-sm font-medium text-gray-900 dark:text-gray-100">Theme</p>
              <p className="text-xs text-gray-500">Currently using {theme} mode</p>
            </div>
            <button onClick={toggleTheme}
              className="flex items-center gap-2 px-4 py-2 rounded-lg border border-gray-300 dark:border-gray-600 text-sm font-medium hover:bg-gray-50 dark:hover:bg-gray-700 transition-colors">
              {theme === 'dark' ? <><FiSun size={16}/> Light Mode</> : <><FiMoon size={16}/> Dark Mode</>}
            </button>
          </div>
        </div>
      )}

      {tab === 'security' && (
        <>
          {/* Change password */}
          <div className="card p-6 space-y-4">
            <h2 className="text-base font-semibold text-gray-900 dark:text-gray-100">Change Password</h2>
            <form onSubmit={pwSubmit(changePassword)} className="space-y-4">
              <Input label="New Password"      name="password"        type="password" required register={regPw} error={pwErrors.password?.message} />
              <Input label="Confirm Password"  name="confirmPassword" type="password" required register={regPw} error={pwErrors.confirmPassword?.message} />
              <Button type="submit" loading={pwLoading}>Update Password</Button>
            </form>
          </div>

          {/* Two-factor authentication */}
          <div className="card p-6 space-y-5">
            <div className="flex items-center justify-between">
              <h2 className="text-base font-semibold text-gray-900 dark:text-gray-100">Two-Factor Authentication</h2>
              {twoFA.loaded && (
                <span className={`badge ${twoFA.enabled
                  ? 'bg-green-100 text-green-800 dark:bg-green-900/30 dark:text-green-400'
                  : 'bg-gray-100 text-gray-700 dark:bg-gray-700 dark:text-gray-300'}`}>
                  {twoFA.enabled ? 'Enabled' : 'Disabled'}
                </span>
              )}
            </div>

            <p className="text-sm text-gray-500">
              Add an extra layer of security using a time-based one-time password (TOTP)
              from Google Authenticator, Authy, or Microsoft Authenticator.
            </p>

            {/* Disabled state — offer setup */}
            {twoFA.loaded && !twoFA.enabled && !enroll && (
              <Button variant="outline" icon={<FiShield size={15}/>} loading={tfLoading} onClick={startEnrollment}>
                Set Up Two-Factor Authentication
              </Button>
            )}

            {/* Enrollment in progress — show QR */}
            {enroll && (
              <div className="space-y-4">
                <div className="flex flex-col items-center gap-3 p-4 rounded-xl border border-gray-200 dark:border-gray-700">
                  <p className="text-sm font-medium text-gray-700 dark:text-gray-300">1. Scan this QR code</p>
                  <img src={enroll.qrDataUrl} alt="2FA QR code" width={300} height={300} className="rounded-lg" />
                  <p className="text-xs text-gray-500">
                    Can't scan? Enter this secret manually:
                  </p>
                  <code className="px-3 py-1.5 bg-gray-100 dark:bg-gray-700 rounded text-xs select-all break-all">
                    {enroll.manualSecret}
                  </code>
                </div>

                <form onSubmit={totpSubmit(confirmEnrollment)} className="space-y-3">
                  <p className="text-sm font-medium text-gray-700 dark:text-gray-300">2. Enter the 6-digit code from your app</p>
                  <Input label="Verification Code" name="token" type="text" inputMode="numeric" maxLength={6}
                    placeholder="123456" required register={regTotp} error={totpErrors.token?.message}
                    className="text-center text-xl tracking-[0.4em]" />
                  <div className="flex gap-3">
                    <Button type="submit" loading={tfLoading}>Enable 2FA</Button>
                    <Button variant="ghost" onClick={() => setEnroll(null)}>Cancel</Button>
                  </div>
                </form>
              </div>
            )}

            {/* Enabled state — offer disable */}
            {twoFA.loaded && twoFA.enabled && (
              <Button variant="danger" icon={<FiShieldOff size={15}/>} loading={tfLoading} onClick={disableTwoFA}>
                Disable Two-Factor Authentication
              </Button>
            )}
          </div>
        </>
      )}
    </div>
  );
}
