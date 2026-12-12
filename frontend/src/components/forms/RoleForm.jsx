import { useEffect } from 'react';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import Input  from '../common/Input';
import Button from '../common/Button';

const schema = z.object({
  name:           z.string().min(2,'Name required').max(50),
  description:    z.string().optional().or(z.literal('')),
  permission_ids: z.array(z.number()).default([]),
});

export default function RoleForm({ mode = 'create', initialValues, onSubmit, loading, permissions = [] }) {
  const { register, handleSubmit, formState: { errors }, reset, watch, setValue } = useForm({
    resolver: zodResolver(schema),
    defaultValues: initialValues || { permission_ids: [] },
  });

  useEffect(() => { if (initialValues) reset(initialValues); }, [initialValues, reset]);

  const selectedIds = watch('permission_ids') || [];

  const togglePermission = (id) => {
    const updated = selectedIds.includes(id)
      ? selectedIds.filter(p => p !== id)
      : [...selectedIds, id];
    setValue('permission_ids', updated);
  };

  // Group permissions by module
  const groups = permissions.reduce((acc, p) => {
    if (!acc[p.module]) acc[p.module] = [];
    acc[p.module].push(p);
    return acc;
  }, {});

  return (
    <form onSubmit={handleSubmit(onSubmit)} className="space-y-5">
      <Input label="Role Name" name="name" required register={register} error={errors.name?.message} />
      <div>
        <label className="text-sm font-medium text-gray-700 dark:text-gray-300">Description</label>
        <textarea rows={2} {...register('description')}
          className="input-base mt-1 resize-none" placeholder="Optional description..." />
      </div>

      <div>
        <p className="text-sm font-medium text-gray-700 dark:text-gray-300 mb-3">Permissions</p>
        <div className="space-y-4">
          {Object.entries(groups).map(([module, perms]) => (
            <div key={module} className="card p-4">
              <p className="text-xs font-semibold text-gray-500 uppercase tracking-wider mb-2">{module}</p>
              <div className="grid grid-cols-2 sm:grid-cols-3 gap-2">
                {perms.map(p => (
                  <label key={p.id} className="flex items-center gap-2 cursor-pointer">
                    <input type="checkbox"
                      checked={selectedIds.includes(p.id)}
                      onChange={() => togglePermission(p.id)}
                      className="rounded border-gray-300 text-primary-600 focus:ring-primary-500"
                    />
                    <span className="text-sm text-gray-700 dark:text-gray-300">{p.action}</span>
                  </label>
                ))}
              </div>
            </div>
          ))}
        </div>
      </div>

      <div className="flex justify-end gap-3 pt-4">
        <Button type="submit" loading={loading}>
          {mode === 'create' ? 'Create Role' : 'Save Changes'}
        </Button>
      </div>
    </form>
  );
}
