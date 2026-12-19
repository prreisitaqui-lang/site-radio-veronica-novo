import { useState, type FormEvent } from 'react';
import { Link } from 'react-router-dom';
import { ArrowLeft, Eye, EyeOff, Loader2, Lock } from 'lucide-react';
import { signIn } from '../lib/session';
import { Orbits } from '../components/Brand';
import { DEFAULT_LOGO } from '../lib/content';

export default function Login({ notice }: { notice?: string }) {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [show, setShow] = useState(false);
  const [busy, setBusy] = useState(false);
  const [errors, setErrors] = useState<{ email?: string; password?: string; form?: string }>({});

  const onSubmit = async (e: FormEvent) => {
    e.preventDefault();
    const next: typeof errors = {};
    if (!/^\S+@\S+\.\S+$/.test(email.trim())) next.email = 'Digite um e-mail válido.';
    if (!password) next.password = 'Digite sua senha.';
    setErrors(next);
    if (next.email || next.password) return;

    setBusy(true);
    try {
      await signIn(email.trim(), password);
    } catch (err) {
      setErrors({ form: err instanceof Error ? err.message : 'Não foi possível entrar agora. Tente novamente em instantes.' });
      setBusy(false);
    }
  };

  const field = 'h-12 w-full rounded-xl border bg-white/[0.06] px-4 text-base text-white placeholder:text-white/30 focus:bg-white/10 focus:outline-none focus:ring-4';
  const ok = 'border-white/15 focus:border-white/60 focus:ring-white/10';
  const bad = 'border-red-400 focus:ring-red-400/20';

  return (
    <div className="rv-dark relative grid min-h-screen place-items-center overflow-hidden bg-deep px-4 py-10 text-white">
      <div aria-hidden="true" className="pointer-events-none absolute inset-0">
        <div className="absolute -top-80 left-1/2 size-[60rem] -translate-x-1/2 rounded-full bg-brand/30 blur-[140px]" />
        <Orbits className="absolute left-1/2 top-1/2 w-[90rem] max-w-none -translate-x-1/2 -translate-y-1/2 opacity-60" />
      </div>

      <div className="rv-rise relative w-full max-w-md">
        <div className="mb-8 text-center">
          <img src={DEFAULT_LOGO} alt="Rádio Verônica" width={1671} height={941} className="mx-auto h-auto w-56" />
          <p className="mt-5 inline-flex items-center gap-2 text-[0.7rem] font-semibold uppercase tracking-[0.28em] text-white/60">
            <Lock className="size-3.5" aria-hidden="true" />
            Painel administrativo
          </p>
        </div>

        <form onSubmit={onSubmit} noValidate className="rounded-[1.75rem] border border-white/12 bg-white/[0.06] p-6 backdrop-blur-xl sm:p-8">
          <h1 className="font-display text-3xl font-medium italic">Entrar</h1>
          <p className="mt-1.5 text-sm text-white/60">Acesso restrito à equipe da rádio.</p>

          {(errors.form || notice) && (
            <p role="alert" className="mt-5 rounded-xl border border-red-400/40 bg-red-500/15 px-4 py-3 text-sm text-red-100">
              {errors.form || notice}
            </p>
          )}

          <div className="mt-6">
            <label htmlFor="login-email" className="mb-1.5 block text-sm font-medium text-white/80">E-mail</label>
            <input
              id="login-email"
              type="email"
              inputMode="email"
              autoComplete="username"
              autoCapitalize="none"
              spellCheck={false}
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              aria-invalid={!!errors.email || undefined}
              aria-describedby={errors.email ? 'login-email-error' : undefined}
              className={`${field} ${errors.email ? bad : ok}`}
              placeholder="voce@radioveronica.com.br"
            />
            {errors.email && <p id="login-email-error" className="mt-1.5 text-sm text-red-300">{errors.email}</p>}
          </div>

          <div className="mt-4">
            <label htmlFor="login-password" className="mb-1.5 block text-sm font-medium text-white/80">Senha</label>
            <div className="relative">
              <input
                id="login-password"
                type={show ? 'text' : 'password'}
                autoComplete="current-password"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                aria-invalid={!!errors.password || undefined}
                aria-describedby={errors.password ? 'login-password-error' : undefined}
                className={`${field} pr-12 ${errors.password ? bad : ok}`}
              />
              <button
                type="button"
                onClick={() => setShow((s) => !s)}
                aria-label={show ? 'Ocultar senha' : 'Mostrar senha'}
                className="absolute right-1 top-1 grid size-10 place-items-center rounded-lg text-white/60 hover:text-white"
              >
                {show ? <EyeOff className="size-5" aria-hidden="true" /> : <Eye className="size-5" aria-hidden="true" />}
              </button>
            </div>
            {errors.password && <p id="login-password-error" className="mt-1.5 text-sm text-red-300">{errors.password}</p>}
          </div>

          <button
            type="submit"
            disabled={busy}
            className="mt-7 inline-flex h-12 w-full items-center justify-center gap-2 rounded-xl bg-white text-base font-semibold text-deep transition-transform hover:scale-[1.01] active:scale-[0.99] disabled:opacity-60"
          >
            {busy && <Loader2 className="size-4 animate-spin" aria-hidden="true" />}
            {busy ? 'Entrando…' : 'Entrar no painel'}
          </button>
        </form>

        <Link to="/" className="mt-6 flex items-center justify-center gap-2 text-sm text-white/60 transition-colors hover:text-white">
          <ArrowLeft className="size-4" aria-hidden="true" />
          Voltar para a rádio
        </Link>
      </div>
    </div>
  );
}
