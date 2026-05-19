import { useState } from 'react';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import toast from 'react-hot-toast';
import { Mail, Lock, Zap } from 'lucide-react';
import { AxiosError } from 'axios';

import { authApi } from '../api/auth';
import { useAuth } from '../context/AuthContext';
import { Input, Button } from '../components/ui';
import type { ApiResponse, AuthResponse } from '../types';

const loginSchema = z.object({
  email: z.string().email('Enter a valid email'),
  password: z.string().min(1, 'Password is required'),
});

type LoginForm = z.infer<typeof loginSchema>;

export default function LoginPage() {
  const { login } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();
  const [loading, setLoading] = useState(false);

  const from = (location.state as { from?: { pathname: string } })?.from?.pathname || '/dashboard';

  const {
    register,
    handleSubmit,
    formState: { errors },
  } = useForm<LoginForm>({ resolver: zodResolver(loginSchema) });

  const onSubmit = async (data: LoginForm) => {
    setLoading(true);
    try {
      const res = await authApi.login(data);
      login(res.data.token);
      toast.success(`Welcome back, ${res.data.username}!`);
      navigate(from, { replace: true });
    } catch (err) {
      const axiosErr = err as AxiosError<ApiResponse<AuthResponse>>;
      const msg =
        axiosErr.response?.data?.message || 'Invalid email or password';
      toast.error(msg);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div
      className="min-h-screen flex items-center justify-center p-4"
      style={{ background: 'var(--sp-bg)' }}
    >
      {/* Background glow */}
      <div
        className="fixed top-0 left-1/2 -translate-x-1/2 w-[600px] h-[400px] opacity-20 pointer-events-none"
        style={{
          background:
            'radial-gradient(ellipse at center, var(--sp-accent) 0%, transparent 70%)',
          filter: 'blur(60px)',
        }}
      />

      <div className="w-full max-w-md relative">
        {/* Logo */}
        <div className="text-center mb-10">
          <div
            className="inline-flex items-center justify-center w-14 h-14 rounded-2xl mb-4"
            style={{
              background: 'linear-gradient(135deg, var(--sp-accent), #6366f1)',
              boxShadow: '0 0 30px var(--sp-accent-glow)',
            }}
          >
            <Zap className="w-7 h-7 text-white" fill="white" />
          </div>
          <h1
            className="text-3xl font-bold tracking-tight"
            style={{ color: 'var(--sp-text)' }}
          >
            SterlingPay
          </h1>
          <p className="mt-1 text-sm" style={{ color: 'var(--sp-muted)' }}>
            Sign in to your account
          </p>
        </div>

        {/* Form card */}
        <div
          className="rounded-2xl p-8"
          style={{
            background: 'var(--sp-surface)',
            border: '1px solid var(--sp-border)',
            boxShadow: '0 25px 50px rgba(0,0,0,0.4)',
          }}
        >
          <form onSubmit={handleSubmit(onSubmit)} className="flex flex-col gap-5">
            <Input
              label="Email"
              type="email"
              placeholder="you@example.com"
              autoComplete="email"
              icon={<Mail className="w-4 h-4" />}
              error={errors.email?.message}
              {...register('email')}
            />
            <Input
              label="Password"
              type="password"
              placeholder="••••••••"
              autoComplete="current-password"
              icon={<Lock className="w-4 h-4" />}
              error={errors.password?.message}
              {...register('password')}
            />

            <Button type="submit" loading={loading} className="w-full mt-2" size="md">
              Sign In
            </Button>
          </form>

          <p className="mt-6 text-center text-sm" style={{ color: 'var(--sp-muted)' }}>
            Don't have an account?{' '}
            <Link
              to="/register"
              className="font-medium transition-colors hover:underline"
              style={{ color: 'var(--sp-accent)' }}
            >
              Create account
            </Link>
          </p>
        </div>
      </div>
    </div>
  );
}
