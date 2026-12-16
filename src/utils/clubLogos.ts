import { CLUB_LOGO_CATALOG, ClubLogoEntry } from './clubLogosData';

export type { ClubLogoEntry };

function normalizeSearch(value: string): string {
  return value
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase()
    .replace(/[^a-z0-9\s-]/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();
}

// Common Portuguese & Brazilian football aliases -> exact catalog IDs
const CLUB_ALIAS_TO_ID: Record<string, string> = {
  'real madrid': 'spain:real-madrid',
  real: 'spain:real-madrid',
  barcelona: 'spain:barcelona',
  barca: 'spain:barcelona',
  'atletico de madrid': 'spain:atletico-madrid',
  'atletico madrid': 'spain:atletico-madrid',
  flamengo: 'brazil:flamengo',
  mengao: 'brazil:flamengo',
  palmeiras: 'brazil:palmeiras',
  verdao: 'brazil:palmeiras',
  corinthians: 'brazil:corinthians',
  timao: 'brazil:corinthians',
  'sao paulo': 'brazil:sao-paulo',
  spfc: 'brazil:sao-paulo',
  'atletico mg': 'brazil:atletico-mineiro',
  'atletico-mg': 'brazil:atletico-mineiro',
  'atletico mineiro': 'brazil:atletico-mineiro',
  galo: 'brazil:atletico-mineiro',
  cruzeiro: 'brazil:cruzeiro',
  botafogo: 'brazil:botafogo-fr',
  gremio: 'brazil:gremio',
  internacional: 'brazil:internacional',
  inter: 'brazil:internacional',
  colorado: 'brazil:internacional',
  santos: 'brazil:santos',
  fluminense: 'brazil:fluminense',
  vasco: 'brazil:vasco-da-gama',
  'vasco da gama': 'brazil:vasco-da-gama',
  bahia: 'brazil:bahia',
  fortaleza: 'brazil:fortaleza',
  athletico: 'brazil:athletico-paranaense',
  'athletico paranaense': 'brazil:athletico-paranaense',
  'athletico-pr': 'brazil:athletico-paranaense',
  furacao: 'brazil:athletico-paranaense',
  bragantino: 'brazil:red-bull-bragantino',
  'rb bragantino': 'brazil:red-bull-bragantino',
  'manchester city': 'england:manchester-city',
  city: 'england:manchester-city',
  'man city': 'england:manchester-city',
  'manchester united': 'england:manchester-united',
  'man united': 'england:manchester-united',
  'man utd': 'england:manchester-united',
  liverpool: 'england:liverpool',
  arsenal: 'england:arsenal',
  chelsea: 'england:chelsea',
  tottenham: 'england:tottenham-hotspur',
  spurs: 'england:tottenham-hotspur',
  newcastle: 'england:newcastle-united',
  'aston villa': 'england:aston-villa',
  psg: 'france:paris-saint-germain',
  'paris saint germain': 'france:paris-saint-germain',
  'paris saint-germain': 'france:paris-saint-germain',
  marseille: 'france:olympique-de-marseille',
  lyon: 'france:olympique-lyonnais',
  monaco: 'france:as-monaco',
  bayern: 'germany:bayern-munchen',
  'bayern de munique': 'germany:bayern-munchen',
  'bayern munich': 'germany:bayern-munchen',
  dortmund: 'germany:borussia-dortmund',
  'borussia dortmund': 'germany:borussia-dortmund',
  leverkusen: 'germany:bayer-04-leverkusen',
  'bayer leverkusen': 'germany:bayer-04-leverkusen',
  'rb leipzig': 'germany:rb-leipzig',
  leipzig: 'germany:rb-leipzig',
  milan: 'italy:milan',
  'ac milan': 'italy:milan',
  'inter de milao': 'italy:inter',
  'inter milan': 'italy:inter',
  internazionale: 'italy:inter',
  juventus: 'italy:juventus',
  juve: 'italy:juventus',
  napoli: 'italy:napoli',
  roma: 'italy:as-roma',
  'as roma': 'italy:as-roma',
  lazio: 'italy:lazio',
  benfica: 'portugal:benfica',
  porto: 'portugal:fc-porto',
  'fc porto': 'portugal:fc-porto',
  sporting: 'portugal:sporting-cp',
  'sporting cp': 'portugal:sporting-cp',
  ajax: 'netherlands:ajax',
  psv: 'netherlands:psv',
  feyenoord: 'netherlands:feyenoord',
  'boca juniors': 'argentina:boca-juniors',
  boca: 'argentina:boca-juniors',
  'river plate': 'argentina:river-plate',
  river: 'argentina:river-plate',
  racing: 'argentina:racing',
  'al hilal': 'saudi-arabia:al-hilal',
  'al-hilal': 'saudi-arabia:al-hilal',
  'al nassr': 'saudi-arabia:al-nassr',
  'al-nassr': 'saudi-arabia:al-nassr',
  'al ittihad': 'saudi-arabia:al-ittihad',
  'inter miami': 'usa:inter-miami-cf',
  galatasaray: 'turkey:galatasaray',
  fenerbahce: 'turkey:fenerbahce',
  celtic: 'scotland:celtic',
  rangers: 'scotland:rangers',
  brasil: 'national:brazil-national-team',
  'selecao brasileira': 'national:brazil-national-team',
  argentina: 'national:argentina-national-team',
  franca: 'national:france-national-team',
  inglaterra: 'national:england-national-team',
  espanha: 'national:spain-national-team',
  portugal: 'national:portugal-national-team',
  alemanha: 'national:germany-national-team',
  italia: 'national:italy-national-team',
};

const POPULAR_IDS = [
  'brazil:flamengo',
  'brazil:palmeiras',
  'brazil:corinthians',
  'brazil:sao-paulo',
  'brazil:atletico-mineiro',
  'brazil:cruzeiro',
  'brazil:botafogo-fr',
  'brazil:gremio',
  'brazil:internacional',
  'brazil:santos',
  'brazil:fluminense',
  'brazil:vasco-da-gama',
  'spain:real-madrid',
  'spain:barcelona',
  'spain:atletico-madrid',
  'england:manchester-city',
  'england:arsenal',
  'england:liverpool',
  'england:manchester-united',
  'england:chelsea',
  'france:paris-saint-germain',
  'germany:bayern-munchen',
  'germany:borussia-dortmund',
  'italy:milan',
  'italy:inter',
  'italy:juventus',
  'portugal:benfica',
  'portugal:fc-porto',
  'portugal:sporting-cp',
  'argentina:boca-juniors',
  'argentina:river-plate',
  'saudi-arabia:al-hilal',
  'saudi-arabia:al-nassr',
  'usa:inter-miami-cf',
  'national:brazil-national-team',
  'national:argentina-national-team',
];

const ENTRY_BY_ID = new Map<string, ClubLogoEntry>();
const INDEXED_CATALOG = CLUB_LOGO_CATALOG.map((entry) => {
  ENTRY_BY_ID.set(entry.id, entry);
  return {
    entry,
    normName: normalizeSearch(entry.name),
    normSlug: normalizeSearch(entry.slug.replace(/-/g, ' ')),
    normCountry: normalizeSearch(entry.country),
    popularRank: POPULAR_IDS.indexOf(entry.id),
  };
});

export const POPULAR_OPPONENTS: ClubLogoEntry[] = POPULAR_IDS.map((id) =>
  ENTRY_BY_ID.get(id)
).filter((e): e is ClubLogoEntry => !!e);

export const OPPONENT_COUNTRY_FILTERS: string[] = [
  'Todos',
  'Brasil',
  'Inglaterra',
  'Espanha',
  'Itália',
  'Alemanha',
  'França',
  'Portugal',
  'Argentina',
  'Holanda',
  'Arábia Saudita',
  'EUA / MLS',
  'Seleções',
];

export function resolveClubLogo(
  clubName: string,
  explicitLogoUrl?: string
): { name: string; logoUrl?: string; country?: string } {
  const trimmed = clubName.trim();
  if (explicitLogoUrl && explicitLogoUrl.startsWith('https://')) {
    const matchedByUrl = CLUB_LOGO_CATALOG.find((e) => e.logoUrl === explicitLogoUrl);
    return {
      name: trimmed || matchedByUrl?.name || 'Adversário',
      logoUrl: explicitLogoUrl,
      country: matchedByUrl?.country,
    };
  }
  if (!trimmed) return { name: '' };

  const norm = normalizeSearch(trimmed);
  const aliasId = CLUB_ALIAS_TO_ID[norm];
  if (aliasId) {
    const aliasMatch = ENTRY_BY_ID.get(aliasId);
    if (aliasMatch) {
      return {
        name: trimmed,
        logoUrl: aliasMatch.logoUrl,
        country: aliasMatch.country,
      };
    }
  }

  const exact = INDEXED_CATALOG.find(
    (item) => item.normName === norm || item.normSlug === norm
  );
  if (exact) {
    return {
      name: trimmed,
      logoUrl: exact.entry.logoUrl,
      country: exact.entry.country,
    };
  }

  return { name: trimmed };
}

export function searchClubLogos(
  query: string,
  countryFilter = 'Todos',
  limit = 48
): ClubLogoEntry[] {
  const normQuery = normalizeSearch(query);
  const applyCountry = (entry: ClubLogoEntry) =>
    countryFilter === 'Todos' || entry.country === countryFilter;

  if (!normQuery) {
    if (countryFilter === 'Todos') {
      return POPULAR_OPPONENTS.slice(0, limit);
    }
    const filtered = INDEXED_CATALOG.filter((item) => applyCountry(item.entry));
    filtered.sort((a, b) => {
      const aPop = a.popularRank === -1 ? 9999 : a.popularRank;
      const bPop = b.popularRank === -1 ? 9999 : b.popularRank;
      if (aPop !== bPop) return aPop - bPop;
      return a.entry.name.localeCompare(b.entry.name, 'pt-BR');
    });
    return filtered.slice(0, limit).map((item) => item.entry);
  }

  const exactAliasId = CLUB_ALIAS_TO_ID[normQuery];
  const tokens = normQuery.split(' ').filter(Boolean);

  const scored: { entry: ClubLogoEntry; score: number }[] = [];

  for (const item of INDEXED_CATALOG) {
    if (!applyCountry(item.entry)) continue;

    let score = 0;
    if (exactAliasId && item.entry.id === exactAliasId) {
      score = 10000;
    } else if (item.normName === normQuery || item.normSlug === normQuery) {
      score = 8000;
    } else if (
      item.normName.startsWith(normQuery) ||
      item.normSlug.startsWith(normQuery)
    ) {
      score = 5000;
    } else if (
      item.normName.includes(normQuery) ||
      item.normSlug.includes(normQuery)
    ) {
      score = 3000;
    } else if (
      tokens.length > 1 &&
      tokens.every((t) => item.normName.includes(t) || item.normSlug.includes(t))
    ) {
      score = 2000;
    } else if (item.normCountry.includes(normQuery)) {
      score = 600;
    }

    if (score === 0) continue;

    if (item.popularRank !== -1) {
      score += 1200 - item.popularRank * 15;
    } else if (item.entry.country === 'Brasil') {
      score += 80;
    }

    scored.push({ entry: item.entry, score });
  }

  scored.sort((a, b) => {
    if (b.score !== a.score) return b.score - a.score;
    return a.entry.name.localeCompare(b.entry.name, 'pt-BR');
  });

  return scored.slice(0, limit).map((s) => s.entry);
}
