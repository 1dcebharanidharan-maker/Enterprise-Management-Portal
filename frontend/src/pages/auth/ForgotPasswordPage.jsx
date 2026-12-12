import { useState } from 'react';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { Link } from 'react-router-dom';
import { forgotPassword } from '../../services/authService';
import Input  from '../../components/common/Input';
import Button from '../../components/common/Button';
import toast  from 'react-hot-toast';
import { FiMail } from 'react-icons/fi';

const schema = z.object({ email: z.string().email('Invalid email') });

export default function ForgotPasswordPage() {
  const [loading, setLoading] = useState(false);
  const [sent,    setSent]    = useState(false);

  const { register, handleSubmit, formState: { errors } } = useForm({ resolver: zodResolver(schema) });

  const onSubmit = async ({ email }) => {
    setLoading(true);
    try {
      await forgotPassword(email);
      setSent(true);
    } catch {
      toast.error('Something went wrong. Please try again.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen flex items-center justify-center bg-gray-50 dark:bg-gray-950 p-4">
      <div className="w-full max-w-md">
        <div className="text-center mb-8">
          <div className="inline-flex h-14 w-14 items-center justify-center rounded-2xl bg-primary-600 text-white text-2xl font-bold mb-4">E</div>
          <h1 className="text-2xl font-bold text-gray-900 dark:text-gray-100">Forgot Password</h1>
        </div>
        <div className="card p-8">
          {sent ? (
            <div className="text-center space-y-4">
              <div className="inline-flex h-14 w-14 items-center justify-center rounded-full bg-green-100 text-green-600"><FiMail size={28}/></div>
              <h2 className="text-lg font-semibold text-gray-900 dark:text-gray-100">Check your email</h2>
              <p className="text-sm text-gray-500">If that email exists, a password reset link has been sent. It expires in 1 hour.</p>
              <Link to="/login" className="text-primary-600 font-medium text-sm">Back to login</Link>
            </div>
          ) : (
            <form onSubmit={handleSubmit(onSubmit)} className="space-y-4">
              <p className="text-sm text-gray-500 mb-2">Enter your email and we'll send a reset link.</p>
              <Input label="Email Address" name="email" type="email" required register={register} error={errors.email?.message} />
              <Button type="submit" loading={loading} className="w-full justify-center">Send Reset Link</Button>
              <p className="text-center text-sm text-gray-500">
                <Link to="/login" className="text-primary-600 font-medium">Back to login</Link>
              </p>
            </form>
          )}
        </div>
      </div>
    </div>
  );
}
