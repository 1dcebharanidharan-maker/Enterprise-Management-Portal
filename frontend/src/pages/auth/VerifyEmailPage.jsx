import { useEffect, useState, useRef } from 'react';
import { useNavigate, useSearchParams, Link } from 'react-router-dom';
import axiosInstance from '../../services/axiosInstance';
import { FiCheckCircle, FiXCircle, FiRefreshCw, FiMail } from 'react-icons/fi';
import Button from '../../components/common/Button';
import Spinner from '../../components/common/Spinner';
import toast from 'react-hot-toast';

export default function VerifyEmailPage() {
  const [params]   = useSearchParams();
  const token      = params.get('token') || '';
  const navigate   = useNavigate();

  const [state,   setState]   = useState('verifying'); // verifying | success | error
  const [loading, setLoading] = useState(false);
  const attempted = useRef(false);

  useEffect(() => {
    if (attempted.current) return;
    attempted.current = true;

    if (!token) {
      setState('error');
      return;
    }

    axiosInstance.post('/auth/verify-email', { token })
      .then(() => setState('success'))
      .catch(err => {
        setState('error');
        if (process.env.NODE_ENV === 'development') {
          console.error('Verification failed:', err.response?.data?.message);
        }
      });
  }, [token]);

  const handleResend = async () => {
    const email = window.prompt('Enter your account email address:');
    if (!email) return;

    setLoading(true);
    try {
      await axiosInstance.post('/auth/resend-verification', { email });
      toast.success('If that email is unverified, a new link has been sent.');
    } catch (err) {
      toast.error(err.response?.data?.message || 'Failed to resend');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen flex items-center justify-center bg-gray-50 dark:bg-gray-950 p-4">
      <div className="w-full max-w-md">
        <div className="text-center mb-8">
          <div className="inline-flex h-14 w-14 items-center justify-center rounded-2xl bg-primary-600 text-white text-2xl font-bold mb-4">E</div>
          <h1 className="text-2xl font-bold text-gray-900 dark:text-gray-100">Email Verification</h1>
        </div>

        <div className="card p-8 text-center space-y-5">
          {state === 'verifying' && (
            <>
              <div className="flex justify-center"><Spinner size="lg" /></div>
              <p className="text-sm text-gray-500">Verifying your email address...</p>
            </>
          )}

          {state === 'success' && (
            <>
              <div className="inline-flex h-16 w-16 items-center justify-center rounded-full bg-green-100 text-green-600 dark:bg-green-900/30 dark:text-green-400">
                <FiCheckCircle size={32} />
              </div>
              <h2 className="text-lg font-semibold text-gray-900 dark:text-gray-100">Email Verified!</h2>
              <p className="text-sm text-gray-500">Your email address has been confirmed. You can now log in to your account.</p>
              <Button onClick={() => navigate('/login')} className="w-full justify-center">
                Go to Login
              </Button>
            </>
          )}

          {state === 'error' && (
            <>
              <div className="inline-flex h-16 w-16 items-center justify-center rounded-full bg-red-100 text-red-600 dark:bg-red-900/30 dark:text-red-400">
                <FiXCircle size={32} />
              </div>
              <h2 className="text-lg font-semibold text-gray-900 dark:text-gray-100">Verification Failed</h2>
              <p className="text-sm text-gray-500">
                This verification link is invalid, expired, or has already been used.
                Verification links expire after 24 hours.
              </p>
              <div className="space-y-3">
                <Button variant="outline" icon={<FiRefreshCw size={15}/>} loading={loading} onClick={handleResend} className="w-full justify-center">
                  Resend Verification Email
                </Button>
                <Link to="/login" className="block text-sm text-primary-600 hover:text-primary-700 font-medium">
                  Back to Login
                </Link>
              </div>
            </>
          )}
        </div>
      </div>
    </div>
  );
}
