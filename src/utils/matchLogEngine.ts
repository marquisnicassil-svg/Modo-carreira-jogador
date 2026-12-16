import { MatchLogEntry } from '../types/career';

export type MatchPerformanceTier = 'boa' | 'regular' | 'ruim';

export interface ClassifiedMatch {
  match: MatchLogEntry;
  tier: MatchPerformanceTier;
  tierLabel: string;
  performanceScore: number;
}

export interface StreakRun {
  type: MatchPerformanceTier;
  count: number;
  label: string;
}

export interface MatchLogAnalytics {
  totalGames: number;
  totalGoals: number;
  totalAssists: number;
  totalContributions: number;
  averageRating: number;
  bestMatch: ClassifiedMatch | null;
  goodGamesCount: number;
  regularGamesCount: number;
  badGamesCount: number;
  currentStreak: StreakRun | null;
  bestGoodStreak: number;
  worstBadStreak: number;
  chronologicalForm: ClassifiedMatch[];
}

export function classifyMatchPerformance(match: MatchLogEntry): {
  tier: MatchPerformanceTier;
  tierLabel: string;
  performanceScore: number;
} {
  const contributions = match.goals + match.assists;
  const rating = Number(match.rating) || 0;
  const performanceScore =
    rating * 10 + match.goals * 4.5 + match.assists * 3.2;

  if (rating >= 7.5 || (rating >= 7.0 && contributions >= 1)) {
    return {
      tier: 'boa',
      tierLabel: rating >= 8.5 || contributions >= 3 ? 'Craque' : 'Bom jogo',
      performanceScore,
    };
  }

  if (rating < 6.0 || (rating < 6.5 && contributions === 0)) {
    return {
      tier: 'ruim',
      tierLabel: rating < 5.5 ? 'Abaixo' : 'Jogo difícil',
      performanceScore,
    };
  }

  return {
    tier: 'regular',
    tierLabel: 'Regular',
    performanceScore,
  };
}

export function sortMatchesChronological(matches: MatchLogEntry[]): MatchLogEntry[] {
  return [...matches].sort((a, b) => {
    const dateA = a.matchDate || a.createdAt;
    const dateB = b.matchDate || b.createdAt;
    if (dateA !== dateB) return dateA.localeCompare(dateB);
    return a.createdAt.localeCompare(b.createdAt);
  });
}

export function sortMatchesNewestFirst(matches: MatchLogEntry[]): MatchLogEntry[] {
  return sortMatchesChronological(matches).reverse();
}

export function computeMatchLogAnalytics(matches: MatchLogEntry[]): MatchLogAnalytics {
  if (matches.length === 0) {
    return {
      totalGames: 0,
      totalGoals: 0,
      totalAssists: 0,
      totalContributions: 0,
      averageRating: 0,
      bestMatch: null,
      goodGamesCount: 0,
      regularGamesCount: 0,
      badGamesCount: 0,
      currentStreak: null,
      bestGoodStreak: 0,
      worstBadStreak: 0,
      chronologicalForm: [],
    };
  }

  const ordered = sortMatchesChronological(matches);
  const classified: ClassifiedMatch[] = ordered.map((match) => ({
    match,
    ...classifyMatchPerformance(match),
  }));

  let totalGoals = 0;
  let totalAssists = 0;
  let ratingSum = 0;
  let goodGamesCount = 0;
  let regularGamesCount = 0;
  let badGamesCount = 0;
  let bestMatch: ClassifiedMatch | null = null;

  let bestGoodStreak = 0;
  let worstBadStreak = 0;
  let runGood = 0;
  let runBad = 0;

  for (const item of classified) {
    totalGoals += item.match.goals;
    totalAssists += item.match.assists;
    ratingSum += item.match.rating;

    if (item.tier === 'boa') {
      goodGamesCount += 1;
      runGood += 1;
      runBad = 0;
      if (runGood > bestGoodStreak) bestGoodStreak = runGood;
    } else if (item.tier === 'ruim') {
      badGamesCount += 1;
      runBad += 1;
      runGood = 0;
      if (runBad > worstBadStreak) worstBadStreak = runBad;
    } else {
      regularGamesCount += 1;
      runGood = 0;
      runBad = 0;
    }

    if (
      !bestMatch ||
      item.performanceScore > bestMatch.performanceScore ||
      (item.performanceScore === bestMatch.performanceScore &&
        item.match.rating > bestMatch.match.rating)
    ) {
      bestMatch = item;
    }
  }

  const latest = classified[classified.length - 1];
  let currentCount = 0;
  for (let i = classified.length - 1; i >= 0; i--) {
    if (classified[i].tier === latest.tier) {
      currentCount += 1;
    } else {
      break;
    }
  }

  const streakLabelMap: Record<MatchPerformanceTier, (n: number) => string> = {
    boa: (n) => (n === 1 ? '1 bom jogo seguido' : `${n} jogos seguidos em boa fase`),
    ruim: (n) => (n === 1 ? '1 jogo abaixo seguido' : `${n} jogos seguidos em má fase`),
    regular: (n) => (n === 1 ? '1 jogo regular' : `${n} jogos regulares seguidos`),
  };

  return {
    totalGames: matches.length,
    totalGoals,
    totalAssists,
    totalContributions: totalGoals + totalAssists,
    averageRating: ratingSum / matches.length,
    bestMatch,
    goodGamesCount,
    regularGamesCount,
    badGamesCount,
    currentStreak: {
      type: latest.tier,
      count: currentCount,
      label: streakLabelMap[latest.tier](currentCount),
    },
    bestGoodStreak,
    worstBadStreak,
    chronologicalForm: classified,
  };
}
