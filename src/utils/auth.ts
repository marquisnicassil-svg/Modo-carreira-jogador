const AUTH_API_URL = 'https://hqnlyksuprjdabcgpqdl.supabase.co';
const AUTH_PUBLIC_KEY = 'sb_publishable_VNDxq3Hxp1Ly5tFF7BMBuQ_imQDmVSa';

const SESSION_STORAGE_KEY = 'modo_carreira_auth_session_v1';

export interface AuthSession {
  uid: string;
  email: string;
  name: string;
  accessToken: string;
  refreshToken?: string;
  authenticatedAt: string;
}

interface SupabaseUserResponse {
  id?: string;
  email?: string;
  user_metadata?: {
    full_name?: string;
    name?: string;
    display_name?: string;
  };
}

interface SupabaseAuthResponse {
  access_token?: string;
  refresh_token?: string;
  user?: SupabaseUserResponse;
  error?: string;
  error_code?: string;
  error_description?: string;
  msg?: string;
  message?: string;
}

const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;

export function isValidEmailAddress(email: string): boolean {
  return EMAIL_REGEX.test(email.trim());
}

export function loadAuthSession(): AuthSession | null {
  try {
    const raw = localStorage.getItem(SESSION_STORAGE_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as Partial<AuthSession>;
    if (
      parsed &&
      typeof parsed === 'object' &&
      typeof parsed.accessToken === 'string' &&
      parsed.accessToken.length > 0
    ) {
      const email = typeof parsed.email === 'string' ? parsed.email : '';
      return {
        uid: parsed.uid || '',
        email,
        name: parsed.name || (email ? email.split('@')[0] : 'Treinador'),
        accessToken: parsed.accessToken,
        refreshToken: parsed.refreshToken,
        authenticatedAt: parsed.authenticatedAt || new Date().toISOString(),
      };
    }
  } catch {
    // Ignore invalid storage JSON
  }
  return null;
}

export function saveAuthSession(session: AuthSession | null): void {
  try {
    if (session) {
      localStorage.setItem(SESSION_STORAGE_KEY, JSON.stringify(session));
    } else {
      localStorage.removeItem(SESSION_STORAGE_KEY);
    }
  } catch {
    // Ignore storage quota issues safely
  }
}

function translateAuthError(rawMsg: string | undefined, errorCode?: string): string {
  const msg = `${errorCode || ''} ${rawMsg || ''}`.toLowerCase();
  if (
    msg.includes('invalid login credentials') ||
    msg.includes('invalid_credentials') ||
    msg.includes('invalid grant')
  ) {
    return 'E-mail ou senha incorretos.';
  }
  if (msg.includes('email not confirmed') || msg.includes('email_not_confirmed')) {
    return 'Confirme seu e-mail antes de fazer login.';
  }
  if (
    msg.includes('user already registered') ||
    msg.includes('already been registered') ||
    msg.includes('user_already_exists')
  ) {
    return 'Este e-mail já está cadastrado. Use a aba Entrar.';
  }
  if (msg.includes('password should be at least') || msg.includes('weak_password')) {
    return 'A senha precisa ter pelo menos 6 caracteres.';
  }
  if (
    msg.includes('unable to validate email') ||
    msg.includes('invalid email') ||
    msg.includes('email_address_invalid') ||
    msg.includes('validation_failed')
  ) {
    return 'E-mail inválido. Verifique o endereço informado.';
  }
  if (msg.includes('rate limit') || msg.includes('too many requests')) {
    return 'Muitas tentativas seguidas. Aguarde alguns instantes.';
  }
  return rawMsg || 'Não foi possível concluir a autenticação.';
}

function extractNameFromUser(user: SupabaseUserResponse | undefined, email: string): string {
  const metaName =
    user?.user_metadata?.full_name ||
    user?.user_metadata?.name ||
    user?.user_metadata?.display_name;
  if (metaName && metaName.trim()) return metaName.trim();
  if (email) return email.split('@')[0];
  return 'Treinador';
}

export async function fetchCurrentUser(
  accessToken: string
): Promise<{ uid: string; email: string; name: string } | null> {
  try {
    const res = await fetch(`${AUTH_API_URL}/auth/v1/user`, {
      method: 'GET',
      headers: {
        apikey: AUTH_PUBLIC_KEY,
        Authorization: `Bearer ${accessToken}`,
      },
    });
    if (!res.ok) return null;
    const data = (await res.json()) as SupabaseUserResponse;
    const email = (data.email || '').trim();
    return {
      uid: data.id || '',
      email,
      name: extractNameFromUser(data, email),
    };
  } catch {
    return null;
  }
}

export async function signInWithEmailPassword(
  email: string,
  password: string
): Promise<{ session?: AuthSession; error?: string }> {
  const cleanEmail = email.trim();
  if (!isValidEmailAddress(cleanEmail)) {
    return { error: 'E-mail inválido. Informe um endereço válido (ex: nome@dominio.com).' };
  }
  if (!password) {
    return { error: 'Informe sua senha.' };
  }

  try {
    const res = await fetch(`${AUTH_API_URL}/auth/v1/token?grant_type=password`, {
      method: 'POST',
      headers: {
        apikey: AUTH_PUBLIC_KEY,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({ email: cleanEmail, password }),
    });

    const data = (await res.json()) as SupabaseAuthResponse;
    if (!res.ok || !data.access_token) {
      return {
        error: translateAuthError(
          data.error_description || data.msg || data.message || data.error,
          data.error_code
        ),
      };
    }

    const verifiedEmail = (data.user?.email || cleanEmail).trim();
    return {
      session: {
        uid: data.user?.id || '',
        email: verifiedEmail,
        name: extractNameFromUser(data.user, verifiedEmail),
        accessToken: data.access_token,
        refreshToken: data.refresh_token,
        authenticatedAt: new Date().toISOString(),
      },
    };
  } catch {
    return { error: 'Erro de conexão ao tentar entrar com e-mail.' };
  }
}

export async function signUpWithEmailPassword(
  email: string,
  password: string,
  name?: string
): Promise<{ session?: AuthSession; requiresEmailConfirmation?: boolean; error?: string }> {
  const cleanEmail = email.trim();
  const cleanName = (name || '').trim();
  if (!isValidEmailAddress(cleanEmail)) {
    return { error: 'E-mail inválido. Informe um endereço válido (ex: nome@dominio.com).' };
  }
  if (password.length < 6) {
    return { error: 'A senha precisa ter pelo menos 6 caracteres.' };
  }

  try {
    const bodyPayload: {
      email: string;
      password: string;
      data?: { full_name: string; name: string };
    } = {
      email: cleanEmail,
      password,
    };
    if (cleanName) {
      bodyPayload.data = { full_name: cleanName, name: cleanName };
    }

    const res = await fetch(`${AUTH_API_URL}/auth/v1/signup`, {
      method: 'POST',
      headers: {
        apikey: AUTH_PUBLIC_KEY,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify(bodyPayload),
    });

    const data = (await res.json()) as SupabaseAuthResponse;
    if (!res.ok) {
      return {
        error: translateAuthError(
          data.error_description || data.msg || data.message || data.error,
          data.error_code
        ),
      };
    }

    if (!data.access_token) {
      return { requiresEmailConfirmation: true };
    }

    const verifiedEmail = (data.user?.email || cleanEmail).trim();
    return {
      session: {
        uid: data.user?.id || '',
        email: verifiedEmail,
        name: cleanName || extractNameFromUser(data.user, verifiedEmail),
        accessToken: data.access_token,
        refreshToken: data.refresh_token,
        authenticatedAt: new Date().toISOString(),
      },
    };
  } catch {
    return { error: 'Erro de conexão ao criar conta com e-mail.' };
  }
}

export function getAuthAccountKey(session: AuthSession | null): string | null {
  if (!session) return null;
  const uid = (session.uid || '').trim();
  if (uid) return uid;
  const email = (session.email || '').trim().toLowerCase();
  return email || null;
}
