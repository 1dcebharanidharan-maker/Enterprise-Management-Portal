import { Link } from 'react-router-dom';
import { FiShield } from 'react-icons/fi';
import Button from '../components/common/Button';

export default function UnauthorizedPage() {
  return (
    <div className="min-h-screen flex items-center justify-center bg-gray-50 dark:bg-gray-950">
      <div className="text-center space-y-5 max-w-md px-4">
        <div className="inline-flex h-20 w-20 items-center justify-center rounded-full bg-red-100 text-red-600 dark:bg-red-900/30 dark:text-red-400">
          <FiShield size={40} />
        </div>
        <h1 className="text-3xl font-bold text-gray-900 dark:text-gray-100">Access Denied</h1>
        <p className="text-gray-500">You do not have permission to view this page. Contact an administrator if you believe this is an error.</p>
        <Link to="/dashboard">
          <Button className="mt-2">Go to Dashboard</Button>
        </Link>
      </div>
    </div>
  );
}
