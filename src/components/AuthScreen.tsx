import { useState, type FormEvent } from 'react';
import { ArrowRight, Eye, EyeOff, LockKeyhole, Mail, Monitor, UserRound } from 'lucide-react';
import { Brand, ErrorNotice, Spinner } from './UI';
import { configError, supabase } from '../lib/backend';
import { errorMessage } from '../lib/types';

export function AuthScreen({
  onAuthenticate,
  onDemo,
  initialError,
}: {
  onAuthenticate: (email: string, password: string, name?: string) => Promise<string>;
  onDemo: () => void;
  initialError: string;
}) {
  const [register, setRegister] = useState(false);
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [visible, setVisible] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState(initialError);
  const [message, setMessage] = useState('');
  async function submit(e: FormEvent) {
    e.preventDefault();
    setError('');
    setMessage('');
    if (register && name.trim().length < 2) {
      setError('Informe seu nome com pelo menos duas letras.');
      return;
    }
    setBusy(true);
    try {
      const result = await onAuthenticate(email, password, register ? name : undefined);
      if (result) {
        setMessage(result);
        setRegister(false);
        setPassword('');
      }
    } catch (e) {
      setError(errorMessage(e));
    } finally {
      setBusy(false);
    }
  }
  return (
    <main className="auth-page">
      <div className="auth-visual">
        <Brand />
        <div className="auth-intro">
          <p className="hero-eyebrow">
            <span />
            CIDADANIA CONECTADA
          </p>
          <h1>
            Sua cidade,
            <br />
            seu olhar.
          </h1>
          <p>
            Pequenos registros fazem a diferença
            <br />
            na cidade que a gente compartilha.
          </p>
        </div>
        <img src="/images/urban-city.jpg" alt="Ilustração tridimensional de uma cidade" />
      </div>
      <div className="auth-form-wrap">
        <div className="auth-mobile-brand">
          <Brand />
        </div>
        <form onSubmit={submit} className="auth-form">
          <p className="eyebrow purple">SEU ESPAÇO NO URBANCHECK</p>
          <h2>{register ? 'Crie sua conta' : 'Boas-vindas de volta'}</h2>
          <p className="form-intro">
            {register
              ? 'Comece a registrar e acompanhar sua cidade.'
              : 'Entre para acessar seu painel de ocorrências.'}
          </p>
          {!supabase && !configError && (
            <div className="local-hint">
              <Monitor size={17} />
              <span>Modo local: sua conta e seus registros ficam neste dispositivo.</span>
            </div>
          )}
          <ErrorNotice text={error} />
          {message && (
            <p className="success-notice" role="status">
              {message}
            </p>
          )}
          {register && (
            <label className="field-label">
              Nome completo
              <div className="input-icon">
                <UserRound size={17} />
                <input
                  required
                  minLength={2}
                  maxLength={60}
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  autoComplete="name"
                  placeholder="Como podemos chamar você?"
                />
              </div>
            </label>
          )}
          <label className="field-label">
            E-mail
            <div className="input-icon">
              <Mail size={17} />
              <input
                type="email"
                required
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                autoComplete="email"
                placeholder="voce@exemplo.com"
              />
            </div>
          </label>
          <label className="field-label">
            Senha
            <div className="input-icon">
              <LockKeyhole size={17} />
              <input
                aria-label="Senha"
                type={visible ? 'text' : 'password'}
                minLength={register ? 8 : 1}
                required
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                autoComplete={register ? 'new-password' : 'current-password'}
                placeholder={register ? 'Pelo menos 8 caracteres' : 'Sua senha'}
              />
              <button
                className="input-end"
                type="button"
                aria-label={visible ? 'Ocultar senha' : 'Mostrar senha'}
                onClick={() => setVisible(!visible)}
              >
                {visible ? <EyeOff size={16} /> : <Eye size={16} />}
              </button>
            </div>
          </label>
          <button className="primary-button auth-submit" disabled={busy} type="submit">
            {busy ? (
              <Spinner />
            ) : (
              <>
                {register ? 'Criar conta' : 'Entrar na minha conta'}
                <ArrowRight size={17} />
              </>
            )}
          </button>
          <p className="auth-switch">
            {register ? 'Já tem uma conta?' : 'Ainda não tem uma conta?'}{' '}
            <button
              type="button"
              onClick={() => {
                setRegister(!register);
                setError('');
                setMessage('');
                setPassword('');
              }}
            >
              {register ? 'Entrar' : 'Cadastre-se'}
            </button>
          </p>
          {!supabase && !configError && (
            <button type="button" className="demo-entry" onClick={onDemo}>
              Explorar demonstração
              <ArrowRight size={15} />
            </button>
          )}
        </form>
      </div>
    </main>
  );
}
