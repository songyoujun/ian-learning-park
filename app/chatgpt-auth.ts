import { env } from 'cloudflare:workers';
import { headers } from 'next/headers';

type AdminEnv = typeof env & { ADMIN_EMAIL?: string };

export type ChatGPTUser = {
  id: string;
  email: string;
};

export async function getChatGPTUser(): Promise<ChatGPTUser | null> {
  const requestHeaders = await headers();
  const id = requestHeaders.get('oai-authenticated-user-id');
  const email = requestHeaders.get('oai-authenticated-user-email');
  return id && email ? { id, email } : null;
}

export function getChatGPTUserFromRequest(
  request: Request,
): ChatGPTUser | null {
  const id = request.headers.get('oai-authenticated-user-id');
  const email = request.headers.get('oai-authenticated-user-email');
  return id && email ? { id, email } : null;
}

export function chatGPTSignInPath(returnTo: string) {
  const safeReturnTo = returnTo.startsWith('/') ? returnTo : '/';
  return `/signin-with-chatgpt?return_to=${encodeURIComponent(safeReturnTo)}`;
}

export function getConfiguredAdminEmail() {
  const configuredEmail = (env as AdminEnv).ADMIN_EMAIL?.trim().toLowerCase();
  return configuredEmail || 'seedy@sites.test';
}

export function isAdminEmail(email: string) {
  return email.trim().toLowerCase() === getConfiguredAdminEmail();
}
