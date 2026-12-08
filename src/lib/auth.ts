import { useEffect, useState } from 'react';
import type { User } from '@supabase/supabase-js';
import { get, set } from 'idb-keyval';
import { configError, supabase } from './backend';
import { demoCitizen } from './seed';
import { errorMessage, type Citizen } from './types';

interface LocalAccount {
  citizen: Citizen;
  salt: string;
  hash: string;
}
const sessionKey = 'urbancheck:session';
const toCitizen = (u: User): Citizen => ({
  id: u.id,
  name: u.user_metadata.full_name || u.email?.split('@')[0] || 'Cidadão',
  email: u.email || '',
  mode: 'cloud',
});
const accountKey = (email: string) => `urbancheck:account:${email.trim().toLowerCase()}`;

function readLocalSession(): Citizen | null {
  if (supabase || configError) return null;
  try {
    const raw = localStorage.getItem(sessionKey);
    if (raw === null) return demoCitizen;
    const value = JSON.parse(raw);
    return value?.id && (value.mode === 'local' || value.mode === 'demo') ? value : null;
  } catch {
    return null;
  }
}

async function passwordHash(password: string, salt: string): Promise<string> {
  if (!crypto.subtle)
    throw new Error('Para criar uma conta local, abra o aplicativo em localhost ou HTTPS.');
  const base = await crypto.subtle.importKey(
    'raw',
    new TextEncoder().encode(password),
    'PBKDF2',
    false,
    ['deriveBits'],
  );
  const bits = await crypto.subtle.deriveBits(
    { name: 'PBKDF2', salt: new TextEncoder().encode(salt), iterations: 210000, hash: 'SHA-256' },
    base,
    256,
  );
  return Array.from(new Uint8Array(bits), (b) => b.toString(16).padStart(2, '0')).join('');
}

export function useSession() {
  const [user, setUser] = useState<Citizen | null>(readLocalSession);
  const [loading, setLoading] = useState(!!supabase);
  const [sessionError, setSessionError] = useState(configError);
  useEffect(() => {
    if (!supabase) return;
    let active = true;
    supabase.auth
      .getSession()
      .then(({ data, error }) => {
        if (!active) return;
        if (error) setSessionError(errorMessage(error));
        setUser(data.session ? toCitizen(data.session.user) : null);
        setLoading(false);
      })
      .catch((e) => {
        if (active) {
          setSessionError(errorMessage(e));
          setLoading(false);
        }
      });
    const { data } = supabase.auth.onAuthStateChange((_event, session) => {
      if (active) {
        setUser(session ? toCitizen(session.user) : null);
        setLoading(false);
      }
    });
    return () => {
      active = false;
      data.subscription.unsubscribe();
    };
  }, []);

  function localSession(value: Citizen | null) {
    localStorage.setItem(sessionKey, JSON.stringify(value));
    setUser(value);
  }
  async function authenticate(email: string, password: string, name?: string): Promise<string> {
    if (configError) throw new Error(configError);
    email = email.trim().toLowerCase();
    if (supabase) {
      const result = name
        ? await supabase.auth.signUp({
            email,
            password,
            options: { data: { full_name: name.trim() } },
          })
        : await supabase.auth.signInWithPassword({ email, password });
      if (result.error) throw result.error;
      if (name && !result.data.session)
        return 'Confira sua caixa de entrada. Confirme o e-mail de cadastro e entre com sua senha.';
      if (result.data.user) setUser(toCitizen(result.data.user));
      return '';
    }
    const account = await get<LocalAccount>(accountKey(email));
    if (name) {
      if (account) throw new Error('Este e-mail já tem uma conta neste dispositivo.');
      const salt = crypto.randomUUID();
      const citizen: Citizen = { id: crypto.randomUUID(), name: name.trim(), email, mode: 'local' };
      await set(accountKey(email), {
        citizen,
        salt,
        hash: await passwordHash(password, salt),
      } satisfies LocalAccount);
      localSession(citizen);
    } else {
      if (!account || (await passwordHash(password, account.salt)) !== account.hash)
        throw new Error('E-mail ou senha incorretos.');
      localSession(account.citizen);
    }
    return '';
  }
  async function signOut() {
    if (supabase) {
      const { error } = await supabase.auth.signOut();
      if (error) throw error;
      setUser(null);
    } else localSession(null);
  }
  async function updateName(name: string) {
    if (!user) return;
    if (user.mode === 'cloud' && supabase) {
      const { error } = await supabase.auth.updateUser({ data: { full_name: name.trim() } });
      if (error) throw error;
      setUser({ ...user, name: name.trim() });
    } else {
      const citizen = { ...user, name: name.trim() };
      if (citizen.mode === 'local') {
        const account = await get<LocalAccount>(accountKey(citizen.email));
        if (account) await set(accountKey(citizen.email), { ...account, citizen });
      }
      localSession(citizen);
    }
  }
  return {
    user,
    loading,
    sessionError,
    authenticate,
    signOut,
    updateName,
    enterDemo: () => {
      if (!supabase && !configError) localSession(demoCitizen);
    },
  };
}
