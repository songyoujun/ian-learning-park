'use client';

import { useState, type SyntheticEvent } from 'react';
import { CheckCircle2, KeyRound } from 'lucide-react';

import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { readJsonResponse } from '@/lib/client-response';

export function ResetAdminPasswordClient({ token }: { token: string }) {
  const [newPassword, setNewPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [complete, setComplete] = useState(false);
  const [error, setError] = useState('');

  const submit = async (event: SyntheticEvent<HTMLFormElement>) => {
    event.preventDefault();
    setError('');
    if (newPassword !== confirmPassword) {
      setError('两次输入的新密码不一致');
      return;
    }
    setSubmitting(true);
    try {
      const response = await fetch('/api/admin/complete-password-reset', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ token, newPassword }),
      });
      const payload = await readJsonResponse<{ error?: string }>(
        response,
        '暂时无法重置密码',
      );
      if (!response.ok) {
        throw new Error(payload.error ?? '暂时无法重置密码');
      }
      setComplete(true);
    } catch (caughtError) {
      setError(
        caughtError instanceof Error ? caughtError.message : '暂时无法重置密码',
      );
    } finally {
      setSubmitting(false);
    }
  };

  if (complete) {
    return (
      <div className="admin-reset-complete">
        <CheckCircle2 className="size-9" aria-hidden="true" />
        <h2>管理密码已更新</h2>
        <p>旧密码和其他管理登录已经失效。</p>
        {/* oxlint-disable-next-line next/no-html-link-for-pages -- Full navigation is intentional after resetting auth. */}
        <a href="/admin" className="admin-primary-link">
          返回管理页面
        </a>
      </div>
    );
  }

  return (
    <form className="admin-password-form" onSubmit={submit}>
      <label htmlFor="new-admin-password">新管理密码</label>
      <div className="password-field">
        <KeyRound className="size-4" aria-hidden="true" />
        <Input
          id="new-admin-password"
          type="password"
          value={newPassword}
          onChange={(event) => setNewPassword(event.target.value)}
          autoComplete="new-password"
          minLength={6}
          maxLength={72}
          className="h-12 rounded-2xl border-[#d9cab8] bg-white pr-4 pl-10 text-base font-bold"
        />
      </div>
      <label htmlFor="confirm-admin-password">再输入一次</label>
      <div className="password-field">
        <KeyRound className="size-4" aria-hidden="true" />
        <Input
          id="confirm-admin-password"
          type="password"
          value={confirmPassword}
          onChange={(event) => setConfirmPassword(event.target.value)}
          autoComplete="new-password"
          minLength={6}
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
        disabled={
          submitting || newPassword.length < 6 || confirmPassword.length < 6
        }
        className="admin-submit-button"
      >
        {submitting ? '正在保存…' : '保存新密码'}
      </Button>
    </form>
  );
}
