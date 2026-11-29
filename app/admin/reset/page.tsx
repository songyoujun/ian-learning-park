import { ArrowLeft, KeyRound, LockKeyhole, ShieldCheck } from 'lucide-react';

import { ResetAdminPasswordClient } from '@/app/admin/reset/reset-client';
import {
  chatGPTSignInPath,
  getChatGPTUser,
  isAdminEmail,
} from '@/app/chatgpt-auth';

export const dynamic = 'force-dynamic';

export default async function AdminPasswordResetPage({
  searchParams,
}: {
  searchParams: Promise<{ token?: string }>;
}) {
  const { token = '' } = await searchParams;
  const safeToken = /^[A-Za-z0-9_-]{40,64}$/.test(token) ? token : '';
  const returnTo = safeToken
    ? `/admin/reset?token=${encodeURIComponent(safeToken)}`
    : '/admin/reset';
  const user = await getChatGPTUser();

  if (!user) {
    return (
      <main className="admin-gate min-h-screen bg-background text-foreground">
        <section className="admin-gate-card">
          <div className="admin-lock" aria-hidden="true">
            <LockKeyhole className="size-7" />
          </div>
          <p className="eyebrow mt-5">管理密码重置</p>
          <h1>先验证管理员身份</h1>
          <p>请使用站点管理员的 ChatGPT 账号继续。</p>
          <a
            href={chatGPTSignInPath(returnTo)}
            target="_top"
            className="admin-primary-link"
          >
            <ShieldCheck className="size-5" />
            使用 ChatGPT 账号登录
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
          <p className="eyebrow mt-5">管理密码重置</p>
          <h1>这个账号没有管理权限</h1>
          <p>请使用站点管理员的 ChatGPT 账号打开邮件链接。</p>
          {/* oxlint-disable-next-line next/no-html-link-for-pages -- Sign-out is owned by the Sites dispatcher. */}
          <a
            href="/signout-with-chatgpt?return_to=/admin"
            className="admin-primary-link"
          >
            换一个账号
          </a>
        </section>
      </main>
    );
  }

  return (
    <main className="admin-gate min-h-screen bg-background text-foreground">
      <section className="admin-gate-card">
        <div className="admin-lock" aria-hidden="true">
          <KeyRound className="size-7" />
        </div>
        <p className="eyebrow mt-5">管理密码重置</p>
        <h1>{safeToken ? '设置新管理密码' : '重置链接无效'}</h1>
        {safeToken ? (
          <>
            <p>请输入 6—72 个字符。保存后，这个邮件链接会立即失效。</p>
            <ResetAdminPasswordClient token={safeToken} />
          </>
        ) : (
          <p>链接不完整或已损坏，请回到管理登录页面重新申请。</p>
        )}
        {/* oxlint-disable-next-line next/no-html-link-for-pages -- Full navigation is intentional for this auth boundary. */}
        <a href="/admin" className="admin-back-link">
          <ArrowLeft className="size-4" />
          返回管理登录
        </a>
      </section>
    </main>
  );
}
