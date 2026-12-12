import { useEffect, useState } from 'react';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { Link, useNavigate } from 'react-router-dom';
import { register as registerService, getPublicDepartments } from '../../services/authService';
import Input  from '../../components/common/Input';
import Select from '../../components/common/Select';
import Button from '../../components/common/Button';
import toast  from 'react-hot-toast';

const schema = z.object({
  name:            z.string().min(2,'Name required').max(150),
  email:           z.string().email('Invalid email'),
  phone:           z.string().optional().or(z.literal('')),
  department_id:   z.coerce.number().int().positive().optional().nullable().or(z.literal('')),
  password:        z.string().min(8,'Min 8 chars').regex(/[A-Z]/,'Need uppercase').regex(/[a-z]/,'Need lowercase').regex(/\d/,'Need digit').regex(/[^A-Za-z0-9]/,'Need special char'),
  confirmPassword: z.string(),
}).refine(d => d.password === d.confirmPassword, { message: 'Passwords do not match', path: ['confirmPassword'] });

export default function RegisterPage() {
  const navigate = useNavigate();
  const [loading, setLoading] = useState(false);
  const [departments, setDepartments] = useState([]);

  useEffect(() => {
    getPublicDepartments()
      .then(r => setDepartments(r.data || []))
      .catch(() => {});
  }, []);

  const { register, handleSubmit, formState: { errors }, setError } = useForm({ resolver: zodResolver(schema) });

  const onSubmit = async (data) => {
    setLoading(true);
    try {
      await registerService(data);
      toast.success('Account created! Check your email for a verification link.');
      navigate('/login', { state: { justRegistered: true } });
    } catch (err) {
      const msg = err.response?.data?.message || 'Registration failed';
      toast.error(msg);
      if (msg.toLowerCase().includes('email')) setError('email', { message: msg });
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen flex items-center justify-center bg-gray-50 dark:bg-gray-950 p-4">
      <div className="w-full max-w-md">
        <div className="text-center mb-8">
          <div className="inline-flex h-14 w-14 items-center justify-center rounded-2xl bg-primary-600 text-white text-2xl font-bold mb-4">E</div>
          <h1 className="text-2xl font-bold text-gray-900 dark:text-gray-100">Create Account</h1>
          <p className="text-gray-500 mt-1">Register for Enterprise Portal</p>
        </div>
        <div className="card p-8">
          <form onSubmit={handleSubmit(onSubmit)} className="space-y-4">
            <Input label="Full Name"      name="name"            required register={register} error={errors.name?.message} />
            <Input label="Email"          name="email"  type="email" required register={register} error={errors.email?.message} />
            <Input label="Phone"          name="phone"  type="tel"   register={register} error={errors.phone?.message} />
            <Select label="Department (optional)" name="department_id" register={register} error={errors.department_id?.message}
              options={departments.map(d => ({ value: d.id, label: d.name }))} placeholder="Select department" />
            <Input label="Password"       name="password" type="password" required register={register} error={errors.password?.message} />
            <Input label="Confirm Password" name="confirmPassword" type="password" required register={register} error={errors.confirmPassword?.message} />
            <Button type="submit" loading={loading} className="w-full justify-center mt-2">Create Account</Button>
          </form>
          <p className="text-center text-sm text-gray-500 mt-6">
            Already have an account? <Link to="/login" className="text-primary-600 font-medium">Sign in</Link>
          </p>
        </div>
      </div>
    </div>
  );
}
