import { useEffect } from 'react';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import Input  from '../common/Input';
import Select from '../common/Select';
import Button from '../common/Button';

const schema = z.object({
  name:        z.string().min(2,'Name required').max(100),
  code:        z.string().min(2,'Code required').max(20).transform(v => v.toUpperCase()),
  description: z.string().optional().or(z.literal('')),
  manager_id:  z.coerce.number().int().positive().optional().nullable().or(z.literal('')),
  status:      z.enum(['active','inactive']),
});

export default function DepartmentForm({ mode = 'create', initialValues, onSubmit, loading, managers = [] }) {
  const { register, handleSubmit, formState: { errors }, reset } = useForm({
    resolver: zodResolver(schema),
    defaultValues: initialValues || { status: 'active' },
  });

  useEffect(() => { if (initialValues) reset(initialValues); }, [initialValues, reset]);

  const managerOptions = managers.map(m => ({ value: m.id, label: `${m.name} (${m.email})` }));
  const statusOptions  = [{ value: 'active', label: 'Active' }, { value: 'inactive', label: 'Inactive' }];

  return (
    <form onSubmit={handleSubmit(onSubmit)} className="space-y-5">
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
        <Input label="Department Name" name="name" required register={register} error={errors.name?.message} />
        <Input label="Department Code" name="code" placeholder="e.g. HR, IT, FIN" required register={register} error={errors.code?.message} />
      </div>
      <div>
        <label className="text-sm font-medium text-gray-700 dark:text-gray-300">Description</label>
        <textarea rows={3} {...register('description')}
          className="input-base mt-1 resize-none"
          placeholder="Optional description..." />
        {errors.description && <p className="text-xs text-red-500">{errors.description.message}</p>}
      </div>
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
        <Select label="Manager (optional)" name="manager_id" options={managerOptions} register={register} error={errors.manager_id?.message} />
        <Select label="Status" name="status" options={statusOptions} required register={register} error={errors.status?.message} />
      </div>
      <div className="flex justify-end gap-3 pt-4">
        <Button type="submit" loading={loading}>
          {mode === 'create' ? 'Create Department' : 'Save Changes'}
        </Button>
      </div>
    </form>
  );
}
