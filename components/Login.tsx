import React, { useState } from 'react';
import { useFleet } from '../context/FleetContext';
import { UserRole } from '../types';
import { Truck, Shield, User as UserIcon, Lock } from 'lucide-react';

export const Login: React.FC = () => {
  const { login } = useFleet();
  const [role, setRole] = useState<UserRole>(UserRole.ADMIN);
  const [username, setUsername] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    setLoading(true);
    const success = await login(username, password, role);
    if (!success) {
      setError('Invalid credentials or account inactive');
    }
    setLoading(false);
  };

  return (
    <div className="min-h-screen bg-slate-900 flex items-center justify-center p-4">
      <div className="bg-white rounded-2xl shadow-2xl w-full max-w-md overflow-hidden">
        <div className="bg-blue-600 p-8 text-center">
          <div className="mx-auto bg-white/20 w-16 h-16 rounded-full flex items-center justify-center mb-4 backdrop-blur-sm">
            <Truck className="text-white w-8 h-8" />
          </div>
          <h1 className="text-2xl font-bold text-white">FleetMaster Pro</h1>
          <p className="text-blue-100">Secure Fleet Management System</p>
        </div>

        <div className="p-8">
          <div className="flex gap-4 mb-6 p-1 bg-gray-100 rounded-lg">
            <button
              onClick={() => setRole(UserRole.ADMIN)}
              className={`flex-1 flex items-center justify-center gap-2 py-2 rounded-md transition-all ${
                role === UserRole.ADMIN ? 'bg-white shadow-sm text-blue-600 font-medium' : 'text-gray-500 hover:text-gray-700'
              }`}
            >
              <Shield size={16} /> Admin
            </button>
            <button
              onClick={() => setRole(UserRole.DRIVER)}
              className={`flex-1 flex items-center justify-center gap-2 py-2 rounded-md transition-all ${
                role === UserRole.DRIVER ? 'bg-white shadow-sm text-green-600 font-medium' : 'text-gray-500 hover:text-gray-700'
              }`}
            >
              <Truck size={16} /> Driver
            </button>
          </div>

          <form onSubmit={handleSubmit} className="space-y-4">
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">Username</label>
              <div className="relative">
                <UserIcon className="absolute left-3 top-2.5 text-gray-400 w-5 h-5" />
                <input
                  type="text"
                  value={username}
                  onChange={(e) => setUsername(e.target.value)}
                  className="w-full pl-10 pr-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500 outline-none"
                  placeholder="Enter username"
                  required
                />
              </div>
            </div>

            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">Password</label>
              <div className="relative">
                <Lock className="absolute left-3 top-2.5 text-gray-400 w-5 h-5" />
                <input
                  type="password"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  className="w-full pl-10 pr-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500 outline-none"
                  placeholder="Enter password"
                  required
                />
              </div>
            </div>

            {error && <div className="text-red-500 text-sm text-center">{error}</div>}

            <button
              type="submit"
              disabled={loading}
              className={`w-full py-3 rounded-lg text-white font-medium transition-colors ${
                role === UserRole.ADMIN ? 'bg-blue-600 hover:bg-blue-700' : 'bg-green-600 hover:bg-green-700'
              } ${loading ? 'opacity-70 cursor-not-allowed' : ''}`}
            >
              {loading ? 'Authenticating...' : `Login as ${role === UserRole.ADMIN ? 'Administrator' : 'Driver'}`}
            </button>
          </form>

          <div className="mt-6 text-center text-xs text-gray-400">
             <p>Default Admin: admin / password</p>
             <p>Default Driver: driver1 / 123</p>
          </div>
        </div>
      </div>
    </div>
  );
};
