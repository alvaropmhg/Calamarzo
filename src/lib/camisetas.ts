export type Diseno = {
  color: string;
  /** Color del cuello y del borde de las mangas. */
  borde: string;
  mangas?: string;
  dibujo?: { tipo: 'rayas' | 'franja' | 'banda'; color: string };
};

const rayas = (color: string) => ({ tipo: 'rayas' as const, color });

/**
 * Camisetas con los colores de cada equipo, por su id en football-data.org.
 * Son dibujos propios: los escudos no se pueden usar sin permiso de los clubes.
 */
export const CAMISETAS: Record<number, Diseno> = {
  77: { color: '#FFFFFF', borde: '#111111', dibujo: rayas('#D8202F') }, // Athletic
  78: { color: '#FFFFFF', borde: '#1F3A8A', mangas: '#CB2A36', dibujo: rayas('#CB2A36') }, // Atlético
  79: { color: '#C8202F', borde: '#14213D', mangas: '#14213D' }, // Osasuna
  80: { color: '#FFFFFF', borde: '#C8202F', dibujo: rayas('#1C7DC4') }, // Espanyol
  81: { color: '#1D3F94', borde: '#F2C230', dibujo: rayas('#A01B45') }, // Barcelona
  82: { color: '#1B4FA8', borde: '#FFFFFF' }, // Getafe
  84: { color: '#FFFFFF', borde: '#1C2F5C', mangas: '#5AAEE0', dibujo: rayas('#5AAEE0') }, // Málaga
  86: { color: '#FFFFFF', borde: '#C9A227' }, // Real Madrid
  87: { color: '#FFFFFF', borde: '#D8202F', dibujo: { tipo: 'banda', color: '#D8202F' } }, // Rayo
  88: { color: '#A01B2E', borde: '#FFFFFF', mangas: '#1B3C87', dibujo: rayas('#1B3C87') }, // Levante
  90: { color: '#FFFFFF', borde: '#0B8A43', dibujo: rayas('#0B8A43') }, // Betis
  92: { color: '#FFFFFF', borde: '#1553A6', mangas: '#1553A6', dibujo: rayas('#1553A6') }, // Real Sociedad
  94: { color: '#FFE14A', borde: '#1C4C9C' }, // Villarreal
  95: { color: '#FFFFFF', borde: '#111111' }, // Valencia
  263: { color: '#1554B0', borde: '#FFFFFF', dibujo: rayas('#FFFFFF') }, // Alavés
  285: { color: '#FFFFFF', borde: '#0B7A3B', dibujo: { tipo: 'franja', color: '#0B7A3B' } }, // Elche
  558: { color: '#8FC6EA', borde: '#D8202F' }, // Celta
  559: { color: '#FFFFFF', borde: '#D8202F' }, // Sevilla
  560: { color: '#FFFFFF', borde: '#2B4FA3', dibujo: rayas('#2B4FA3') }, // Deportivo
  57: { color: '#E0202B', borde: '#FFFFFF', mangas: '#FFFFFF' }, // Arsenal
  58: { color: '#7A1F3D', borde: '#F2C230', mangas: '#95BFE5' }, // Aston Villa
  61: { color: '#0B4BA0', borde: '#FFFFFF' }, // Chelsea
  62: { color: '#1F4FA8', borde: '#F2C230' }, // Everton
  63: { color: '#FFFFFF', borde: '#111111', mangas: '#111111' }, // Fulham
  64: { color: '#C4122F', borde: '#F2C230' }, // Liverpool
  65: { color: '#6CABDD', borde: '#FFFFFF' }, // Manchester City
  66: { color: '#DA291C', borde: '#111111' }, // Manchester United
  67: { color: '#FFFFFF', borde: '#111111', dibujo: rayas('#111111') }, // Newcastle
  71: { color: '#FFFFFF', borde: '#111111', dibujo: rayas('#E0202B') }, // Sunderland
  73: { color: '#FFFFFF', borde: '#132257' }, // Tottenham
  322: { color: '#F5A12D', borde: '#111111', dibujo: rayas('#111111') }, // Hull City
  341: { color: '#FFFFFF', borde: '#F2C230' }, // Leeds United
  349: { color: '#2A52BE', borde: '#FFFFFF', mangas: '#FFFFFF' }, // Ipswich Town
  351: { color: '#D3122B', borde: '#FFFFFF' }, // Nottingham Forest
  354: { color: '#1B458F', borde: '#F2C230', dibujo: rayas('#C4122E') }, // Crystal Palace
  397: { color: '#FFFFFF', borde: '#0057B8', mangas: '#0057B8', dibujo: rayas('#0057B8') }, // Brighton
  402: { color: '#FFFFFF', borde: '#111111', mangas: '#D8202F', dibujo: rayas('#D8202F') }, // Brentford
  1044: { color: '#111111', borde: '#D8202F', dibujo: rayas('#D8202F') }, // Bournemouth
  1076: { color: '#7CC0EC', borde: '#1C2F5C' }, // Coventry City
  5335: { color: '#FFFFFF', borde: '#111111', mangas: '#0B8A43' }, // Racing
  98: { color: '#C8202F', borde: '#111111', dibujo: rayas('#111111') }, // Milan
  99: { color: '#5B2C86', borde: '#FFFFFF' }, // Fiorentina
  100: { color: '#8E1F2F', borde: '#F2B632' }, // Roma
  102: { color: '#1E5AA8', borde: '#111111', mangas: '#111111', dibujo: rayas('#111111') }, // Atalanta
  103: { color: '#1B2F5C', borde: '#FFFFFF', dibujo: rayas('#B3202E') }, // Bologna
  104: { color: '#B01E35', borde: '#FFFFFF', mangas: '#14284F' }, // Cagliari
  107: { color: '#B01E2E', borde: '#F2C230', mangas: '#14284F', dibujo: rayas('#14284F') }, // Genoa
  108: { color: '#1356B0', borde: '#F2C230', dibujo: rayas('#111111') }, // Inter
  109: { color: '#FFFFFF', borde: '#C9A227', mangas: '#111111', dibujo: rayas('#111111') }, // Juventus
  110: { color: '#9AD3F0', borde: '#FFFFFF' }, // Lazio
  112: { color: '#FFFFFF', borde: '#F2C230', dibujo: { tipo: 'franja', color: '#111111' } }, // Parma
  113: { color: '#1794D8', borde: '#FFFFFF' }, // Napoli
  115: { color: '#FFFFFF', borde: '#111111', mangas: '#FFFFFF', dibujo: rayas('#111111') }, // Udinese
  454: { color: '#111111', borde: '#F07D1A', dibujo: { tipo: 'franja', color: '#0B7A4B' } }, // Venezia
  470: { color: '#FFDD33', borde: '#1C4C9C' }, // Frosinone
  471: { color: '#0B9A4B', borde: '#111111', dibujo: rayas('#111111') }, // Sassuolo
  586: { color: '#7A1F2B', borde: '#FFFFFF' }, // Torino
  5890: { color: '#FFD92E', borde: '#1C4C9C', dibujo: rayas('#D8202F') }, // Lecce
  5911: { color: '#D8202F', borde: '#FFFFFF' }, // Monza
  7397: { color: '#1B4FC0', borde: '#FFFFFF', mangas: '#FFFFFF' }, // Como
  4: { color: '#FDE100', borde: '#111111', mangas: '#111111' }, // Dortmund
  5: { color: '#DC052D', borde: '#FFFFFF' }, // Bayern
  10: { color: '#FFFFFF', borde: '#D8202F', dibujo: { tipo: 'franja', color: '#D8202F' } }, // Stuttgart
  498: { color: '#FFFFFF', borde: '#111111', mangas: '#0B8A43', dibujo: rayas('#0B8A43') }, // Sporting CP
  503: { color: '#FFFFFF', borde: '#1553A6', dibujo: rayas('#1553A6') }, // Porto
  521: { color: '#D8202F', borde: '#14284F', mangas: '#14284F' }, // Lille
  524: { color: '#14284F', borde: '#FFFFFF', dibujo: { tipo: 'franja', color: '#D8202F' } }, // PSG
  546: { color: '#FFD92E', borde: '#D8202F', dibujo: rayas('#D8202F') }, // Lens
  610: { color: '#F5A12D', borde: '#A01B2E', mangas: '#A01B2E' }, // Galatasaray
  613: { color: '#FFE14A', borde: '#14284F', dibujo: rayas('#14284F') }, // Fenerbahçe
  674: { color: '#FFFFFF', borde: '#111111', dibujo: rayas('#E0202B') }, // PSV
  675: { color: '#FFFFFF', borde: '#111111', mangas: '#D8202F' }, // Feyenoord
  721: { color: '#FFFFFF', borde: '#D8202F', mangas: '#D8202F' }, // RB Leipzig
  851: { color: '#1553A6', borde: '#111111', mangas: '#111111', dibujo: rayas('#111111') }, // Club Brugge
  930: { color: '#D8202F', borde: '#FFFFFF', mangas: '#FFFFFF' }, // Slavia Praga
  1887: { color: '#F07D1A', borde: '#111111' }, // Shakhtar
  1899: { color: '#FFE14A', borde: '#111111' }, // AEK
  2016: { color: '#111111', borde: '#FFFFFF' }, // LASK
  5720: { color: '#14284F', borde: '#FFFFFF' }, // Viking
  5721: { color: '#FFDD33', borde: '#111111' }, // Bodø/Glimt
  7509: { color: '#7CC0EC', borde: '#FFFFFF', mangas: '#FFFFFF' }, // Slovan Bratislava
  10233: { color: '#1E8AC9', borde: '#FFFFFF' }, // Sabah
};

/** Para un equipo que aún no tiene camiseta, por ejemplo uno recién ascendido. */
export const CAMISETA_NEUTRA: Diseno = { color: '#B0B4BA', borde: '#60646C' };

/** El dibujo, en un cuadro de 32 × 32. Lo usan la app y la imagen del resumen. */
export const SILUETA =
  'M11 3 L4 7 L1 15 L7 17 L8 14 V29 H24 V14 L25 17 L31 15 L28 7 L21 3 Q16 9 11 3 Z';
export const MANGAS = 'M9 3 L0 6 V18 H8 V9 Z M23 3 L32 6 V18 H24 V9 Z';
export const BORDES = 'M11 3 Q16 9 21 3 M1 15 L7 17 M31 15 L25 17';
/** Dónde empieza cada raya vertical. */
export const RAYAS = [2, 8, 14.5, 21, 27];
