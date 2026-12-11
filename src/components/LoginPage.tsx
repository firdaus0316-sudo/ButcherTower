import React, { useState } from 'react';
import {
  AlertCircle,
  Beef,
  Eye,
  EyeOff,
  Lock,
  User,
} from 'lucide-react';
import { useAuth } from '../context/AuthContext';

export const LoginPage: React.FC = () => {
  const { login } = useAuth();
  const [username, setUsername] = useState('');
  const [password, setPassword] = useState('');
  const [rememberMe, setRememberMe] = useState(true);
  const [showPassword, setShowPassword] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    const res = login(username, password, rememberMe);
    if (!res.ok) setError(res.error ?? 'Gagal login.');
  };

  return (
    <div className="min-h-screen w-full bg-[#F7F7F8] text-zinc-900 flex flex-col items-center justify-center p-4 sm:p-6">
      <div className="w-full max-w-[400px]">
        {/* Crisp Brand Mark */}
        <div className="flex items-center gap-3 mb-6">
          <div className="h-10 w-10 rounded-lg bg-[#B91C1C] flex items-center justify-center shrink-0">
            <Beef className="h-5 w-5 text-white" />
          </div>
          <div>
            <div className="text-sm font-semibold text-zinc-900 leading-tight">
              Butcher Warehouse
            </div>
            <div className="text-xs text-zinc-500">
              Resume Hasil Pekerjaan
            </div>
          </div>
        </div>

        {/* Centered Enterprise Sign-In Card */}
        <div className="rounded-xl bg-white border border-zinc-200 shadow-sm p-6 sm:p-8">
          <div className="mb-6">
            <h1 className="text-xl font-semibold text-zinc-900 tracking-tight">
              Masuk ke Dashboard
            </h1>
            <p className="text-sm text-zinc-500 mt-1">
              Masukkan username dan password akun operasional Anda.
            </p>
          </div>

          {error && (
            <div
              role="alert"
              className="mb-5 flex items-start gap-2.5 rounded-lg bg-rose-50 border border-rose-200 px-3.5 py-2.5 text-sm text-rose-700"
            >
              <AlertCircle className="h-4 w-4 text-rose-600 shrink-0 mt-0.5" />
              <span>{error}</span>
            </div>
          )}

          <form onSubmit={handleSubmit} className="space-y-4">
            <div>
              <label
                htmlFor="username"
                className="block text-xs font-medium text-zinc-700 mb-1.5"
              >
                Username
              </label>
              <div className="relative">
                <User className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-zinc-400" />
                <input
                  id="username"
                  name="username"
                  type="text"
                  autoComplete="username"
                  value={username}
                  onChange={(e) => setUsername(e.target.value)}
                  placeholder="Masukkan username"
                  className="w-full rounded-lg bg-white border border-zinc-300 pl-9 pr-3 py-2 text-sm text-zinc-900 placeholder:text-zinc-400 focus:outline-none focus:border-zinc-900 focus:ring-2 focus:ring-zinc-900/10 transition-colors"
                />
              </div>
            </div>

            <div>
              <label
                htmlFor="password"
                className="block text-xs font-medium text-zinc-700 mb-1.5"
              >
                Password
              </label>
              <div className="relative">
                <Lock className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-zinc-400" />
                <input
                  id="password"
                  name="password"
                  type={showPassword ? 'text' : 'password'}
                  autoComplete="current-password"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="Masukkan password"
                  className="w-full rounded-lg bg-white border border-zinc-300 pl-9 pr-9 py-2 text-sm text-zinc-900 placeholder:text-zinc-400 focus:outline-none focus:border-zinc-900 focus:ring-2 focus:ring-zinc-900/10 transition-colors"
                />
                <button
                  type="button"
                  onClick={() => setShowPassword((prev) => !prev)}
                  aria-label={showPassword ? 'Sembunyikan password' : 'Lihat password'}
                  className="absolute right-2.5 top-1/2 -translate-y-1/2 text-zinc-400 hover:text-zinc-700"
                >
                  {showPassword ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                </button>
              </div>
            </div>

            <div className="flex items-center justify-between pt-0.5">
              <label className="inline-flex items-center gap-2 text-xs text-zinc-600 cursor-pointer select-none">
                <input
                  type="checkbox"
                  checked={rememberMe}
                  onChange={(e) => setRememberMe(e.target.checked)}
                  className="rounded border-zinc-300 text-zinc-900 focus:ring-zinc-900/20"
                />
                Ingat sesi saya
              </label>
            </div>

            <button
              type="submit"
              className="w-full mt-2 rounded-lg bg-zinc-900 hover:bg-zinc-800 active:bg-zinc-950 py-2.5 px-4 text-sm font-medium text-white transition-colors"
            >
              Masuk
            </button>
          </form>
        </div>

        <p className="mt-5 text-center text-xs text-zinc-400">
          Butcher Warehouse · Sistem Laporan Operasional
        </p>
      </div>
    </div>
  );
};
