'use client';

import { useState, type SyntheticEvent } from 'react';
import {
  ArrowLeft,
  KeyRound,
  LockKeyhole,
  Mail,
  ShieldCheck,
} from 'lucide-react';

import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { readJsonResponse } from '@/lib/client-response';

export function AdminPasswordGate({
  maskedRecoveryEmail,
  usesDefaultPassword,
}: {
  maskedRecoveryEmail: string | null;
  usesDefaultPassword: boolean;
}) {
  const [password, setPassword] = useState('');
  const [mode, setMode] = useState<'login' | 'forgot'>('login');
  const [submitting, setSubmitting] = useState(false);
  const [message, setMessage] = useState('');
  const [error, setError] = useState('');

  const signIn = async (event: SyntheticEvent<HTMLFormElement>) => {
    event.preventDefault();
    setSubmitting(true);
    setError('');
    try {
      const response = await fetch('/api/admin/session', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ password }),
      });
      const payload = await readJsonResponse<{ error?: string }>(
        response,
        '暂时无法进入管理页面',
      );
      if (!response.ok) {
        throw new Error(payload.error ?? '暂时无法进入管理页面');
      }
      window.location.assign('/admin');
    } catch (caughtError) {
      setError(
        caughtError instanceof Error
          ? caughtError.message
          : '暂时无法进入管理页面',
      );
    } finally {
      setSubmitting(false);
    }
  };

  const requestReset = async () => {
    setSubmitting(true);
    setError('');
    setMessage('');
    try {
      const response = await fetch('/api/admin/request-password-reset', {
        method: 'POST',
      });
      const payload = await readJsonResponse<{
        error?: string;
        maskedEmail?: string;
      }>(response, '暂时无法发送重置邮件');
      if (!response.ok) {
        throw new Error(payload.error ?? '暂时无法发送重置邮件');
      }
      setMessage(`重置邮件已发送到 ${payload.maskedEmail ?? '你的重置邮箱'}。`);
    } catch (caughtError) {
      setError(
        caughtError instanceof Error
          ? caughtError.message
          : '暂时无法发送重置邮件',
      );
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <main className="admin-gate min-h-screen bg-background text-foreground">
      <section className="admin-gate-card">
        <div className="admin-lock" aria-hidden="true">
          {mode === 'login' ? (
            <LockKeyhole className="size-7" />
          ) : (
            <Mail className="size-7" />
          )}
        </div>
        <p className="eyebrow mt-5">家长 / 老师专区</p>
        <h1>{mode === 'login' ? '输入管理密码' : '邮件重置密码'}</h1>

        {mode === 'login' ? (
          <>
            <p>这层密码专门保护用户资料、PIN 重置和排行榜管理。</p>
            {usesDefaultPassword && (
              <div className="admin-default-password" role="note">
                <ShieldCheck className="size-4" aria-hidden="true" />
                首次登录请使用部署时设置的初始管理密码。
              </div>
            )}
            <form className="admin-password-form" onSubmit={signIn}>
              <label htmlFor="admin-password">管理密码</label>
              <div className="password-field">
                <KeyRound className="size-4" aria-hidden="true" />
                <Input
                  id="admin-password"
                  type="password"
                  value={password}
                  onChange={(event) => setPassword(event.target.value)}
                  autoComplete="current-password"
                  maxLength={72}
                  className="h-12 rounded-2xl border-[#d9cab8] bg-white pr-4 pl-10 text-base font-bold"
                />
              </div>
              {error && (
                <p className="admin-error" role="alert">
                  {error}
                </p>
              )}
              <Button
                type="submit"
                disabled={submitting || !password}
                className="admin-submit-button"
              >
                <LockKeyhole className="size-4" />
                {submitting ? '正在验证…' : '进入管理页面'}
              </Button>
            </form>
            <button
              type="button"
              className="admin-text-button"
              onClick={() => {
                setMode('forgot');
                setError('');
              }}
            >
              忘记管理密码？
            </button>
          </>
        ) : (
          <>
            <p>
              点击后会把一次性重置链接发送到{' '}
              <strong>{maskedRecoveryEmail ?? '已设置的重置邮箱'}</strong>。
            </p>
            {message && <output className="admin-success">{message}</output>}
            {error && (
              <p className="admin-error" role="alert">
                {error}
              </p>
            )}
            <Button
              type="button"
              disabled={submitting || Boolean(message)}
              onClick={() => void requestReset()}
              className="admin-submit-button"
            >
              <Mail className="size-4" />
              {submitting
                ? '正在发送…'
                : message
                  ? '邮件已发送'
                  : '发送重置邮件'}
            </Button>
            <button
              type="button"
              className="admin-text-button"
              onClick={() => {
                setMode('login');
                setError('');
                setMessage('');
              }}
            >
              返回输入密码
            </button>
          </>
        )}

        {/* oxlint-disable-next-line next/no-html-link-for-pages -- Full navigation is intentional for this auth boundary. */}
        <a href="/alphabet" className="admin-back-link">
          <ArrowLeft className="size-4" />
          返回孩子登录页
        </a>
      </section>
    </main>
  );
}
