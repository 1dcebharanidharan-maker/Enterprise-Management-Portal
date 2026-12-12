import { useState } from 'react';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { useNavigate, useSearchParams, Link } from 'react-router-dom';
import { resetPassword } from '../../services/authService';
import Input  from '../../components/common/Input';
import Button from '../../components/common/Button';
import toast  from 'react-hot-toast';

const schema = z.object({
  password:        z.string().min(8,'Min 8 chars').regex(/[A-Z]/,'Uppercase').regex(/[a-z]/,'Lowercase').regex(/\d/,'Digit').regex(/[^A-Za-z0-9]/,'Special char'),
  confirmPassword: z.string(),
}).refine(d => d.password === d.confirmPassword, { message: 'Passwords do not match', path: ['confirmPassword'] });

export default function ResetPasswordPage() {
  const navigate     = useNavigate();
  const [params]     = useSearchParams();
  const token        = params.get('token') || '';
  const [loading, setLoading] = useState(false);

  const { register, handleSubmit, formState: { errors } } = useForm({ resolver: zodResolver(schema) });

  const onSubmit = async ({ password, confirmPassword }) => {
    if (!token) { toast.error('Invalid or missing reset token'); return; }
    setLoading(true);
    try {
      await resetPassword(token, password, confirmPassword);
      toast.success('Password reset successfully!');
      navigate('/login');
    } catch (err) {
      toast.error(err.response?.data?.message || 'Reset failed');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen flex items-center justify-center bg-gray-50 dark:bg-gray-950 p-4">
      <div className="w-full max-w-md">
        <div className="text-center mb-8">
          <div className="inline-flex h-14 w-14 items-center justify-center rounded-2xl bg-primary-600 text-white text-2xl font-bold mb-4">E</div>
          <h1 className="text-2xl font-bold text-gray-900 dark:text-gray-100">Reset Password</h1>
        </div>
        <div className="card p-8">
          {!token ? (
            <div className="text-center">
              <p className="text-red-500 mb-4">Invalid or expired reset link.</p>
              <Link to="/forgot-password" className="text-primary-600 font-medium">Request a new link</Link>
            </div>
          ) : (
            <form onSubmit={handleSubmit(onSubmit)} className="space-y-4">
              <Input label="New Password"     name="password"        type="password" required register={register} error={errors.password?.message} />
              <Input label="Confirm Password" name="confirmPassword" type="password" required register={register} error={errors.confirmPassword?.message} />
              <Button type="submit" loading={loading} className="w-full justify-center">Reset Password</Button>
            </form>
          )}
        </div>
      </div>
    </div>
  );
}
