import { Link } from 'react-router-dom';
import { FiCompass } from 'react-icons/fi';
import Button from '../components/common/Button';

export default function NotFoundPage() {
  return (
    <div className="min-h-screen flex items-center justify-center bg-gray-50 dark:bg-gray-950">
      <div className="text-center space-y-5 max-w-md px-4">
        <div className="inline-flex h-20 w-20 items-center justify-center rounded-full bg-blue-100 text-blue-600 dark:bg-blue-900/30 dark:text-blue-400">
          <FiCompass size={40} />
        </div>
        <h1 className="text-5xl font-bold text-gray-900 dark:text-gray-100">404</h1>
        <p className="text-xl font-semibold text-gray-700 dark:text-gray-300">Page Not Found</p>
        <p className="text-gray-500">The page you're looking for doesn't exist or has been moved.</p>
        <Link to="/dashboard">
          <Button className="mt-2">Back to Dashboard</Button>
        </Link>
      </div>
    </div>
  );
}
