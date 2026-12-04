import { createHmac, timingSafeEqual } from 'node:crypto';

export const workspacePattern = /^[a-z0-9][a-z0-9-]{0,46}$/;
const cookieName = 'atlas_session';
const sessionSeconds = 3600 * 4;

export function safeEqual(left, right) {
  return typeof left === 'string' && typeof right === 'string' &&
    Buffer.byteLength(left) === Buffer.byteLength(right) &&
    timingSafeEqual(Buffer.from(left), Buffer.from(right));
}

export function createAuth(config) {
  const sign = value => createHmac('sha256', config.sessionSecret).update(value).digest('base64url');

  function session(request) {
    if (config.demo) return { workspace: config.workspace, role: 'owner', actor: 'demo' };
    const cookie = (request.headers.cookie ?? '').split(';').map(value => value.trim())
      .find(value => value.startsWith(`${cookieName}=`))?.slice(cookieName.length + 1);
    if (!cookie) return null;
    const [payload, tag, extra] = cookie.split('.');
    if (extra != null || !safeEqual(tag, sign(payload))) return null;
    try {
      const data = JSON.parse(Buffer.from(payload, 'base64url'));
      return data.expires > Date.now() ? data : null;
    } catch { return null; }
  }

  function cookie(user) {
    const suffix = `Path=/; HttpOnly; SameSite=Strict${config.secureCookie ? '; Secure' : ''}`;
    if (!user) return `${cookieName}=; ${suffix}; Max-Age=0`;
    const body = Buffer.from(JSON.stringify({ ...user, expires: Date.now() + sessionSeconds * 1000 })).toString('base64url');
    return `${cookieName}=${body}.${sign(body)}; ${suffix}; Max-Age=${sessionSeconds}`;
  }

  async function login({ workspace, email, password }) {
    if (typeof password !== 'string' || password.length > 512 || !workspacePattern.test(workspace ?? '')) return null;
    if (!config.supabase) {
      return workspace === config.workspace && safeEqual(password, config.ownerPassword)
        ? { workspace, role: 'owner', actor: 'local-owner' } : null;
    }
    if (typeof email !== 'string' || email.length > 254 || !email.includes('@')) return null;
    const { url, publishable } = config.supabase;
    const response = await fetch(`${url}/auth/v1/token?grant_type=password`, {
      method: 'POST', headers: { apikey: publishable, 'content-type': 'application/json' },
      body: JSON.stringify({ email, password }), signal: AbortSignal.timeout(5000),
    });
    if (response.status === 400 || response.status === 401) return null;
    if (!response.ok) throw new Error(`Auth HTTP ${response.status}`);
    const auth = await response.json();
    const membership = await fetch(`${url}/rest/v1/atlas_cc_members?workspace_id=eq.${workspace}&select=role`, {
      headers: { apikey: publishable, authorization: `Bearer ${auth.access_token}` },
      signal: AbortSignal.timeout(5000),
    });
    if (!membership.ok) throw new Error(`Membership HTTP ${membership.status}`);
    const [member] = await membership.json();
    return member ? { workspace, role: member.role, actor: auth.user.id } : null;
  }
  return { session, cookie, login };
}
