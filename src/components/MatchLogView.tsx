import { useMemo, useState } from 'react';
import { AnimatePresence, motion } from 'motion/react';
import {
  ArrowLeft,
  Calendar,
  Check,
  Edit3,
  Flame,
  Pencil,
  Plus,
  Search,
  Sparkles,
  Trash2,
  TrendingDown,
  TrendingUp,
  Trophy,
  X,
} from 'lucide-react';
import { MatchLogEntry } from '../types/career';
import { createId, formatRating } from '../utils/careerEngine';
import {
  ClubLogoEntry,
  OPPONENT_COUNTRY_FILTERS,
  resolveClubLogo,
  searchClubLogos,
} from '../utils/clubLogos';
import {
  classifyMatchPerformance,
  computeMatchLogAnalytics,
  MatchPerformanceTier,
  sortMatchesNewestFirst,
} from '../utils/matchLogEngine';
import { ClubCrest } from './ClubCrest';

interface MatchLogViewProps {
  matches: MatchLogEntry[];
  onAddMatch: (entry: MatchLogEntry) => void;
  onUpdateMatch: (entry: MatchLogEntry) => void;
  onDeleteMatch: (id: string) => void;
  onBackHome: () => void;
  onAnnounce?: (msg: string) => void;
}

type HistoryFilter = 'todos' | 'boa' | 'ruim';

function getTodayIso(): string {
  const now = new Date();
  const y = now.getFullYear();
  const m = String(now.getMonth() + 1).padStart(2, '0');
  const d = String(now.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

function formatDateBr(iso: string): string {
  if (!iso) return 'Sem data';
  const parts = iso.split('-');
  if (parts.length !== 3) return iso;
  return `${parts[2]}/${parts[1]}/${parts[0]}`;
}

function getTierStyles(tier: MatchPerformanceTier): {
  badge: string;
  ratingText: string;
  stripBox: string;
  shortLabel: string;
} {
  if (tier === 'boa') {
    return {
      badge: 'border-emerald-500/35 bg-emerald-500/15 text-emerald-300',
      ratingText: 'text-emerald-400',
      stripBox: 'border-emerald-500/40 bg-emerald-500/15 text-emerald-300',
      shortLabel: 'Boa',
    };
  }
  if (tier === 'ruim') {
    return {
      badge: 'border-rose-500/35 bg-rose-500/15 text-rose-300',
      ratingText: 'text-rose-400',
      stripBox: 'border-rose-500/40 bg-rose-500/15 text-rose-300',
      shortLabel: 'Ruim',
    };
  }
  return {
    badge: 'border-white/15 bg-white/[0.06] text-slate-300',
    ratingText: 'text-blue-300',
    stripBox: 'border-white/15 bg-white/[0.05] text-slate-300',
    shortLabel: 'Reg.',
  };
}

interface MatchFormModalProps {
  initialMatch: MatchLogEntry | null;
  onClose: () => void;
  onSave: (entry: MatchLogEntry) => void;
}

function MatchFormModal({ initialMatch, onClose, onSave }: MatchFormModalProps) {
  const [opponentName, setOpponentName] = useState(
    initialMatch?.opponentName || ''
  );
  const [opponentLogoUrl, setOpponentLogoUrl] = useState<string | undefined>(
    initialMatch?.opponentLogoUrl
  );
  const [opponentCountry, setOpponentCountry] = useState<string | undefined>(
    initialMatch?.opponentCountry
  );
  const [goalsInput, setGoalsInput] = useState(
    String(initialMatch ? initialMatch.goals : 0)
  );
  const [assistsInput, setAssistsInput] = useState(
    String(initialMatch ? initialMatch.assists : 0)
  );
  const [ratingInput, setRatingInput] = useState(
    initialMatch ? initialMatch.rating.toFixed(1) : '7.5'
  );
  const [matchDate, setMatchDate] = useState(
    initialMatch?.matchDate || getTodayIso()
  );
  const [notes, setNotes] = useState(initialMatch?.notes || '');
  const [showPicker, setShowPicker] = useState(!initialMatch);
  const [clubQuery, setClubQuery] = useState('');
  const [countryFilter, setCountryFilter] = useState('Todos');
  const [formError, setFormError] = useState<string | null>(null);

  const searchResults = useMemo(
    () => searchClubLogos(clubQuery, countryFilter, 42),
    [clubQuery, countryFilter]
  );

  const parsedGoals = Math.max(0, Math.min(30, parseInt(goalsInput, 10) || 0));
  const parsedAssists = Math.max(
    0,
    Math.min(30, parseInt(assistsInput, 10) || 0)
  );
  const normalizedRatingRaw = parseFloat(ratingInput.replace(',', '.'));
  const parsedRating = Number.isFinite(normalizedRatingRaw)
    ? Math.max(1, Math.min(10, Math.round(normalizedRatingRaw * 10) / 10))
    : 7.0;

  const previewTier = classifyMatchPerformance({
    id: 'preview',
    opponentName: opponentName || 'Adversário',
    goals: parsedGoals,
    assists: parsedAssists,
    rating: parsedRating,
    matchDate,
    createdAt: '',
    updatedAt: '',
  });
  const previewStyles = getTierStyles(previewTier.tier);

  const handleSelectClub = (club: ClubLogoEntry) => {
    setOpponentName(club.name);
    setOpponentLogoUrl(club.logoUrl);
    setOpponentCountry(club.country);
    setShowPicker(false);
    setFormError(null);
  };

  const handleUseCustomOpponent = () => {
    const clean = clubQuery.trim();
    if (!clean) return;
    const resolved = resolveClubLogo(clean);
    setOpponentName(resolved.name);
    setOpponentLogoUrl(resolved.logoUrl);
    setOpponentCountry(resolved.country);
    setShowPicker(false);
    setFormError(null);
  };

  const adjustRating = (delta: number) => {
    const next = Math.max(
      1,
      Math.min(10, Math.round((parsedRating + delta) * 10) / 10)
    );
    setRatingInput(next.toFixed(1));
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const cleanOpponent = opponentName.trim();
    if (!cleanOpponent) {
      setFormError('Escolha um time adversário antes de salvar a partida.');
      setShowPicker(true);
      return;
    }

    const resolved = resolveClubLogo(cleanOpponent, opponentLogoUrl);
    const now = new Date().toISOString();

    onSave({
      id: initialMatch?.id || createId(),
      opponentName: cleanOpponent,
      opponentLogoUrl: resolved.logoUrl,
      opponentCountry: opponentCountry || resolved.country,
      goals: parsedGoals,
      assists: parsedAssists,
      rating: parsedRating,
      matchDate: matchDate || getTodayIso(),
      notes: notes.trim() || undefined,
      createdAt: initialMatch?.createdAt || now,
      updatedAt: now,
    });
  };

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="match-modal-title"
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/80 p-3 sm:p-4"
    >
      <motion.div
        initial={{ opacity: 0, y: 12, scale: 0.98 }}
        animate={{ opacity: 1, y: 0, scale: 1 }}
        exit={{ opacity: 0, y: 8, scale: 0.98 }}
        transition={{ duration: 0.16, ease: [0.22, 1, 0.36, 1] }}
        className="w-full max-w-xl max-h-[92dvh] flex flex-col rounded-2xl border border-white/15 bg-[#11192D] overflow-hidden"
      >
        <div className="flex items-center justify-between border-b border-white/[0.08] px-4 py-3.5 sm:px-6">
          <div>
            <h2
              id="match-modal-title"
              className="font-display text-xl font-extrabold uppercase text-white"
            >
              {initialMatch ? 'Editar Partida' : 'Lançar Novo Jogo'}
            </h2>
            <p className="text-xs text-slate-400">
              Registre adversário, gols, assistências e nota da atuação
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Fechar janela de partida"
            className="flex h-10 w-10 items-center justify-center rounded-xl border border-white/10 bg-white/[0.04] text-slate-300 hover:bg-white/[0.1]"
          >
            <X className="h-4 w-4" aria-hidden="true" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="flex-1 overflow-y-auto p-4 sm:p-6 space-y-4">
          {formError && (
            <div
              role="alert"
              className="rounded-xl border border-rose-500/40 bg-rose-500/15 px-3.5 py-2.5 text-xs font-medium text-rose-200"
            >
              {formError}
            </div>
          )}

          {/* Opponent Selection */}
          <div className="space-y-2">
            <div className="flex items-center justify-between">
              <label className="text-xs font-bold uppercase tracking-wider text-slate-300">
                Adversário (Escudo Real)
              </label>
              {opponentName && (
                <button
                  type="button"
                  onClick={() => setShowPicker((v) => !v)}
                  className="inline-flex items-center gap-1 text-xs font-semibold text-blue-400 hover:text-blue-300"
                >
                  <Pencil className="h-3.5 w-3.5" aria-hidden="true" />
                  {showPicker ? 'Fechar lista' : 'Trocar time'}
                </button>
              )}
            </div>

            {opponentName && (
              <div className="flex items-center justify-between gap-3 rounded-xl border border-white/10 bg-[#0B1222] px-3.5 py-2.5">
                <div className="flex items-center gap-3 min-w-0">
                  <ClubCrest
                    name={opponentName}
                    logoUrl={opponentLogoUrl}
                    size="md"
                  />
                  <div className="min-w-0">
                    <p className="font-display text-lg font-bold uppercase text-white truncate">
                      {opponentName}
                    </p>
                    <p className="text-[11px] text-slate-400">
                      {opponentCountry || 'Time personalizado'}
                    </p>
                  </div>
                </div>
                {!showPicker && (
                  <button
                    type="button"
                    onClick={() => setShowPicker(true)}
                    className="min-h-[38px] rounded-xl border border-white/10 bg-white/[0.05] px-3 text-xs font-semibold text-slate-200 hover:bg-white/[0.1]"
                  >
                    Alterar
                  </button>
                )}
              </div>
            )}

            {showPicker && (
              <div className="rounded-xl border border-white/10 bg-[#0B1222] p-3 space-y-3">
                <div className="relative">
                  <Search
                    className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400"
                    aria-hidden="true"
                  />
                  <input
                    type="text"
                    value={clubQuery}
                    onChange={(e) => setClubQuery(e.target.value)}
                    placeholder="Buscar time ou seleção (ex: Flamengo, Real Madrid, Bayern)..."
                    aria-label="Buscar time adversário"
                    className="w-full min-h-[44px] rounded-xl border border-white/10 bg-[#11192D] pl-9 pr-3 text-sm text-white placeholder:text-slate-500 focus:border-blue-500 focus:outline-none"
                  />
                </div>

                <div
                  className="flex items-center gap-1.5 overflow-x-auto no-scrollbar pb-0.5"
                  role="group"
                  aria-label="Filtrar clubes por país"
                >
                  {OPPONENT_COUNTRY_FILTERS.map((country) => {
                    const active = countryFilter === country;
                    return (
                      <button
                        key={country}
                        type="button"
                        onClick={() => setCountryFilter(country)}
                        className={`shrink-0 rounded-lg px-2.5 py-1.5 text-xs font-semibold transition-colors ${
                          active
                            ? 'bg-blue-600 text-white'
                            : 'border border-white/10 bg-white/[0.04] text-slate-300 hover:bg-white/[0.09]'
                        }`}
                      >
                        {country}
                      </button>
                    );
                  })}
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 max-h-52 overflow-y-auto pr-0.5">
                  {searchResults.map((club) => {
                    const isSelected =
                      opponentLogoUrl === club.logoUrl &&
                      opponentName.toLowerCase() === club.name.toLowerCase();
                    return (
                      <button
                        key={club.id}
                        type="button"
                        onClick={() => handleSelectClub(club)}
                        className={`flex items-center justify-between gap-2.5 rounded-xl border px-3 py-2 text-left transition-colors min-h-[48px] ${
                          isSelected
                            ? 'border-blue-500 bg-blue-600/20 text-white'
                            : 'border-white/[0.08] bg-[#11192D] text-slate-200 hover:border-blue-500/40 hover:bg-[#141F38]'
                        }`}
                      >
                        <div className="flex items-center gap-2.5 min-w-0">
                          <ClubCrest
                            name={club.name}
                            logoUrl={club.logoUrl}
                            size="sm"
                          />
                          <div className="min-w-0">
                            <span className="block text-xs font-bold text-white truncate">
                              {club.name}
                            </span>
                            <span className="block text-[11px] text-slate-400 truncate">
                              {club.country}
                            </span>
                          </div>
                        </div>
                        {isSelected && (
                          <Check className="h-4 w-4 text-blue-400 shrink-0" aria-hidden="true" />
                        )}
                      </button>
                    );
                  })}
                </div>

                {clubQuery.trim().length > 0 && (
                  <button
                    type="button"
                    onClick={handleUseCustomOpponent}
                    className="w-full min-h-[42px] rounded-xl border border-white/15 bg-white/[0.05] px-3 text-xs font-semibold text-slate-200 hover:bg-white/[0.1]"
                  >
                    Usar &ldquo;{clubQuery.trim()}&rdquo; mesmo se não estiver na lista
                  </button>
                )}

                <p className="text-[11px] text-slate-500 text-right">
                  Escudos reais fornecidos por football-logos.cc
                </p>
              </div>
            )}
          </div>

          {/* Gols, Assistências, Nota */}
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
            <div className="rounded-xl border border-white/10 bg-[#0B1222] p-3">
              <label
                htmlFor="match-goals-input"
                className="block text-[11px] font-bold uppercase tracking-wider text-slate-400"
              >
                Gols
              </label>
              <div className="mt-2 flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => setGoalsInput(String(Math.max(0, parsedGoals - 1)))}
                  aria-label="Diminuir gols"
                  className="flex h-10 w-10 shrink-0 items-center justify-center rounded-lg border border-white/10 bg-white/[0.05] text-base font-bold text-white hover:bg-white/[0.1]"
                >
                  -
                </button>
                <input
                  id="match-goals-input"
                  type="number"
                  min={0}
                  max={30}
                  inputMode="numeric"
                  value={goalsInput}
                  onChange={(e) => setGoalsInput(e.target.value)}
                  className="w-full min-h-[40px] rounded-lg border border-white/10 bg-[#11192D] text-center font-mono-num text-lg font-bold text-white focus:border-blue-500 focus:outline-none"
                />
                <button
                  type="button"
                  onClick={() => setGoalsInput(String(Math.min(30, parsedGoals + 1)))}
                  aria-label="Aumentar gols"
                  className="flex h-10 w-10 shrink-0 items-center justify-center rounded-lg border border-white/10 bg-white/[0.05] text-base font-bold text-white hover:bg-white/[0.1]"
                >
                  +
                </button>
              </div>
            </div>

            <div className="rounded-xl border border-white/10 bg-[#0B1222] p-3">
              <label
                htmlFor="match-assists-input"
                className="block text-[11px] font-bold uppercase tracking-wider text-slate-400"
              >
                Assistências
              </label>
              <div className="mt-2 flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => setAssistsInput(String(Math.max(0, parsedAssists - 1)))}
                  aria-label="Diminuir assistências"
                  className="flex h-10 w-10 shrink-0 items-center justify-center rounded-lg border border-white/10 bg-white/[0.05] text-base font-bold text-white hover:bg-white/[0.1]"
                >
                  -
                </button>
                <input
                  id="match-assists-input"
                  type="number"
                  min={0}
                  max={30}
                  inputMode="numeric"
                  value={assistsInput}
                  onChange={(e) => setAssistsInput(e.target.value)}
                  className="w-full min-h-[40px] rounded-lg border border-white/10 bg-[#11192D] text-center font-mono-num text-lg font-bold text-white focus:border-blue-500 focus:outline-none"
                />
                <button
                  type="button"
                  onClick={() => setAssistsInput(String(Math.min(30, parsedAssists + 1)))}
                  aria-label="Aumentar assistências"
                  className="flex h-10 w-10 shrink-0 items-center justify-center rounded-lg border border-white/10 bg-white/[0.05] text-base font-bold text-white hover:bg-white/[0.1]"
                >
                  +
                </button>
              </div>
            </div>

            <div className="rounded-xl border border-white/10 bg-[#0B1222] p-3">
              <label
                htmlFor="match-rating-input"
                className="block text-[11px] font-bold uppercase tracking-wider text-slate-400"
              >
                Nota (1,0 - 10)
              </label>
              <div className="mt-2 flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => adjustRating(-0.1)}
                  aria-label="Diminuir nota"
                  className="flex h-10 w-10 shrink-0 items-center justify-center rounded-lg border border-white/10 bg-white/[0.05] text-base font-bold text-white hover:bg-white/[0.1]"
                >
                  -
                </button>
                <input
                  id="match-rating-input"
                  type="number"
                  min={1}
                  max={10}
                  step={0.1}
                  inputMode="decimal"
                  value={ratingInput}
                  onChange={(e) => setRatingInput(e.target.value)}
                  className="w-full min-h-[40px] rounded-lg border border-white/10 bg-[#11192D] text-center font-mono-num text-lg font-bold text-white focus:border-blue-500 focus:outline-none"
                />
                <button
                  type="button"
                  onClick={() => adjustRating(0.1)}
                  aria-label="Aumentar nota"
                  className="flex h-10 w-10 shrink-0 items-center justify-center rounded-lg border border-white/10 bg-white/[0.05] text-base font-bold text-white hover:bg-white/[0.1]"
                >
                  +
                </button>
              </div>
            </div>
          </div>

          {/* Preview badge for classification */}
          <div className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-white/[0.08] bg-[#0B1222] px-3.5 py-2.5 text-xs">
            <span className="text-slate-400">Classificação na sequência:</span>
            <span
              className={`inline-flex items-center gap-1.5 rounded-lg border px-2.5 py-1 font-bold ${previewStyles.badge}`}
            >
              {previewTier.tierLabel} · Nota {formatRating(parsedRating)}
            </span>
          </div>

          {/* Date & Notes */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label
                htmlFor="match-date-input"
                className="block text-xs font-bold uppercase tracking-wider text-slate-300 mb-1.5"
              >
                Data do jogo
              </label>
              <input
                id="match-date-input"
                type="date"
                value={matchDate}
                onChange={(e) => setMatchDate(e.target.value)}
                className="w-full min-h-[44px] rounded-xl border border-white/10 bg-[#0B1222] px-3 text-sm text-white focus:border-blue-500 focus:outline-none"
              />
            </div>

            <div>
              <label
                htmlFor="match-notes-input"
                className="block text-xs font-bold uppercase tracking-wider text-slate-300 mb-1.5"
              >
                Observação (opcional)
              </label>
              <input
                id="match-notes-input"
                type="text"
                maxLength={80}
                value={notes}
                onChange={(e) => setNotes(e.target.value)}
                placeholder="Ex: Final da copa, gol de falta..."
                className="w-full min-h-[44px] rounded-xl border border-white/10 bg-[#0B1222] px-3 text-sm text-white placeholder:text-slate-500 focus:border-blue-500 focus:outline-none"
              />
            </div>
          </div>

          <div className="flex flex-col-reverse sm:flex-row gap-2.5 pt-2">
            <button
              type="button"
              onClick={onClose}
              className="flex-1 min-h-[46px] rounded-xl border border-white/10 bg-white/[0.05] px-4 text-sm font-semibold text-slate-200 hover:bg-white/[0.1]"
            >
              Cancelar
            </button>
            <button
              type="submit"
              className="flex-1 min-h-[46px] rounded-xl bg-blue-600 px-5 text-sm font-bold text-white hover:bg-blue-500"
            >
              {initialMatch ? 'Salvar Alterações' : 'Salvar Partida'}
            </button>
          </div>
        </form>
      </motion.div>
    </div>
  );
}

export function MatchLogView({
  matches,
  onAddMatch,
  onUpdateMatch,
  onDeleteMatch,
  onBackHome,
  onAnnounce,
}: MatchLogViewProps) {
  const [editingMatch, setEditingMatch] = useState<MatchLogEntry | null>(null);
  const [isFormOpen, setIsFormOpen] = useState(false);
  const [confirmDeleteMatch, setConfirmDeleteMatch] =
    useState<MatchLogEntry | null>(null);
  const [historyFilter, setHistoryFilter] = useState<HistoryFilter>('todos');
  const [searchQuery, setSearchQuery] = useState('');

  const analytics = useMemo(() => computeMatchLogAnalytics(matches), [matches]);
  const newestFirst = useMemo(() => sortMatchesNewestFirst(matches), [matches]);

  const filteredMatches = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return newestFirst.filter((m) => {
      if (q && !m.opponentName.toLowerCase().includes(q)) return false;
      if (historyFilter === 'todos') return true;
      const classified = classifyMatchPerformance(m);
      return classified.tier === historyFilter;
    });
  }, [newestFirst, searchQuery, historyFilter]);

  const recentStrip = useMemo(
    () => analytics.chronologicalForm.slice(-10),
    [analytics.chronologicalForm]
  );

  const openCreateModal = () => {
    setEditingMatch(null);
    setIsFormOpen(true);
  };

  const openEditModal = (entry: MatchLogEntry) => {
    setEditingMatch(entry);
    setIsFormOpen(true);
  };

  const handleSaveForm = (entry: MatchLogEntry) => {
    if (editingMatch) {
      onUpdateMatch(entry);
      onAnnounce?.(`Partida contra ${entry.opponentName} atualizada`);
    } else {
      onAddMatch(entry);
      onAnnounce?.(`Partida contra ${entry.opponentName} registrada`);
    }
    setIsFormOpen(false);
    setEditingMatch(null);
  };

  const handleConfirmDelete = () => {
    if (!confirmDeleteMatch) return;
    const targetName = confirmDeleteMatch.opponentName;
    onDeleteMatch(confirmDeleteMatch.id);
    setConfirmDeleteMatch(null);
    onAnnounce?.(`Partida contra ${targetName} excluída`);
  };

  const currentStreak = analytics.currentStreak;
  const streakColors =
    currentStreak?.type === 'boa'
      ? {
          card: 'border-emerald-500/30 bg-emerald-500/10',
          badge: 'border-emerald-500/40 bg-emerald-500/20 text-emerald-300',
          title: 'text-emerald-300',
        }
      : currentStreak?.type === 'ruim'
        ? {
            card: 'border-rose-500/30 bg-rose-500/10',
            badge: 'border-rose-500/40 bg-rose-500/20 text-rose-300',
            title: 'text-rose-300',
          }
        : {
            card: 'border-white/10 bg-white/[0.04]',
            badge: 'border-white/15 bg-white/[0.08] text-slate-200',
            title: 'text-slate-200',
          };

  return (
    <div className="space-y-5">
      {/* Top Bar */}
      <section className="rounded-2xl border border-white/[0.08] bg-[#11192D] p-4 sm:p-6">
        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
          <div className="flex items-center gap-3 min-w-0">
            <motion.button
              type="button"
              whileTap={{ scale: 0.95 }}
              onClick={onBackHome}
              aria-label="Voltar para a tela inicial"
              className="inline-flex min-h-[44px] items-center gap-1.5 rounded-xl border border-white/10 bg-white/[0.05] px-3.5 text-xs font-semibold text-slate-200 transition-colors hover:bg-white/[0.1] shrink-0"
            >
              <ArrowLeft className="h-4 w-4" aria-hidden="true" />
              Início
            </motion.button>
            <div className="min-w-0">
              <h1 className="font-display text-2xl sm:text-3xl font-extrabold uppercase text-white leading-none truncate">
                Jogo a Jogo
              </h1>
              <p className="mt-1 text-xs sm:text-sm text-slate-400">
                Controle separado de partidas com escudos reais, melhor atuação e sequência
              </p>
            </div>
          </div>

          <motion.button
            type="button"
            whileTap={{ scale: 0.97 }}
            onClick={openCreateModal}
            className="w-full sm:w-auto inline-flex min-h-[46px] items-center justify-center gap-2 rounded-xl bg-blue-600 px-5 py-2.5 text-sm font-bold text-white transition-colors hover:bg-blue-500 shrink-0"
          >
            <Plus className="h-4 w-4" aria-hidden="true" />
            Lançar Jogo
          </motion.button>
        </div>

        {/* Summary KPI Strip */}
        <div className="mt-5 grid grid-cols-2 sm:grid-cols-4 gap-2.5 sm:gap-3">
          <div className="rounded-xl border border-white/[0.08] bg-[#0B1222] px-3.5 py-3">
            <span className="block text-[11px] font-bold uppercase tracking-wider text-slate-400">
              Jogos
            </span>
            <span className="mt-1 block font-mono-num text-2xl font-extrabold text-white">
              {analytics.totalGames}
            </span>
          </div>
          <div className="rounded-xl border border-white/[0.08] bg-[#0B1222] px-3.5 py-3">
            <span className="block text-[11px] font-bold uppercase tracking-wider text-slate-400">
              Gols
            </span>
            <span className="mt-1 block font-mono-num text-2xl font-extrabold text-white">
              {analytics.totalGoals}
            </span>
          </div>
          <div className="rounded-xl border border-white/[0.08] bg-[#0B1222] px-3.5 py-3">
            <span className="block text-[11px] font-bold uppercase tracking-wider text-slate-400">
              Assistências
            </span>
            <span className="mt-1 block font-mono-num text-2xl font-extrabold text-white">
              {analytics.totalAssists}
            </span>
          </div>
          <div className="rounded-xl border border-white/[0.08] bg-[#0B1222] px-3.5 py-3">
            <span className="block text-[11px] font-bold uppercase tracking-wider text-slate-400">
              Média Nota
            </span>
            <span className="mt-1 block font-mono-num text-2xl font-extrabold text-blue-400">
              {analytics.totalGames > 0 ? formatRating(analytics.averageRating) : '—'}
            </span>
          </div>
        </div>
      </section>

      {matches.length === 0 ? (
        <section className="rounded-2xl border border-white/[0.08] bg-[#11192D] p-8 sm:p-10 text-center">
          <div
            aria-hidden="true"
            className="mx-auto flex h-14 w-14 items-center justify-center rounded-2xl border border-blue-500/30 bg-blue-600/20 text-blue-400"
          >
            <Trophy className="h-7 w-7" aria-hidden="true" />
          </div>
          <h2 className="mt-4 font-display text-2xl font-extrabold uppercase text-white">
            Nenhuma partida registrada ainda
          </h2>
          <p className="mt-2 max-w-md mx-auto text-sm text-slate-400">
            Lance sua primeira partida escolhendo o adversário com escudo real, seus gols,
            assistências e nota para acompanhar sua fase e seu melhor jogo.
          </p>
          <motion.button
            type="button"
            whileTap={{ scale: 0.97 }}
            onClick={openCreateModal}
            className="mt-6 inline-flex min-h-[48px] items-center justify-center gap-2 rounded-xl bg-blue-600 px-6 py-3 text-sm font-bold text-white hover:bg-blue-500"
          >
            <Plus className="h-4 w-4" aria-hidden="true" />
            Registrar Primeiro Jogo
          </motion.button>
        </section>
      ) : (
        <>
          {/* Spotlight: Best Match & Streak */}
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
            {/* Melhor Jogo */}
            <section
              aria-labelledby="best-match-heading"
              className="rounded-2xl border border-amber-400/25 bg-[#11192D] p-5 flex flex-col justify-between"
            >
              <div className="flex items-center justify-between gap-2">
                <div className="flex items-center gap-2">
                  <Sparkles className="h-4 w-4 text-amber-300" aria-hidden="true" />
                  <h2
                    id="best-match-heading"
                    className="font-display text-lg font-extrabold uppercase text-white"
                  >
                    Melhor Jogo
                  </h2>
                </div>
                <span className="rounded-lg border border-amber-400/30 bg-amber-400/10 px-2.5 py-0.5 text-[11px] font-bold uppercase text-amber-200">
                  Destaque
                </span>
              </div>

              {analytics.bestMatch && (
                <div className="mt-4 space-y-4">
                  <div className="flex items-center justify-between gap-3 rounded-xl border border-white/[0.08] bg-[#0B1222] p-3.5">
                    <div className="flex items-center gap-3 min-w-0">
                      <ClubCrest
                        name={analytics.bestMatch.match.opponentName}
                        logoUrl={analytics.bestMatch.match.opponentLogoUrl}
                        size="lg"
                      />
                      <div className="min-w-0">
                        <span className="block text-[11px] font-semibold uppercase tracking-wider text-slate-400">
                          Contra
                        </span>
                        <p className="font-display text-2xl font-extrabold uppercase text-white truncate">
                          {analytics.bestMatch.match.opponentName}
                        </p>
                        <p className="text-xs text-slate-400 flex items-center gap-1.5">
                          <Calendar className="h-3.5 w-3.5" aria-hidden="true" />
                          {formatDateBr(analytics.bestMatch.match.matchDate)}
                        </p>
                      </div>
                    </div>

                    <div className="text-right shrink-0">
                      <span className="block text-[11px] font-bold uppercase text-slate-400">
                        Nota
                      </span>
                      <span className="font-mono-num text-3xl font-extrabold text-amber-300">
                        {formatRating(analytics.bestMatch.match.rating)}
                      </span>
                    </div>
                  </div>

                  <div className="grid grid-cols-3 gap-2">
                    <div className="rounded-xl border border-white/[0.08] bg-[#0B1222] px-3 py-2 text-center">
                      <span className="block text-[11px] text-slate-400">Gols</span>
                      <span className="font-mono-num text-lg font-extrabold text-white">
                        {analytics.bestMatch.match.goals}
                      </span>
                    </div>
                    <div className="rounded-xl border border-white/[0.08] bg-[#0B1222] px-3 py-2 text-center">
                      <span className="block text-[11px] text-slate-400">Assistências</span>
                      <span className="font-mono-num text-lg font-extrabold text-white">
                        {analytics.bestMatch.match.assists}
                      </span>
                    </div>
                    <div className="rounded-xl border border-white/[0.08] bg-[#0B1222] px-3 py-2 text-center">
                      <span className="block text-[11px] text-slate-400">G+A</span>
                      <span className="font-mono-num text-lg font-extrabold text-amber-300">
                        {analytics.bestMatch.match.goals +
                          analytics.bestMatch.match.assists}
                      </span>
                    </div>
                  </div>
                </div>
              )}
            </section>

            {/* Sequência Boa / Ruim */}
            <section
              aria-labelledby="streak-heading"
              className="rounded-2xl border border-white/[0.08] bg-[#11192D] p-5 flex flex-col justify-between"
            >
              <div className="flex items-center justify-between gap-2">
                <div className="flex items-center gap-2">
                  <Flame className="h-4 w-4 text-blue-400" aria-hidden="true" />
                  <h2
                    id="streak-heading"
                    className="font-display text-lg font-extrabold uppercase text-white"
                  >
                    Sequência Boa / Ruim
                  </h2>
                </div>
                <span className="text-[11px] text-slate-400">
                  {analytics.goodGamesCount} bons · {analytics.badGamesCount} ruins
                </span>
              </div>

              <div className="mt-4 space-y-3.5">
                {currentStreak && (
                  <div
                    className={`flex items-center justify-between gap-3 rounded-xl border p-3.5 ${streakColors.card}`}
                  >
                    <div className="flex items-center gap-3 min-w-0">
                      <div
                        className={`flex h-11 w-11 shrink-0 items-center justify-center rounded-xl border ${streakColors.badge}`}
                      >
                        {currentStreak.type === 'boa' ? (
                          <TrendingUp className="h-5 w-5" aria-hidden="true" />
                        ) : currentStreak.type === 'ruim' ? (
                          <TrendingDown className="h-5 w-5" aria-hidden="true" />
                        ) : (
                          <Flame className="h-5 w-5" aria-hidden="true" />
                        )}
                      </div>
                      <div className="min-w-0">
                        <span className="block text-[11px] font-bold uppercase tracking-wider text-slate-400">
                          Fase Atual
                        </span>
                        <p className={`text-sm sm:text-base font-bold ${streakColors.title}`}>
                          {currentStreak.label}
                        </p>
                      </div>
                    </div>
                    <span
                      className={`shrink-0 rounded-xl border px-3 py-1 font-mono-num text-lg font-extrabold ${streakColors.badge}`}
                    >
                      {currentStreak.count}x
                    </span>
                  </div>
                )}

                <div className="grid grid-cols-2 gap-2.5">
                  <div className="rounded-xl border border-emerald-500/20 bg-[#0B1222] px-3.5 py-2.5">
                    <span className="block text-[11px] font-semibold text-slate-400">
                      Maior seq. boa
                    </span>
                    <span className="mt-0.5 block font-mono-num text-xl font-extrabold text-emerald-400">
                      {analytics.bestGoodStreak}{' '}
                      <span className="text-xs font-sans font-medium text-slate-400">
                        {analytics.bestGoodStreak === 1 ? 'jogo' : 'jogos'}
                      </span>
                    </span>
                  </div>
                  <div className="rounded-xl border border-rose-500/20 bg-[#0B1222] px-3.5 py-2.5">
                    <span className="block text-[11px] font-semibold text-slate-400">
                      Maior seq. ruim
                    </span>
                    <span className="mt-0.5 block font-mono-num text-xl font-extrabold text-rose-400">
                      {analytics.worstBadStreak}{' '}
                      <span className="text-xs font-sans font-medium text-slate-400">
                        {analytics.worstBadStreak === 1 ? 'jogo' : 'jogos'}
                      </span>
                    </span>
                  </div>
                </div>

                {/* Recent form strip */}
                <div>
                  <span className="block text-[11px] font-semibold uppercase tracking-wider text-slate-400 mb-2">
                    Últimos jogos (mais recente à direita)
                  </span>
                  <div className="flex items-center gap-1.5 overflow-x-auto no-scrollbar pb-1">
                    {recentStrip.map((item) => {
                      const styles = getTierStyles(item.tier);
                      return (
                        <button
                          key={item.match.id}
                          type="button"
                          onClick={() => openEditModal(item.match)}
                          title={`${item.match.opponentName} · Nota ${formatRating(item.match.rating)} (${item.tierLabel})`}
                          className={`shrink-0 flex flex-col items-center gap-1 rounded-xl border px-2 py-1.5 transition-colors hover:border-blue-500/50 ${styles.stripBox}`}
                        >
                          <ClubCrest
                            name={item.match.opponentName}
                            logoUrl={item.match.opponentLogoUrl}
                            size="xs"
                          />
                          <span className="font-mono-num text-[11px] font-bold">
                            {formatRating(item.match.rating)}
                          </span>
                          <span className="text-[10px] font-bold uppercase leading-none">
                            {styles.shortLabel}
                          </span>
                        </button>
                      );
                    })}
                  </div>
                </div>
              </div>
            </section>
          </div>

          {/* Match History Section */}
          <section
            aria-labelledby="match-history-heading"
            className="rounded-2xl border border-white/[0.08] bg-[#11192D] p-4 sm:p-6 space-y-4"
          >
            <div className="flex flex-col md:flex-row md:items-center md:justify-between gap-3">
              <div>
                <h2
                  id="match-history-heading"
                  className="font-display text-xl font-extrabold uppercase text-white"
                >
                  Histórico de Partidas ({filteredMatches.length})
                </h2>
                <p className="text-xs text-slate-400">
                  Edite ou exclua qualquer partida registrada
                </p>
              </div>

              <div className="flex flex-col sm:flex-row gap-2">
                <div className="relative">
                  <Search
                    className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400"
                    aria-hidden="true"
                  />
                  <input
                    type="text"
                    value={searchQuery}
                    onChange={(e) => setSearchQuery(e.target.value)}
                    placeholder="Filtrar adversário..."
                    aria-label="Filtrar histórico por adversário"
                    className="w-full sm:w-48 min-h-[42px] rounded-xl border border-white/10 bg-[#0B1222] pl-9 pr-3 text-xs text-white placeholder:text-slate-500 focus:border-blue-500 focus:outline-none"
                  />
                </div>

                <div
                  role="group"
                  aria-label="Filtrar por desempenho"
                  className="grid grid-cols-3 rounded-xl border border-white/10 bg-[#0B1222] p-1"
                >
                  {(
                    [
                      { id: 'todos', label: 'Todos' },
                      { id: 'boa', label: 'Bons' },
                      { id: 'ruim', label: 'Ruins' },
                    ] as { id: HistoryFilter; label: string }[]
                  ).map((opt) => (
                    <button
                      key={opt.id}
                      type="button"
                      onClick={() => setHistoryFilter(opt.id)}
                      className={`min-h-[34px] rounded-lg px-3 text-xs font-semibold transition-colors ${
                        historyFilter === opt.id
                          ? 'bg-blue-600 text-white'
                          : 'text-slate-300 hover:text-white'
                      }`}
                    >
                      {opt.label}
                    </button>
                  ))}
                </div>
              </div>
            </div>

            {filteredMatches.length === 0 ? (
              <div className="rounded-xl border border-white/[0.08] bg-[#0B1222] p-6 text-center text-sm text-slate-400">
                Nenhuma partida encontrada para este filtro.
              </div>
            ) : (
              <ul className="space-y-2.5" aria-label="Lista de partidas registradas">
                {filteredMatches.map((match) => {
                  const classified = classifyMatchPerformance(match);
                  const styles = getTierStyles(classified.tier);
                  const isBest = analytics.bestMatch?.match.id === match.id;

                  return (
                    <li
                      key={match.id}
                      className="rounded-xl border border-white/[0.08] bg-[#0B1222] p-3.5 sm:p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3"
                    >
                      <div className="flex items-center gap-3.5 min-w-0">
                        <ClubCrest
                          name={match.opponentName}
                          logoUrl={match.opponentLogoUrl}
                          size="md"
                        />
                        <div className="min-w-0">
                          <div className="flex flex-wrap items-center gap-2">
                            <span className="font-display text-lg sm:text-xl font-bold uppercase text-white truncate">
                              vs {match.opponentName}
                            </span>
                            {isBest && (
                              <span className="inline-flex items-center gap-1 rounded-md border border-amber-400/35 bg-amber-400/15 px-2 py-0.5 text-[10px] font-bold uppercase text-amber-200">
                                <Sparkles className="h-3 w-3" aria-hidden="true" />
                                Melhor jogo
                              </span>
                            )}
                          </div>
                          <div className="mt-0.5 flex flex-wrap items-center gap-x-2.5 gap-y-1 text-xs text-slate-400">
                            <span>{formatDateBr(match.matchDate)}</span>
                            <span
                              className={`inline-flex items-center rounded-md border px-2 py-0.5 text-[11px] font-semibold ${styles.badge}`}
                            >
                              {classified.tierLabel}
                            </span>
                            {match.notes && (
                              <span className="text-slate-300 truncate max-w-[260px]">
                                · {match.notes}
                              </span>
                            )}
                          </div>
                        </div>
                      </div>

                      <div className="flex items-center justify-between sm:justify-end gap-3 sm:gap-4 border-t border-white/[0.06] pt-2.5 sm:border-t-0 sm:pt-0">
                        <div className="flex items-center gap-3.5">
                          <div className="text-center">
                            <span className="block text-[10px] font-bold uppercase text-slate-400">
                              Gols
                            </span>
                            <span className="font-mono-num text-base font-extrabold text-white">
                              {match.goals}
                            </span>
                          </div>
                          <div className="text-center">
                            <span className="block text-[10px] font-bold uppercase text-slate-400">
                              Assist.
                            </span>
                            <span className="font-mono-num text-base font-extrabold text-white">
                              {match.assists}
                            </span>
                          </div>
                          <div className="text-center min-w-[44px]">
                            <span className="block text-[10px] font-bold uppercase text-slate-400">
                              Nota
                            </span>
                            <span
                              className={`font-mono-num text-lg font-extrabold ${styles.ratingText}`}
                            >
                              {formatRating(match.rating)}
                            </span>
                          </div>
                        </div>

                        <div className="flex items-center gap-1.5 shrink-0">
                          <button
                            type="button"
                            onClick={() => openEditModal(match)}
                            aria-label={`Editar partida contra ${match.opponentName}`}
                            title="Editar"
                            className="inline-flex h-10 w-10 items-center justify-center rounded-xl border border-white/10 bg-white/[0.04] text-slate-200 transition-colors hover:bg-white/[0.1]"
                          >
                            <Edit3 className="h-4 w-4" aria-hidden="true" />
                          </button>
                          <button
                            type="button"
                            onClick={() => setConfirmDeleteMatch(match)}
                            aria-label={`Excluir partida contra ${match.opponentName}`}
                            title="Excluir"
                            className="inline-flex h-10 w-10 items-center justify-center rounded-xl border border-rose-500/25 bg-rose-500/10 text-rose-300 transition-colors hover:bg-rose-500/20"
                          >
                            <Trash2 className="h-4 w-4" aria-hidden="true" />
                          </button>
                        </div>
                      </div>
                    </li>
                  );
                })}
              </ul>
            )}
          </section>
        </>
      )}

      {/* Create / Edit Match Modal */}
      <AnimatePresence>
        {isFormOpen && (
          <MatchFormModal
            initialMatch={editingMatch}
            onClose={() => {
              setIsFormOpen(false);
              setEditingMatch(null);
            }}
            onSave={handleSaveForm}
          />
        )}
      </AnimatePresence>

      {/* Delete Confirmation Modal */}
      <AnimatePresence>
        {confirmDeleteMatch && (
          <div
            role="dialog"
            aria-modal="true"
            aria-labelledby="delete-match-title"
            className="fixed inset-0 z-50 flex items-center justify-center bg-black/80 p-4"
          >
            <motion.div
              initial={{ opacity: 0, scale: 0.96, y: 8 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              exit={{ opacity: 0, scale: 0.96, y: 8 }}
              transition={{ duration: 0.15, ease: [0.22, 1, 0.36, 1] }}
              className="w-full max-w-sm rounded-2xl border border-white/15 bg-[#11192D] p-5 space-y-4"
            >
              <div className="flex items-center gap-3">
                <ClubCrest
                  name={confirmDeleteMatch.opponentName}
                  logoUrl={confirmDeleteMatch.opponentLogoUrl}
                  size="md"
                />
                <div>
                  <h2
                    id="delete-match-title"
                    className="font-display text-xl font-extrabold uppercase text-white"
                  >
                    Excluir Partida?
                  </h2>
                  <p className="text-xs text-slate-400">
                    vs {confirmDeleteMatch.opponentName} ·{' '}
                    {formatDateBr(confirmDeleteMatch.matchDate)}
                  </p>
                </div>
              </div>
              <p className="text-sm text-slate-300">
                Tem certeza que deseja excluir este registro do seu histórico de Jogo a Jogo?
              </p>
              <div className="grid grid-cols-2 gap-2.5">
                <button
                  type="button"
                  onClick={() => setConfirmDeleteMatch(null)}
                  className="min-h-[44px] rounded-xl border border-white/10 bg-white/[0.05] px-4 text-xs font-semibold text-slate-200 hover:bg-white/[0.1]"
                >
                  Cancelar
                </button>
                <button
                  type="button"
                  onClick={handleConfirmDelete}
                  className="min-h-[44px] rounded-xl bg-rose-600 px-4 text-xs font-bold text-white hover:bg-rose-500"
                >
                  Confirmar Exclusão
                </button>
              </div>
            </motion.div>
          </div>
        )}
      </AnimatePresence>
    </div>
  );
}
