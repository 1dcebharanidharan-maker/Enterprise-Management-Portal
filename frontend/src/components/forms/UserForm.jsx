import { useEffect, useRef, useState } from 'react';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import Input    from '../common/Input';
import Select   from '../common/Select';
import Button   from '../common/Button';
import Avatar   from '../common/Avatar';
import { useAuth } from '../../context/AuthContext';
import { USER_STATUS } from '../../utils/constants';
import { FiUpload } from 'react-icons/fi';

const passwordSchema = z.string()
  .min(8,'Min 8 characters')
  .regex(/[A-Z]/,'Need uppercase')
  .regex(/[a-z]/,'Need lowercase')
  .regex(/\d/,'Need digit')
  .regex(/[^A-Za-z0-9]/,'Need special char');

function buildSchema(mode, isAdmin) {
  const base = {
    name:  z.string().min(2,'Name required').max(150),
    email: z.string().email('Invalid email'),
    phone: z.string().optional().or(z.literal('')),
    ...(isAdmin ? {
      department_id: z.coerce.number().int().positive().optional().nullable().or(z.literal('')),
      role_id:       z.coerce.number().int().positive('Role required'),
      status:        z.enum(['active','inactive','suspended']),
    } : {}),
  };
  if (mode === 'create') {
    return z.object({ ...base, password: passwordSchema, confirmPassword: z.string() })
      .refine(d => d.password === d.confirmPassword, { message: 'Passwords do not match', path: ['confirmPassword'] });
  }
  return z.object({
    ...base,
    password:        z.string().optional().or(z.literal('')),
    confirmPassword: z.string().optional().or(z.literal('')),
  }).refine(d => !d.password || d.password === d.confirmPassword, {
    message: 'Passwords do not match', path: ['confirmPassword'],
  }).refine(d => !d.password || passwordSchema.safeParse(d.password).success, {
    message: 'Min 8 chars with uppercase, lowercase, digit & special char', path: ['password'],
  });
}

export default function UserForm({ mode = 'create', initialValues, onSubmit, loading, departments = [], roles = [] }) {
  const { user } = useAuth();
  const isAdmin  = user?.role === 'ADMIN';
  const schema   = buildSchema(mode, isAdmin);

  const { register, handleSubmit, formState: { errors }, reset } = useForm({
    resolver: zodResolver(schema),
    defaultValues: initialValues || { status: 'active' },
  });

  useEffect(() => {
    if (initialValues) {
      reset(initialValues);
      setPreview(initialValues.profile_image || null);
    }
  }, [initialValues, reset]);

  const fileRef = useRef();
  const [preview, setPreview] = useState(initialValues?.profile_image || null);

  const handleFile = (e) => {
    const f = e.target.files[0];
    if (f) setPreview(URL.createObjectURL(f));
  };

  const submit = handleSubmit((data) => {
    const fd = new FormData();
    Object.entries(data).forEach(([k, v]) => {
      if (k === 'confirmPassword') return;
      if (!isAdmin && ['role_id', 'department_id', 'status', 'email'].includes(k)) return;
      if (k === 'department_id' && (v === '' || v === null)) {
        fd.append(k, '');
        return;
      }
      if (v !== undefined && v !== null && v !== '') fd.append(k, v);
    });
    if (fileRef.current?.files[0]) fd.append('profile_image', fileRef.current.files[0]);
    onSubmit(fd);
  });

  const deptOptions   = departments.map(d => ({ value: d.id, label: d.name }));
  const roleOptions   = roles.map(r => ({ value: r.id, label: r.name }));
  const statusOptions = USER_STATUS.map(s => ({ value: s, label: s.charAt(0).toUpperCase() + s.slice(1) }));

  return (
    <form onSubmit={submit} className="space-y-5">
      {/* Avatar upload */}
      <div className="flex items-center gap-4">
        <Avatar src={preview} name={initialValues?.name || 'U'} size="lg" />
        <div>
          <Button type="button" variant="outline" size="sm" icon={<FiUpload size={14}/>}
            onClick={() => fileRef.current?.click()}>
            {mode === 'edit' ? 'Change Photo' : 'Upload Photo'}
          </Button>
          <input ref={fileRef} type="file" accept="image/jpeg,image/png,image/webp" className="hidden" onChange={handleFile} />
          <p className="text-xs text-gray-500 mt-1">JPEG, PNG, WebP • Max 2 MB</p>
        </div>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
        <Input label="Full Name" name="name" required register={register} error={errors.name?.message} />
        <Input label="Email Address" name="email" type="email" required disabled={mode === 'edit' && !isAdmin} register={register} error={errors.email?.message} />
        <Input label="Phone" name="phone" type="tel" register={register} error={errors.phone?.message} />
        {isAdmin ? (
          <Select label="Department" name="department_id" options={deptOptions} register={register} error={errors.department_id?.message} />
        ) : (
          <div className="flex flex-col gap-1">
            <label className="text-sm font-medium text-gray-700 dark:text-gray-300">Department</label>
            <input type="text" disabled value={initialValues?.department || 'Unassigned'} className="input-base opacity-70 cursor-not-allowed" />
          </div>
        )}
        {isAdmin && <Select label="Role" name="role_id" options={roleOptions} required register={register} error={errors.role_id?.message} />}
        {isAdmin && <Select label="Status" name="status" options={statusOptions} required register={register} error={errors.status?.message} />}
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 pt-2 border-t border-gray-200 dark:border-gray-700">
        <Input label={mode === 'edit' ? 'New Password (leave blank to keep current)' : 'Password'}
          name="password" type="password"
          required={mode === 'create'}
          register={register} error={errors.password?.message} />
        <Input label="Confirm Password" name="confirmPassword" type="password"
          required={mode === 'create'}
          register={register} error={errors.confirmPassword?.message} />
      </div>

      <div className="flex justify-end gap-3 pt-4">
        <Button type="submit" loading={loading}>
          {mode === 'create' ? 'Create User' : 'Save Changes'}
        </Button>
      </div>
    </form>
  );
}
