import { useState } from 'react';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { Link, useNavigate } from 'react-router-dom';
import toast from 'react-hot-toast';
import { Mail, Lock, User, Phone, UserCircle, Zap } from 'lucide-react';
import { AxiosError } from 'axios';

import { authApi } from '../api/auth';
import { useAuth } from '../context/AuthContext';
import { Input, Button } from '../components/ui';
import type { ApiResponse, AuthResponse } from '../types';

const registerSchema = z.object({
  username: z
    .string()
    .min(3, 'Min 3 characters')
    .max(50, 'Max 50 characters')
    .regex(/^[a-zA-Z0-9_]+$/, 'Only letters, numbers, and underscores'),
  email: z.string().email('Enter a valid email'),
  password: z.string().min(8, 'At least 8 characters'),
  fullName: z.string().min(1, 'Full name is required').max(100, 'Max 100 characters'),
  phone: z
    .string()
    .regex(/^[+]?[0-9]{10,15}$/, 'Invalid phone number')
    .optional()
    .or(z.literal('')),
});

type RegisterForm = z.infer<typeof registerSchema>;

export default function RegisterPage() {
  const { login } = useAuth();
  const navigate = useNavigate();
  const [loading, setLoading] = useState(false);

  const {
    register,
    handleSubmit,
    formState: { errors },
  } = useForm<RegisterForm>({ resolver: zodResolver(registerSchema) });

  const onSubmit = async (data: RegisterForm) => {
    setLoading(true);
    const payload = {
      username: data.username,
      email: data.email,
      password: data.password,
      fullName: data.fullName,
      ...(data.phone ? { phone: data.phone } : {}),
    };
    try {
      const res = await authApi.register(payload);
      login(res.data.token);
      toast.success('Account created! Welcome to SterlingPay 🎉');
      navigate('/dashboard', { replace: true });
    } catch (err) {
      const axiosErr = err as AxiosError<ApiResponse<AuthResponse>>;
      const msg = axiosErr.response?.data?.message || 'Registration failed. Please try again.';
      toast.error(msg);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div
      className="min-h-screen flex items-center justify-center p-4 py-12"
      style={{ background: 'var(--sp-bg)' }}
    >
      {/* Background glow */}
      <div
        className="fixed top-0 left-1/2 -translate-x-1/2 w-[600px] h-[400px] opacity-20 pointer-events-none"
        style={{
          background:
            'radial-gradient(ellipse at center, #6366f1 0%, transparent 70%)',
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
            Create Account
          </h1>
          <p className="mt-1 text-sm" style={{ color: 'var(--sp-muted)' }}>
            Join SterlingPay — the smarter wallet
          </p>
        </div>

        <div
          className="rounded-2xl p-8"
          style={{
            background: 'var(--sp-surface)',
            border: '1px solid var(--sp-border)',
            boxShadow: '0 25px 50px rgba(0,0,0,0.4)',
          }}
        >
          <form onSubmit={handleSubmit(onSubmit)} className="flex flex-col gap-4">
            <div className="grid grid-cols-2 gap-4">
              <Input
                label="Username"
                type="text"
                placeholder="john_doe"
                autoComplete="username"
                icon={<User className="w-4 h-4" />}
                error={errors.username?.message}
                {...register('username')}
              />
              <Input
                label="Full Name"
                type="text"
                placeholder="John Doe"
                autoComplete="name"
                icon={<UserCircle className="w-4 h-4" />}
                error={errors.fullName?.message}
                {...register('fullName')}
              />
            </div>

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
              placeholder="Min. 8 characters"
              autoComplete="new-password"
              icon={<Lock className="w-4 h-4" />}
              error={errors.password?.message}
              {...register('password')}
            />

            <Input
              label="Phone (optional)"
              type="tel"
              placeholder="+1234567890"
              autoComplete="tel"
              icon={<Phone className="w-4 h-4" />}
              error={errors.phone?.message}
              {...register('phone')}
            />

            <Button type="submit" loading={loading} className="w-full mt-2">
              Create Account
            </Button>
          </form>

          <p className="mt-6 text-center text-sm" style={{ color: 'var(--sp-muted)' }}>
            Already have an account?{' '}
            <Link
              to="/login"
              className="font-medium hover:underline transition-colors"
              style={{ color: 'var(--sp-accent)' }}
            >
              Sign in
            </Link>
          </p>
        </div>
      </div>
    </div>
  );
}
