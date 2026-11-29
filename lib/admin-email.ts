import { env } from 'cloudflare:workers';

type EmailEnv = typeof env & {
  RESEND_API_KEY?: string;
  RESET_EMAIL_FROM?: string;
};

function escapeHtml(value: string) {
  return value
    .replaceAll('&', '&amp;')
    .replaceAll('<', '&lt;')
    .replaceAll('>', '&gt;')
    .replaceAll('"', '&quot;')
    .replaceAll("'", '&#039;');
}

export async function sendAdminPasswordResetEmail({
  to,
  resetUrl,
  idempotencyKey,
  language,
}: {
  to: string;
  resetUrl: string;
  idempotencyKey: string;
  language: 'zh' | 'en';
}) {
  const emailEnv = env as EmailEnv;
  const apiKey = emailEnv.RESEND_API_KEY?.trim();
  if (!apiKey) {
    throw new Error('RESET_EMAIL_NOT_CONFIGURED');
  }

  const english = language === 'en';
  const from =
    emailEnv.RESET_EMAIL_FROM?.trim() ||
    (english
      ? 'Letter Trails <onboarding@resend.dev>'
      : '字母探险队 <onboarding@resend.dev>');
  const safeUrl = escapeHtml(resetUrl);
  const subject = english
    ? 'Reset your Letter Trails administrator password'
    : '重置“字母探险队”管理密码';
  const heading = english
    ? 'Reset your administrator password'
    : '重置管理密码';
  const intro = english
    ? 'Someone requested a password reset for the Letter Trails parent and teacher area.'
    : '有人申请重置“字母探险队”的家长/老师管理密码。';
  const action = english ? 'Set a new password' : '设置新密码';
  const expiry = english
    ? 'This link expires in 30 minutes and can be used once.'
    : '这个链接将在 30 分钟后失效，并且只能使用一次。';
  const footer = english
    ? 'If you did not request this reset, you can ignore this email.'
    : '如果不是你发起的，请忽略这封邮件，原密码不会改变。';
  const response = await fetch('https://api.resend.com/emails', {
    method: 'POST',
    headers: {
      Authorization: `Bearer ${apiKey}`,
      'Content-Type': 'application/json',
      'Idempotency-Key': idempotencyKey,
      'User-Agent': 'zimu-tanxiandui/1.0',
    },
    body: JSON.stringify({
      from,
      to: [to],
      subject,
      html: `<div style="font-family:system-ui,sans-serif;line-height:1.7;color:#332e29"><h1 style="font-size:22px">${heading}</h1><p>${intro}</p><p><a href="${safeUrl}" style="display:inline-block;padding:12px 18px;border-radius:10px;background:#ec674c;color:white;text-decoration:none;font-weight:700">${action}</a></p><p>${expiry}</p><p style="color:#75695e;font-size:13px">${footer}</p></div>`,
      text: `${intro} ${expiry}\n\n${resetUrl}\n\n${footer}`,
    }),
  });

  if (!response.ok) {
    throw new Error(`RESET_EMAIL_SEND_FAILED:${response.status}`);
  }
}
