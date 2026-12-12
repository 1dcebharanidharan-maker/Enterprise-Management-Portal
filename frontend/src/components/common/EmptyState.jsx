import { FiInbox } from 'react-icons/fi';
import Button from './Button';

export default function EmptyState({ icon, title = 'No data', message = '', action }) {
  return (
    <div className="flex flex-col items-center justify-center py-16 gap-3 text-center">
      <div className="text-gray-300 dark:text-gray-600">{icon || <FiInbox size={48} />}</div>
      <h3 className="text-base font-semibold text-gray-700 dark:text-gray-300">{title}</h3>
      {message && <p className="text-sm text-gray-500 dark:text-gray-500 max-w-xs">{message}</p>}
      {action && (
        <Button onClick={action.onClick} className="mt-2">{action.label}</Button>
      )}
    </div>
  );
}
