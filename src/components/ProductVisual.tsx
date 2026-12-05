import type { IllustrationKey } from '../lib/types';

interface ProductVisualProps {
  illustrationKey: IllustrationKey;
  name: string;
  imageUrl?: string;
  mode?: 'illustration' | 'photo';
  className?: string;
}

const TONES: Record<IllustrationKey, { bg: string; accent: string; secondary: string }> = {
  apple: { bg: '#F4EDE8', accent: '#B8332A', secondary: '#2D6A4F' },
  avocado: { bg: '#EDF3EC', accent: '#3F6E42', secondary: '#8C5E3C' },
  spinach: { bg: '#EAF2EC', accent: '#1F6A47', secondary: '#52B788' },
  tomato: { bg: '#F7ECE8', accent: '#C83E2B', secondary: '#2D6A4F' },
  banana: { bg: '#F7F3E3', accent: '#D4A017', secondary: '#6E5A28' },
  onion: { bg: '#F4ECF0', accent: '#8E4162', secondary: '#D4A5B8' },
  garlic: { bg: '#F3F1EA', accent: '#8B7E6A', secondary: '#D9D2C5' },
  paneer: { bg: '#F4F2EA', accent: '#0D6E4E', secondary: '#E7E2D2' },
  milk: { bg: '#EEF2F0', accent: '#234E41', secondary: '#FFFFFF' },
  curd: { bg: '#F5EFE9', accent: '#A65D3B', secondary: '#FFFDF8' },
  butter: { bg: '#F7F3E2', accent: '#C9961A', secondary: '#F2D16B' },
  ghee: { bg: '#F6EFE0', accent: '#B45309', secondary: '#EAB308' },
  eggs: { bg: '#F5EFE8', accent: '#9A6B4A', secondary: '#DFC7B0' },
  cheese: { bg: '#F7F1DF', accent: '#C58B16', secondary: '#F3D267' },
  rice: { bg: '#F2EFE7', accent: '#6B5B45', secondary: '#DED6C6' },
  dal: { bg: '#F6EFE2', accent: '#B8741E', secondary: '#E4AE5B' },
  oil: { bg: '#F5EFE0', accent: '#9D620B', secondary: '#D99B26' },
  spice: { bg: '#F5ECE6', accent: '#A84220', secondary: '#D99B26' },
  flour: { bg: '#F2EFE9', accent: '#7D6D59', secondary: '#E5DFD3' },
  bread: { bg: '#F4ECE2', accent: '#8A5229', secondary: '#C98A54' },
  oats: { bg: '#F3EFE6', accent: '#7A6748', secondary: '#D4C5A9' },
  honey: { bg: '#F7EFE0', accent: '#B4690E', secondary: '#EAB308' },
  coffee: { bg: '#EFEBE6', accent: '#4A3122', secondary: '#8C6249' },
  makhana: { bg: '#F3F1E9', accent: '#6E6452', secondary: '#E4DFCE' },
  nuts: { bg: '#F4EDE4', accent: '#8D5B34', secondary: '#C89D74' },
  juice: { bg: '#EBF3ED', accent: '#1F6A47', secondary: '#74C69D' },
  chocolate: { bg: '#EFEAE7', accent: '#3F271E', secondary: '#6F4E37' },
  tea: { bg: '#EEF2EC', accent: '#2D6A4F', secondary: '#A67B5B' },
};

function renderGlyph(key: IllustrationKey, accent: string, secondary: string) {
  switch (key) {
    case 'apple':
      return (
        <g>
          <path d="M56 38 C56 28, 66 22, 74 26 C69 34, 62 37, 56 38 Z" fill={secondary} />
          <path d="M52 24 C52 24, 54 34, 54 40" stroke="#5B3A29" strokeWidth="3.5" strokeLinecap="round" fill="none" />
          <path
            d="M54 42 C41 37, 28 48, 30 67 C32 84, 43 92, 54 88 C65 92, 76 84, 78 67 C80 48, 67 37, 54 42 Z"
            fill={accent}
          />
          <path d="M39 51 C36 58, 36 66, 39 73" stroke="#FFFFFF" strokeOpacity="0.32" strokeWidth="3" strokeLinecap="round" fill="none" />
        </g>
      );
    case 'avocado':
      return (
        <g>
          <path d="M54 24 C40 24, 30 50, 30 68 C30 83, 40 92, 54 92 C68 92, 78 83, 78 68 C78 50, 68 24, 54 24 Z" fill={accent} />
          <path d="M54 31 C44 31, 37 52, 37 68 C37 79, 44 85, 54 85 C64 85, 71 79, 71 68 C71 52, 64 31, 54 31 Z" fill="#C9DF8A" />
          <circle cx="54" cy="68" r="11" fill={secondary} />
          <circle cx="50" cy="64" r="3" fill="#FFFFFF" fillOpacity="0.28" />
        </g>
      );
    case 'spinach':
      return (
        <g>
          <path d="M54 88 L54 40" stroke={accent} strokeWidth="3" strokeLinecap="round" />
          <path d="M54 74 C36 72, 26 56, 32 42 C38 28, 52 28, 54 42 C56 28, 70 28, 76 42 C82 56, 72 72, 54 74 Z" fill={accent} />
          <path d="M54 74 L43 56 M54 64 L65 50" stroke={secondary} strokeWidth="2.2" strokeLinecap="round" />
        </g>
      );
    case 'tomato':
      return (
        <g>
          <circle cx="54" cy="62" r="24" fill={accent} />
          <path d="M44 40 L54 45 L64 40 L57 35 L54 28 L51 35 Z" fill={secondary} />
          <path d="M39 54 C37 60, 37 67, 41 72" stroke="#FFFFFF" strokeOpacity="0.3" strokeWidth="3" strokeLinecap="round" fill="none" />
        </g>
      );
    case 'banana':
      return (
        <g>
          <path d="M28 70 C40 86, 68 84, 82 56 C85 48, 82 34, 76 30 C74 44, 60 66, 28 70 Z" fill={accent} />
          <path d="M76 30 L80 25" stroke={secondary} strokeWidth="3.5" strokeLinecap="round" />
        </g>
      );
    case 'paneer':
      return (
        <g>
          <ellipse cx="54" cy="80" rx="30" ry="9" fill="#DED9CA" />
          <rect x="33" y="54" width="20" height="20" rx="3" fill="#FFFFFF" stroke="#D8D2C3" strokeWidth="1.5" />
          <rect x="55" y="58" width="18" height="18" rx="3" fill="#FFFDF7" stroke="#D8D2C3" strokeWidth="1.5" />
          <rect x="44" y="38" width="20" height="20" rx="3" fill="#FFFFFF" stroke="#D8D2C3" strokeWidth="1.5" />
          <circle cx="50" cy="46" r="2" fill={accent} />
          <circle cx="58" cy="48" r="1.8" fill={accent} />
        </g>
      );
    case 'milk':
      return (
        <g>
          <rect x="43" y="22" width="22" height="8" rx="2" fill="#8C6239" />
          <path d="M44 30 L44 40 L37 52 L37 86 C37 89, 40 92, 43 92 L65 92 C68 92, 71 89, 71 86 L71 52 L64 40 L64 30 Z" fill="#FFFFFF" stroke="#CFD8D3" strokeWidth="2" />
          <rect x="41" y="57" width="26" height="19" rx="2" fill="#F3F1EA" />
          <line x1="46" y1="64" x2="62" y2="64" stroke={accent} strokeWidth="2" strokeLinecap="round" />
          <line x1="48" y1="70" x2="60" y2="70" stroke={accent} strokeOpacity="0.5" strokeWidth="2" strokeLinecap="round" />
        </g>
      );
    case 'curd':
      return (
        <g>
          <path d="M28 54 C28 78, 38 88, 54 88 C70 88, 80 78, 80 54 Z" fill={accent} />
          <ellipse cx="54" cy="54" rx="26" ry="8" fill={secondary} stroke="#E4DDD3" strokeWidth="1.5" />
          <path d="M58 52 L73 32" stroke="#7F5539" strokeWidth="3.5" strokeLinecap="round" />
        </g>
      );
    case 'butter':
    case 'cheese':
      return (
        <g>
          <ellipse cx="54" cy="80" rx="28" ry="8" fill="#DED7C3" />
          <path d="M32 62 L54 44 L78 54 L56 74 Z" fill={secondary} />
          <path d="M32 62 L56 74 L56 80 L32 68 Z" fill={accent} />
          <path d="M56 74 L78 54 L78 60 L56 80 Z" fill={accent} fillOpacity="0.82" />
        </g>
      );
    case 'ghee':
    case 'honey':
      return (
        <g>
          <rect x="38" y="26" width="32" height="9" rx="2" fill="#6E4E2E" />
          <rect x="34" y="35" width="40" height="53" rx="8" fill={secondary} stroke="#D5C7AE" strokeWidth="2" />
          <rect x="38" y="45" width="32" height="36" rx="4" fill={accent} fillOpacity="0.85" />
          <rect x="40" y="54" width="28" height="14" rx="2" fill="#FAF9F5" />
        </g>
      );
    case 'rice':
    case 'dal':
    case 'flour':
      return (
        <g>
          <path d="M36 32 L46 24 L54 30 L62 24 L72 32 L68 42 L74 84 C74 88, 70 91, 66 91 L42 91 C38 91, 34 88, 34 84 L40 42 Z" fill={secondary} stroke={accent} strokeWidth="2" />
          <line x1="40" y1="42" x2="68" y2="42" stroke={accent} strokeWidth="2.5" />
          <rect x="43" y="54" width="22" height="22" rx="3" fill="#FAF9F5" stroke={accent} strokeOpacity="0.4" strokeWidth="1.2" />
          <circle cx="54" cy="65" r="5" fill={accent} />
        </g>
      );
    case 'oil':
    case 'juice':
      return (
        <g>
          <rect x="46" y="20" width="16" height="9" rx="2" fill="#5B432C" />
          <path d="M47 29 L47 41 L38 52 L38 87 C38 90, 41 92, 44 92 L64 92 C67 92, 70 90, 70 87 L70 52 L61 41 L61 29 Z" fill={accent} />
          <rect x="42" y="58" width="24" height="18" rx="2" fill="#FAF9F5" />
          <circle cx="54" cy="67" r="4" fill={secondary} />
        </g>
      );
    case 'spice':
      return (
        <g>
          <path d="M28 56 C28 76, 38 86, 54 86 C70 86, 80 76, 80 56 Z" fill="#9A6B38" />
          <path d="M32 56 C38 42, 70 42, 76 56 Z" fill={accent} />
          <circle cx="48" cy="50" r="2.5" fill={secondary} />
          <circle cx="57" cy="48" r="2.5" fill={secondary} />
        </g>
      );
    case 'bread':
      return (
        <g>
          <path d="M24 72 C24 46, 38 36, 54 36 C70 36, 84 46, 84 72 C84 79, 78 82, 72 82 L36 82 C30 82, 24 79, 24 72 Z" fill={accent} />
          <path d="M36 52 L48 44 M50 54 L64 45 M63 58 L74 51" stroke={secondary} strokeWidth="2.5" strokeLinecap="round" />
        </g>
      );
    case 'oats':
    case 'makhana':
    case 'nuts':
      return (
        <g>
          <path d="M26 56 C26 78, 38 88, 54 88 C70 88, 82 78, 82 56 Z" fill={accent} />
          <circle cx="42" cy="52" r="7" fill={secondary} />
          <circle cx="54" cy="49" r="8" fill="#FAF9F5" stroke={secondary} strokeWidth="1.5" />
          <circle cx="65" cy="53" r="7" fill={secondary} />
          <circle cx="48" cy="56" r="6" fill="#EDE7D8" />
          <circle cx="60" cy="56" r="6" fill="#EDE7D8" />
        </g>
      );
    case 'coffee':
    case 'tea':
      return (
        <g>
          <path d="M34 46 L70 46 L66 82 C65 86, 62 88, 58 88 L46 88 C42 88, 39 86, 38 82 Z" fill={accent} />
          <path d="M69 52 C78 52, 78 68, 67 68" stroke={accent} strokeWidth="4" fill="none" strokeLinecap="round" />
          <path d="M44 36 C44 30, 48 28, 46 22 M56 36 C56 30, 60 28, 58 22" stroke={secondary} strokeWidth="2.4" strokeLinecap="round" fill="none" />
        </g>
      );
    case 'chocolate':
      return (
        <g>
          <rect x="34" y="28" width="40" height="58" rx="4" fill={accent} />
          <line x1="54" y1="32" x2="54" y2="82" stroke={secondary} strokeWidth="2" />
          <line x1="38" y1="47" x2="70" y2="47" stroke={secondary} strokeWidth="2" />
          <line x1="38" y1="65" x2="70" y2="65" stroke={secondary} strokeWidth="2" />
        </g>
      );
    case 'eggs':
      return (
        <g>
          <ellipse cx="44" cy="60" rx="13" ry="18" fill={secondary} stroke={accent} strokeWidth="1.5" />
          <ellipse cx="62" cy="64" rx="13" ry="18" fill="#FAF3E8" stroke={accent} strokeWidth="1.5" />
        </g>
      );
    case 'onion':
    case 'garlic':
    default:
      return (
        <g>
          <path d="M54 24 C50 32, 34 44, 34 62 C34 78, 42 86, 54 86 C66 86, 74 78, 74 62 C74 44, 58 32, 54 24 Z" fill={accent} />
          <path d="M46 42 C43 52, 43 68, 48 80 M62 42 C65 52, 65 68, 60 80" stroke={secondary} strokeWidth="2" strokeLinecap="round" fill="none" />
        </g>
      );
  }
}

export function ProductVisual({
  illustrationKey,
  name,
  imageUrl,
  mode = 'illustration',
  className = '',
}: ProductVisualProps) {
  const tone = TONES[illustrationKey] ?? TONES.paneer;

  if (mode === 'photo' && imageUrl) {
    return (
      <div
        className={`relative overflow-hidden ${className}`}
        style={{ backgroundColor: tone.bg }}
      >
        <img
          src={imageUrl}
          alt={name}
          referrerPolicy="no-referrer"
          loading="lazy"
          className="h-full w-full object-cover"
        />
      </div>
    );
  }

  return (
    <div
      className={`relative flex items-center justify-center overflow-hidden ${className}`}
      style={{ backgroundColor: tone.bg }}
      aria-label={name}
    >
      <svg
        viewBox="0 0 108 108"
        className="h-28 w-28 transition-transform duration-200 group-hover:scale-105"
        role="img"
        aria-label={name}
      >
        <circle cx="54" cy="56" r="40" fill="#FFFFFF" fillOpacity="0.55" />
        {renderGlyph(illustrationKey, tone.accent, tone.secondary)}
      </svg>
    </div>
  );
}
