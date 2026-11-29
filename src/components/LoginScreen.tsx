import { useState } from 'react';
import { motion } from 'motion/react';
import {
  ArrowRight,
  Award,
  BarChart3,
  ExternalLink,
  Eye,
  EyeOff,
  Loader2,
  Lock,
  LogIn,
  Mail,
  ShieldCheck,
  Trophy,
  User,
  UserPlus,
} from 'lucide-react';
import {
  signInWithSynapsePassword,
  signUpWithSynapsePassword,
  SynapseSession,
} from '../utils/synapseAuth';

interface LoginScreenProps {
  ssoWaiting: boolean;
  ssoPopupBlocked: boolean;
  externalError: string | null;
  toastMessage?: string | null;
  onStartSynapseSso: (mode: 'popup' | 'redirect') => void;
  onAuthenticated: (session: SynapseSession) => void;
}

type AuthFormMode = 'login' | 'signup';

const HIGHLIGHTS = [
  {
    icon: BarChart3,
    title: 'Temporadas e Evolução',
    desc: 'Registre gols, assistências, notas médias e avanço de OVR.',
  },
  {
    icon: Award,
    title: 'Ligas, Copas e Prêmios',
    desc: 'Conquistas coletivas por país e troféus individuais.',
  },
  {
    icon: ShieldCheck,
    title: 'Salvo na sua Conta',
    desc: 'Seus jogadores e carreiras organizados no seu perfil Synapse.',
  },
] as const;

export function LoginScreen({
  ssoWaiting,
  ssoPopupBlocked,
  externalError,
  toastMessage,
  onStartSynapseSso,
  onAuthenticated,
}: LoginScreenProps) {
  const [formMode, setFormMode] = useState<AuthFormMode>('login');
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [loading, setLoading] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [infoMsg, setInfoMsg] = useState<string | null>(null);

  const displayedError = errorMsg || externalError;

  const handleSubmitForm = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg(null);
    setInfoMsg(null);
    setLoading(true);

    if (formMode === 'login') {
      const result = await signInWithSynapsePassword(email, password);
      setLoading(false);
      if (result.error) {
        setErrorMsg(result.error);
        return;
      }
      if (result.session) {
        onAuthenticated(result.session);
      }
      return;
    }

    const result = await signUpWithSynapsePassword(email, password, name);
    setLoading(false);
    if (result.error) {
      setErrorMsg(result.error);
      return;
    }
    if (result.requiresEmailConfirmation) {
      setInfoMsg(
        'Conta criada! Verifique seu e-mail para confirmar o cadastro e depois faça login.'
      );
      setFormMode('login');
      return;
    }
    if (result.session) {
      onAuthenticated(result.session);
    }
  };

  return (
    <div className="relative min-h-app bg-[#080D1A] text-slate-100 flex flex-col justify-center overflow-x-hidden">
      {/* Subtle Stadium Pitch Geometry Background */}
      <div
        aria-hidden="true"
        className="pointer-events-none fixed inset-0 overflow-hidden opacity-[0.04]"
      >
        <svg
          className="h-full w-full"
          viewBox="0 0 1200 800"
          preserveAspectRatio="xMidYMid slice"
          fill="none"
        >
          <rect
            x="80"
            y="60"
            width="1040"
            height="680"
            rx="16"
            stroke="currentColor"
            strokeWidth="2"
          />
          <line x1="600" y1="60" x2="600" y2="740" stroke="currentColor" strokeWidth="2" />
          <circle cx="600" cy="400" r="115" stroke="currentColor" strokeWidth="2" />
          <circle cx="600" cy="400" r="6" fill="currentColor" />
          <rect x="80" y="210" width="160" height="380" stroke="currentColor" strokeWidth="2" />
          <rect x="960" y="210" width="160" height="380" stroke="currentColor" strokeWidth="2" />
        </svg>
      </div>

      {/* Main Centered Container (fits comfortably in viewport without scrolling) */}
      <main className="relative z-10 w-full flex flex-col items-center justify-center px-4 py-3 sm:py-6 pt-[calc(0.75rem+env(safe-area-inset-top,0px))] pb-[calc(0.75rem+env(safe-area-inset-bottom,0px))]">
        {toastMessage && (
          <div
            role="status"
            aria-live="polite"
            className="mb-3 w-full max-w-4xl rounded-xl border border-blue-500/35 bg-blue-600/15 px-3.5 py-2 text-xs sm:text-sm font-medium text-blue-100"
          >
            {toastMessage}
          </div>
        )}

        <div className="w-full max-w-4xl grid grid-cols-1 lg:grid-cols-12 gap-3 sm:gap-6 lg:gap-8 items-center">
          {/* Brand & Showcase Column (compact header bar on mobile, editorial showcase on desktop) */}
          <motion.div
            initial={{ opacity: 0, y: 8 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.22, ease: [0.22, 1, 0.36, 1] }}
            className="lg:col-span-5 flex flex-col items-center lg:items-start text-center lg:text-left"
          >
            <div className="flex items-center gap-3">
              <div
                aria-hidden="true"
                className="flex h-10 w-10 sm:h-11 sm:w-11 shrink-0 items-center justify-center rounded-xl border border-blue-500/35 bg-blue-600/20 text-blue-400 shadow-lg"
              >
                <Trophy className="h-5 w-5" />
              </div>
              <div className="text-left">
                <span className="block text-[10px] sm:text-[11px] font-bold uppercase tracking-[0.18em] text-blue-400 leading-none">
                  Rastreador de Jogador
                </span>
                <span className="block font-display text-xl sm:text-2xl font-extrabold tracking-wide text-white uppercase leading-none mt-1">
                  Modo Carreira
                </span>
              </div>
            </div>

            <div className="hidden lg:block space-y-2 max-w-md mt-5">
              <h1
                id="login-screen-title"
                className="font-display text-4xl font-extrabold text-white uppercase tracking-tight leading-[1.04]"
              >
                Cada temporada, cada taça no seu histórico
              </h1>
              <p className="text-sm text-slate-400 leading-relaxed">
                Entre com sua conta Synapse para salvar e gerenciar suas carreiras em um só lugar.
              </p>
            </div>

            {/* Desktop Feature Highlights */}
            <div className="hidden lg:flex flex-col gap-2.5 w-full pt-5">
              {HIGHLIGHTS.map((item) => {
                const Icon = item.icon;
                return (
                  <div
                    key={item.title}
                    className="flex items-start gap-3 rounded-xl border border-white/[0.07] bg-[#11192D]/90 px-3.5 py-2.5"
                  >
                    <div
                      aria-hidden="true"
                      className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg border border-blue-500/25 bg-blue-600/15 text-blue-400"
                    >
                      <Icon className="h-4.5 w-4.5" />
                    </div>
                    <div className="min-w-0">
                      <h2 className="text-xs font-bold uppercase tracking-wide text-white">
                        {item.title}
                      </h2>
                      <p className="mt-0.5 text-xs text-slate-400 leading-snug">
                        {item.desc}
                      </p>
                    </div>
                  </div>
                );
              })}
            </div>
          </motion.div>

          {/* Auth Card Column */}
          <motion.section
            aria-labelledby="login-card-heading"
            initial={{ opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.24, delay: 0.03, ease: [0.22, 1, 0.36, 1] }}
            className="lg:col-span-7 w-full max-w-md mx-auto lg:max-w-none rounded-2xl border border-white/12 bg-[#11192D] shadow-2xl overflow-hidden"
          >
            {/* Accent Header Strip */}
            <div className="h-1 w-full bg-blue-600" aria-hidden="true" />

            <div className="p-4 sm:p-6 space-y-3.5">
              {/* Top Section: Header + Mode Switcher */}
              <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2.5">
                <div>
                  <h2
                    id="login-card-heading"
                    className="font-display text-xl sm:text-2xl font-extrabold text-white uppercase tracking-wide leading-none"
                  >
                    {formMode === 'login' ? 'Acessar Conta' : 'Criar Conta'}
                  </h2>
                  <p className="mt-1 text-xs text-slate-400">
                    Use seu e-mail e senha Synapse
                  </p>
                </div>

                {/* Direct Email / Password Mode Tabs */}
                <div
                  role="tablist"
                  aria-label="Entrar ou criar conta Synapse"
                  className="grid grid-cols-2 gap-1 rounded-xl border border-white/[0.08] bg-[#0B1222] p-1 sm:w-52 shrink-0"
                >
                  <button
                    type="button"
                    role="tab"
                    aria-selected={formMode === 'login'}
                    onClick={() => {
                      setFormMode('login');
                      setErrorMsg(null);
                      setInfoMsg(null);
                    }}
                    className={`min-h-[38px] px-3 rounded-lg text-xs font-semibold whitespace-nowrap transition-colors ${
                      formMode === 'login'
                        ? 'bg-blue-600 text-white'
                        : 'text-slate-400 hover:text-white'
                    }`}
                  >
                    Entrar
                  </button>
                  <button
                    type="button"
                    role="tab"
                    aria-selected={formMode === 'signup'}
                    onClick={() => {
                      setFormMode('signup');
                      setErrorMsg(null);
                      setInfoMsg(null);
                    }}
                    className={`min-h-[38px] px-3 rounded-lg text-xs font-semibold whitespace-nowrap transition-colors ${
                      formMode === 'signup'
                        ? 'bg-blue-600 text-white'
                        : 'text-slate-400 hover:text-white'
                    }`}
                  >
                    Criar conta
                  </button>
                </div>
              </div>

              {displayedError && (
                <div
                  role="alert"
                  className="rounded-xl border border-rose-500/35 bg-rose-500/15 px-3 py-2 text-xs font-medium text-rose-200"
                >
                  {displayedError}
                </div>
              )}

              {infoMsg && (
                <div
                  role="status"
                  className="rounded-xl border border-emerald-500/35 bg-emerald-500/15 px-3 py-2 text-xs font-medium text-emerald-300"
                >
                  {infoMsg}
                </div>
              )}

              {/* Email / Password Form (Top) */}
              <form onSubmit={(e) => void handleSubmitForm(e)} className="space-y-2.5 sm:space-y-3">
                {formMode === 'signup' ? (
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                    <div className="space-y-1">
                      <label
                        htmlFor="login-screen-name"
                        className="block text-[11px] font-semibold text-slate-300"
                      >
                        Nome (opcional)
                      </label>
                      <div className="relative">
                        <User
                          className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-slate-400"
                          aria-hidden="true"
                        />
                        <input
                          id="login-screen-name"
                          type="text"
                          autoComplete="name"
                          value={name}
                          onChange={(e) => setName(e.target.value)}
                          placeholder="Seu nome"
                          className="w-full min-h-[44px] rounded-xl border border-white/10 bg-[#0B1222] pl-9 pr-3 text-sm text-white placeholder:text-slate-500 focus:border-blue-500 focus:outline-none"
                        />
                      </div>
                    </div>

                    <div className="space-y-1">
                      <label
                        htmlFor="login-screen-email"
                        className="block text-[11px] font-semibold text-slate-300"
                      >
                        E-mail Synapse
                      </label>
                      <div className="relative">
                        <Mail
                          className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-slate-400"
                          aria-hidden="true"
                        />
                        <input
                          id="login-screen-email"
                          type="email"
                          required
                          autoComplete="email"
                          value={email}
                          onChange={(e) => setEmail(e.target.value)}
                          placeholder="voce@exemplo.com"
                          className="w-full min-h-[44px] rounded-xl border border-white/10 bg-[#0B1222] pl-9 pr-3 text-sm text-white placeholder:text-slate-500 focus:border-blue-500 focus:outline-none"
                        />
                      </div>
                    </div>
                  </div>
                ) : (
                  <div className="space-y-1">
                    <label
                      htmlFor="login-screen-email"
                      className="block text-xs font-semibold text-slate-300"
                    >
                      E-mail Synapse
                    </label>
                    <div className="relative">
                      <Mail
                        className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 h-4 w-4 text-slate-400"
                        aria-hidden="true"
                      />
                      <input
                        id="login-screen-email"
                        type="email"
                        required
                        autoComplete="email"
                        value={email}
                        onChange={(e) => setEmail(e.target.value)}
                        placeholder="voce@exemplo.com"
                        className="w-full min-h-[44px] rounded-xl border border-white/10 bg-[#0B1222] pl-10 pr-3.5 text-sm text-white placeholder:text-slate-500 focus:border-blue-500 focus:outline-none"
                      />
                    </div>
                  </div>
                )}

                <div className="space-y-1">
                  <label
                    htmlFor="login-screen-password"
                    className="block text-xs font-semibold text-slate-300"
                  >
                    Senha
                  </label>
                  <div className="relative">
                    <Lock
                      className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 h-4 w-4 text-slate-400"
                      aria-hidden="true"
                    />
                    <input
                      id="login-screen-password"
                      type={showPassword ? 'text' : 'password'}
                      required
                      minLength={formMode === 'signup' ? 6 : 1}
                      autoComplete={formMode === 'login' ? 'current-password' : 'new-password'}
                      value={password}
                      onChange={(e) => setPassword(e.target.value)}
                      placeholder={formMode === 'signup' ? 'Mínimo 6 caracteres' : 'Sua senha'}
                      className="w-full min-h-[44px] rounded-xl border border-white/10 bg-[#0B1222] pl-10 pr-11 text-sm text-white placeholder:text-slate-500 focus:border-blue-500 focus:outline-none"
                    />
                    <button
                      type="button"
                      onClick={() => setShowPassword((v) => !v)}
                      aria-label={showPassword ? 'Ocultar senha' : 'Mostrar senha'}
                      className="absolute right-1 top-1/2 -translate-y-1/2 flex h-9 w-9 items-center justify-center rounded-lg text-slate-400 hover:text-white"
                    >
                      {showPassword ? (
                        <EyeOff className="h-4 w-4" aria-hidden="true" />
                      ) : (
                        <Eye className="h-4 w-4" aria-hidden="true" />
                      )}
                    </button>
                  </div>
                </div>

                <motion.button
                  type="submit"
                  whileTap={{ scale: 0.985 }}
                  disabled={loading}
                  className="w-full min-h-[46px] inline-flex items-center justify-center gap-2 rounded-xl bg-blue-600 px-4 text-sm font-bold text-white transition-colors hover:bg-blue-500 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-400 disabled:opacity-50"
                >
                  {loading ? (
                    <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />
                  ) : formMode === 'login' ? (
                    <LogIn className="h-4 w-4" aria-hidden="true" />
                  ) : (
                    <UserPlus className="h-4 w-4" aria-hidden="true" />
                  )}
                  <span>
                    {loading
                      ? 'Conectando...'
                      : formMode === 'login'
                        ? 'Entrar com e-mail'
                        : 'Criar conta Synapse'}
                  </span>
                </motion.button>
              </form>

              {/* Divider */}
              <div className="flex items-center gap-3 pt-0.5">
                <span className="h-px flex-1 bg-white/[0.08]" aria-hidden="true" />
                <span className="text-[11px] font-semibold uppercase tracking-wider text-slate-400 whitespace-nowrap">
                  ou acesso em 1 clique
                </span>
                <span className="h-px flex-1 bg-white/[0.08]" aria-hidden="true" />
              </div>

              {/* Bottom Section: 1-Click Synapse Portal SSO */}
              <div className="space-y-2">
                <motion.button
                  type="button"
                  whileTap={{ scale: 0.985 }}
                  onClick={() => {
                    setErrorMsg(null);
                    setInfoMsg(null);
                    onStartSynapseSso('popup');
                  }}
                  className="w-full min-h-[48px] inline-flex items-center justify-between gap-3 rounded-xl border border-blue-500/40 bg-[#0B1222] px-4 py-2.5 text-sm font-bold text-white transition-colors hover:border-blue-400 hover:bg-blue-600/15 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-400"
                >
                  <span className="inline-flex items-center gap-2.5">
                    <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-lg bg-blue-600/20 text-blue-400">
                      {ssoWaiting ? (
                        <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />
                      ) : (
                        <ShieldCheck className="h-4 w-4" aria-hidden="true" />
                      )}
                    </span>
                    <span>{ssoWaiting ? 'Aguardando Synapse...' : 'Entrar com Synapse'}</span>
                  </span>
                  <ArrowRight className="h-4 w-4 shrink-0 text-blue-400" aria-hidden="true" />
                </motion.button>

                {ssoPopupBlocked && (
                  <button
                    type="button"
                    onClick={() => onStartSynapseSso('redirect')}
                    className="w-full min-h-[44px] inline-flex items-center justify-center gap-2 rounded-xl border border-amber-400/35 bg-amber-500/10 px-4 text-xs font-semibold text-amber-200 transition-colors hover:bg-amber-500/20"
                  >
                    <ExternalLink className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                    <span>Janela bloqueada · Abrir login em outra aba</span>
                  </button>
                )}
              </div>
            </div>
          </motion.section>
        </div>
      </main>
    </div>
  );
}
