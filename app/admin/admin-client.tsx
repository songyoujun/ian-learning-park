'use client';

import { useMemo, useState } from 'react';
import {
  AlertTriangle,
  Check,
  KeyRound,
  LogOut,
  Mail,
  Save,
  Search,
  ShieldCheck,
  UserRound,
} from 'lucide-react';

import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { readJsonResponse } from '@/lib/client-response';

export type ManagedProfile = {
  id: string;
  username: string;
  avatar: string;
  currentLesson: number;
  hasPin: boolean;
};

export function AdminClient({
  initialProfiles,
  initialRecoveryEmail,
  mustChangePassword,
}: {
  initialProfiles: ManagedProfile[];
  initialRecoveryEmail: string;
  mustChangePassword: boolean;
}) {
  const [profiles] = useState(initialProfiles);
  const [query, setQuery] = useState('');
  const [recoveryEmail, setRecoveryEmail] = useState(initialRecoveryEmail);
  const [currentPassword, setCurrentPassword] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [savingSettings, setSavingSettings] = useState(false);
  const [settingsMessage, setSettingsMessage] = useState('');
  const [settingsError, setSettingsError] = useState('');
  const [usesDefaultPassword, setUsesDefaultPassword] =
    useState(mustChangePassword);
  const [resettingId, setResettingId] = useState<string | null>(null);
  const [resetResult, setResetResult] = useState<{
    username: string;
    pin: string;
  } | null>(null);
  const [error, setError] = useState('');

  const visibleProfiles = useMemo(() => {
    const normalized = query.trim().toLowerCase();
    if (!normalized) return profiles;
    return profiles.filter((profile) =>
      profile.username.toLowerCase().includes(normalized),
    );
  }, [profiles, query]);

  const saveSettings = async (event: React.SyntheticEvent<HTMLFormElement>) => {
    event.preventDefault();
    setSettingsError('');
    setSettingsMessage('');
    if (newPassword !== confirmPassword) {
      setSettingsError('两次输入的新密码不一致');
      return;
    }
    setSavingSettings(true);
    try {
      const response = await fetch('/api/admin/settings', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          recoveryEmail,
          currentPassword,
          newPassword,
        }),
      });
      const payload = await readJsonResponse<{
        recoveryEmail?: string;
        passwordChanged?: boolean;
        error?: string;
      }>(response, '暂时无法保存安全设置');
      if (!response.ok) {
        throw new Error(payload.error ?? '暂时无法保存安全设置');
      }
      if (payload.recoveryEmail) setRecoveryEmail(payload.recoveryEmail);
      if (payload.passwordChanged) {
        setUsesDefaultPassword(false);
        setCurrentPassword('');
        setNewPassword('');
        setConfirmPassword('');
      }
      setSettingsMessage(
        payload.passwordChanged
          ? '管理密码和重置邮箱已更新。'
          : '重置邮箱已更新。',
      );
    } catch (caughtError) {
      setSettingsError(
        caughtError instanceof Error
          ? caughtError.message
          : '暂时无法保存安全设置',
      );
    } finally {
      setSavingSettings(false);
    }
  };

  const signOut = async () => {
    await fetch('/api/admin/session', { method: 'DELETE' });
    window.location.assign('/admin');
  };

  const resetPin = async (profile: ManagedProfile) => {
    setResettingId(profile.id);
    setResetResult(null);
    setError('');
    try {
      const response = await fetch('/api/admin/reset-pin', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ profileId: profile.id }),
      });
      const payload = await readJsonResponse<{
        pin?: string;
        error?: string;
      }>(response, '暂时无法重置 PIN');
      if (!response.ok || !payload.pin) {
        throw new Error(payload.error ?? '暂时无法重置 PIN');
      }
      setResetResult({ username: profile.username, pin: payload.pin });
    } catch (caughtError) {
      setError(
        caughtError instanceof Error ? caughtError.message : '暂时无法重置 PIN',
      );
    } finally {
      setResettingId(null);
    }
  };

  return (
    <>
      {usesDefaultPassword && (
        <div className="admin-password-warning" role="alert">
          <AlertTriangle className="size-5" aria-hidden="true" />
          <div>
            <strong>目前仍在使用初始管理密码</strong>
            <p>请在下面设置自己的管理密码，避免他人猜到。</p>
          </div>
        </div>
      )}

      <section
        className="admin-settings"
        aria-labelledby="admin-settings-title"
      >
        <div className="admin-section-heading">
          <div>
            <p className="eyebrow">安全设置</p>
            <h2 id="admin-settings-title">管理密码与重置邮箱</h2>
          </div>
          <Button
            type="button"
            variant="ghost"
            onClick={() => void signOut()}
            className="admin-logout-button"
          >
            <LogOut className="size-4" />
            退出管理
          </Button>
        </div>

        <form className="admin-settings-form" onSubmit={saveSettings}>
          <label htmlFor="recovery-email">
            <Mail className="size-4" aria-hidden="true" />
            重置邮箱
          </label>
          <Input
            id="recovery-email"
            type="email"
            value={recoveryEmail}
            onChange={(event) => setRecoveryEmail(event.target.value)}
            autoComplete="email"
            maxLength={254}
            required
            placeholder="name@example.com"
            className="h-11 rounded-xl border-[#d9cab8] bg-white font-bold"
          />

          <div className="admin-password-grid">
            <div>
              <label htmlFor="current-admin-password">当前管理密码</label>
              <Input
                id="current-admin-password"
                type="password"
                value={currentPassword}
                onChange={(event) => setCurrentPassword(event.target.value)}
                autoComplete="current-password"
                maxLength={72}
                placeholder="修改密码时填写"
                className="mt-2 h-11 rounded-xl border-[#d9cab8] bg-white font-bold"
              />
            </div>
            <div>
              <label htmlFor="new-admin-password">新管理密码</label>
              <Input
                id="new-admin-password"
                type="password"
                value={newPassword}
                onChange={(event) => setNewPassword(event.target.value)}
                autoComplete="new-password"
                minLength={6}
                maxLength={72}
                placeholder="至少 6 个字符"
                className="mt-2 h-11 rounded-xl border-[#d9cab8] bg-white font-bold"
              />
            </div>
            <div>
              <label htmlFor="confirm-new-admin-password">确认新密码</label>
              <Input
                id="confirm-new-admin-password"
                type="password"
                value={confirmPassword}
                onChange={(event) => setConfirmPassword(event.target.value)}
                autoComplete="new-password"
                minLength={6}
                maxLength={72}
                placeholder="再次输入新密码"
                className="mt-2 h-11 rounded-xl border-[#d9cab8] bg-white font-bold"
              />
            </div>
          </div>

          <p className="admin-settings-help">
            只修改邮箱时，可以把三个密码框留空。修改密码后，其他管理登录会自动退出。
          </p>
          {settingsMessage && (
            <output className="admin-success">{settingsMessage}</output>
          )}
          {settingsError && (
            <p className="admin-error" role="alert">
              {settingsError}
            </p>
          )}
          <Button
            type="submit"
            disabled={
              savingSettings ||
              !recoveryEmail.trim() ||
              Boolean(newPassword && (!currentPassword || !confirmPassword))
            }
            className="admin-save-button"
          >
            <Save className="size-4" />
            {savingSettings ? '正在保存…' : '保存安全设置'}
          </Button>
        </form>
      </section>

      <div className="admin-section-divider" />
      <div className="admin-section-heading admin-users-heading">
        <div>
          <p className="eyebrow">孩子账号</p>
          <h2>用户与 PIN 管理</h2>
        </div>
      </div>
      <div className="admin-search">
        <Search className="size-4" aria-hidden="true" />
        <Input
          value={query}
          onChange={(event) => setQuery(event.target.value)}
          placeholder="搜索用户名"
          aria-label="搜索用户名"
          className="h-11 border-0 bg-transparent px-0 shadow-none focus-visible:ring-0"
        />
      </div>

      {resetResult && (
        <output className="pin-result">
          <div className="pin-result-icon" aria-hidden="true">
            <Check className="size-5" />
          </div>
          <div>
            <p>
              <strong translate="no">{resetResult.username}</strong> 的新 PIN
            </p>
            <div className="new-pin" aria-label={`新 PIN ${resetResult.pin}`}>
              {resetResult.pin}
            </div>
            <p className="pin-result-help">
              请现在告诉孩子；离开页面后将不再显示。
            </p>
          </div>
        </output>
      )}

      {error && (
        <p className="admin-error" role="alert">
          {error}
        </p>
      )}

      <div className="profile-list">
        {visibleProfiles.length === 0 ? (
          <div className="admin-empty">
            <UserRound className="size-6" />
            没有找到这个用户
          </div>
        ) : (
          visibleProfiles.map((profile) => (
            <article className="profile-row" key={profile.id}>
              <span className="profile-avatar" aria-hidden="true">
                {profile.avatar}
              </span>
              <div className="profile-copy">
                <h2 translate="no">{profile.username}</h2>
                <p>
                  已到第 {Math.min(profile.currentLesson + 1, 14)} 站 ·{' '}
                  {profile.hasPin ? 'PIN 已设置' : '等待设置 PIN'}
                </p>
              </div>
              <Button
                type="button"
                variant="outline"
                disabled={resettingId !== null}
                onClick={() => void resetPin(profile)}
                className="h-10 rounded-xl border-[#c9ddd9] bg-white font-black text-[#167970] hover:bg-[#edf8f5]"
              >
                <KeyRound className="size-4" />
                {resettingId === profile.id ? '重置中…' : '重置 PIN'}
              </Button>
            </article>
          ))
        )}
      </div>

      <div className="admin-safety-note">
        <ShieldCheck className="size-5" aria-hidden="true" />
        每次重置都会让旧 PIN 和该用户的现有登录失效。
      </div>
    </>
  );
}
