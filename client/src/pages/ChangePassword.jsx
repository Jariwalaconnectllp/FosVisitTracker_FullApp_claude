import { useState } from 'react';
import toast from 'react-hot-toast';
import api from '../services/api';

export default function ChangePassword() {
  const [form, setForm] = useState({ currentPassword: '', newPassword: '', confirmPassword: '' });
  const [showCurrent, setShowCurrent] = useState(false);
  const [showNew, setShowNew] = useState(false);
  const [loading, setLoading] = useState(false);

  const EyeIcon = ({ show, toggle }) => (
    <button type="button" onClick={toggle} tabIndex={-1}
      className="absolute right-3 top-1/2 -translate-y-1/2 text-gray-400 hover:text-gray-600 focus:outline-none">
      {show ? (
        <svg className="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M13.875 18.825A10.05 10.05 0 0112 19c-4.478 0-8.268-2.943-9.543-7a9.97 9.97 0 011.563-3.029m5.858.908a3 3 0 114.243 4.243M9.878 9.878l4.242 4.242M9.88 9.88l-3.29-3.29m7.532 7.532l3.29 3.29M3 3l3.59 3.59m0 0A9.953 9.953 0 0112 5c4.478 0 8.268 2.943 9.543 7a10.025 10.025 0 01-4.132 5.411m0 0L21 21" />
        </svg>
      ) : (
        <svg className="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 12a3 3 0 11-6 0 3 3 0 016 0z" />
          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M2.458 12C3.732 7.943 7.523 5 12 5c4.478 0 8.268 2.943 9.542 7-1.274 4.057-5.064 7-9.542 7-4.477 0-8.268-2.943-9.542-7z" />
        </svg>
      )}
    </button>
  );

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (form.newPassword !== form.confirmPassword) return toast.error('New passwords do not match');
    if (form.newPassword.length < 6) return toast.error('New password must be at least 6 characters');
    if (form.newPassword === form.currentPassword) return toast.error('New password must be different from current password');

    setLoading(true);
    try {
      await api.post('/auth/change-password', {
        currentPassword: form.currentPassword,
        newPassword: form.newPassword,
      });
      toast.success('Password changed successfully!');
      setForm({ currentPassword: '', newPassword: '', confirmPassword: '' });
    } catch (err) {
      toast.error(err.response?.data?.message || 'Failed to change password');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="max-w-md mx-auto">
      <h1 className="text-xl font-bold text-gray-900 mb-1">Change Password</h1>
      <p className="text-sm text-gray-500 mb-6">Update your account password</p>

      <div className="card space-y-5">
        <div>
          <label className="label">Current Password</label>
          <div className="relative">
            <input
              type={showCurrent ? 'text' : 'password'}
              required
              className="input pr-12"
              value={form.currentPassword}
              onChange={(e) => setForm({ ...form, currentPassword: e.target.value })}
              placeholder="Enter your current password"
            />
            <EyeIcon show={showCurrent} toggle={() => setShowCurrent(!showCurrent)} />
          </div>
        </div>

        <div>
          <label className="label">New Password</label>
          <div className="relative">
            <input
              type={showNew ? 'text' : 'password'}
              required
              className="input pr-12"
              value={form.newPassword}
              onChange={(e) => setForm({ ...form, newPassword: e.target.value })}
              placeholder="Minimum 6 characters"
            />
            <EyeIcon show={showNew} toggle={() => setShowNew(!showNew)} />
          </div>
          {form.newPassword && (
            <div className="mt-1.5 flex gap-1">
              {[1,2,3,4].map(i => (
                <div key={i} className={`h-1 flex-1 rounded-full transition-colors ${
                  form.newPassword.length >= i * 2
                    ? form.newPassword.length >= 8 ? 'bg-green-500' : 'bg-amber-400'
                    : 'bg-gray-200'
                }`} />
              ))}
              <span className="text-xs text-gray-400 ml-1">
                {form.newPassword.length < 6 ? 'Too short' : form.newPassword.length < 8 ? 'OK' : 'Strong'}
              </span>
            </div>
          )}
        </div>

        <div>
          <label className="label">Confirm New Password</label>
          <div className="relative">
            <input
              type="password"
              required
              className={`input pr-12 ${form.confirmPassword && form.newPassword !== form.confirmPassword ? 'border-red-400 focus:ring-red-400' : ''}`}
              value={form.confirmPassword}
              onChange={(e) => setForm({ ...form, confirmPassword: e.target.value })}
              placeholder="Re-enter new password"
            />
            {form.confirmPassword && form.newPassword === form.confirmPassword && (
              <span className="absolute right-3 top-1/2 -translate-y-1/2 text-green-500">✓</span>
            )}
          </div>
          {form.confirmPassword && form.newPassword !== form.confirmPassword && (
            <p className="text-xs text-red-500 mt-1">Passwords do not match</p>
          )}
        </div>

        <button
          onClick={handleSubmit}
          disabled={loading || !form.currentPassword || !form.newPassword || !form.confirmPassword}
          className="btn-primary w-full py-3"
        >
          {loading ? 'Changing...' : '🔒 Change Password'}
        </button>

        <div className="bg-blue-50 rounded-lg p-3 text-xs text-blue-700">
          <p className="font-medium mb-1">Password tips:</p>
          <ul className="space-y-0.5 list-disc list-inside text-blue-600">
            <li>Minimum 6 characters</li>
            <li>Use a mix of letters and numbers</li>
            <li>Avoid using your name or email</li>
            <li>Don't share your password with anyone</li>
          </ul>
        </div>
      </div>
    </div>
  );
}
