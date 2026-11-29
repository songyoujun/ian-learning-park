import { ArrowLeft, LockKeyhole, ShieldCheck } from 'lucide-react';
import { headers } from 'next/headers';

import { AdminClient, type ManagedProfile } from '@/app/admin/admin-client';
import { AdminPasswordGate } from '@/app/admin/admin-password-gate';
import {
  chatGPTSignInPath,
  getChatGPTUser,
  isAdminEmail,
} from '@/app/chatgpt-auth';
import { ensureDatabase, getDatabase } from '@/lib/database';
import {
  ensureAdminSettings,
  isAdminSessionActiveFromCookie,
  maskEmail,
} from '@/lib/admin-auth';

export const dynamic = 'force-dynamic';

export default async function AdminPage() {
  const user = await getChatGPTUser();

  if (!user) {
    return (
      <main className="admin-gate min-h-screen bg-background text-foreground">
        <section className="admin-gate-card">
          <div className="admin-lock" aria-hidden="true">
            <LockKeyhole className="size-7" />
          </div>
          <p className="eyebrow mt-5">家长 / 老师专区</p>
          <h1>登录管理账号</h1>
          <p>只有站点管理员可以查看用户列表和重置孩子的 PIN。</p>
          {/* oxlint-disable-next-line next/no-html-link-for-pages -- Auth must start with a top-level browser navigation. */}
          <a
            href={chatGPTSignInPath('/admin')}
            target="_top"
            className="admin-primary-link"
          >
            <ShieldCheck className="size-5" />
            使用 ChatGPT 账号登录
          </a>
          {/* oxlint-disable-next-line next/no-html-link-for-pages -- Full navigation is intentional for this auth boundary. */}
          <a href="/alphabet" className="admin-back-link">
            <ArrowLeft className="size-4" />
            返回孩子登录页
          </a>
        </section>
      </main>
    );
  }

  if (!isAdminEmail(user.email)) {
    return (
      <main className="admin-gate min-h-screen bg-background text-foreground">
        <section className="admin-gate-card">
          <div className="admin-lock is-denied" aria-hidden="true">
            ⛔
          </div>
          <p className="eyebrow mt-5">家长 / 老师专区</p>
          <h1>这个账号没有管理权限</h1>
          <p>请使用站点管理员的 ChatGPT 账号登录。</p>
          {/* oxlint-disable-next-line next/no-html-link-for-pages -- Sign-out is owned by the Sites dispatcher. */}
          <a
            href="/signout-with-chatgpt?return_to=/admin"
            className="admin-primary-link"
          >
            换一个账号
          </a>
          {/* oxlint-disable-next-line next/no-html-link-for-pages -- Full navigation is intentional for this auth boundary. */}
          <a href="/alphabet" className="admin-back-link">
            <ArrowLeft className="size-4" />
            返回孩子登录页
          </a>
        </section>
      </main>
    );
  }

  const settings = await ensureAdminSettings();
  const requestHeaders = await headers();
  const hasAdminSession = await isAdminSessionActiveFromCookie(
    requestHeaders.get('cookie') ?? '',
    user.id,
  );
  if (!hasAdminSession) {
    return (
      <AdminPasswordGate
        maskedRecoveryEmail={maskEmail(settings.recovery_email)}
        usesDefaultPassword={Boolean(settings.must_change_password)}
      />
    );
  }

  await ensureDatabase();
  const rows = await getDatabase()
    .prepare(
      `SELECT id, username, avatar, current_lesson, password_hash
       FROM profiles
       ORDER BY last_seen_at DESC
       LIMIT 200`,
    )
    .all<{
      id: string;
      username: string;
      avatar: string;
      current_lesson: number;
      password_hash: string | null;
    }>();
  const profiles: ManagedProfile[] = rows.results.map((profile) => ({
    id: profile.id,
    username: profile.username,
    avatar: profile.avatar,
    currentLesson: profile.current_lesson,
    hasPin: Boolean(profile.password_hash),
  }));

  return (
    <main className="admin-page min-h-screen bg-background text-foreground">
      <div className="admin-shell">
        <header className="admin-header">
          <div>
            <p className="eyebrow">字母探险队 · 家长 / 老师专区</p>
            <h1>家长管理中心</h1>
            <p>管理孩子的 PIN、管理密码和重置邮箱。</p>
          </div>
          {/* oxlint-disable-next-line next/no-html-link-for-pages -- Full navigation is intentional for this auth boundary. */}
          <a href="/alphabet" className="admin-back-link">
            <ArrowLeft className="size-4" />
            返回学习页面
          </a>
        </header>
        <section className="admin-panel" aria-label="用户 PIN 管理">
          <AdminClient
            initialProfiles={profiles}
            initialRecoveryEmail={settings.recovery_email ?? ''}
            mustChangePassword={Boolean(settings.must_change_password)}
          />
        </section>
      </div>
    </main>
  );
}
