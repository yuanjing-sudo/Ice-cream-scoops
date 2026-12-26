import { FLAVORS } from '../game/flavors';
import type { BaseFlavorId, LevelObjective } from '../game/types';

export function ScoopTitleLockup() {
  return (
    <div className="flex flex-col items-start select-none">
      <svg
        width="340"
        height="112"
        viewBox="0 0 340 112"
        fill="none"
        xmlns="http://www.w3.org/2000/svg"
        className="w-[290px] sm:w-[340px] h-auto"
        aria-label="Scoop Match"
      >
        {/* Illustrated triple-scoop cone emblem */}
        <g transform="translate(8, 8)">
          <path d="M18 62 L38 62 L28 96 Z" fill="#D99B5E" stroke="#6D3F1E" strokeWidth="2.2" strokeLinejoin="round" />
          <path d="M21 71 L35 71 M23 80 L33 80" stroke="#9B622C" strokeWidth="1.4" strokeLinecap="round" />
          <circle cx="20" cy="52" r="13" fill="#7DD3B6" stroke="#3A241E" strokeWidth="2.2" />
          <circle cx="36" cy="52" r="13" fill="#F7ECD3" stroke="#3A241E" strokeWidth="2.2" />
          <circle cx="28" cy="36" r="15" fill="#F48CA4" stroke="#3A241E" strokeWidth="2.2" />
          <circle cx="22" cy="30" r="4" fill="#FFFFFF" fillOpacity="0.65" />
          <circle cx="28" cy="18" r="5" fill="#C9184A" stroke="#3A241E" strokeWidth="1.8" />
          <path d="M29 14 Q36 8 40 14" stroke="#2E9B76" strokeWidth="2.2" strokeLinecap="round" fill="none" />
        </g>

        {/* Display wordmark */}
        <text
          x="74"
          y="56"
          fill="#3A241E"
          style={{
            fontFamily: '"Fraunces", Georgia, serif',
            fontWeight: 800,
            fontSize: '49px',
            letterSpacing: '-0.02em',
          }}
        >
          Scoop
        </text>
        <text
          x="74"
          y="96"
          fill="#D93E6A"
          style={{
            fontFamily: '"Fraunces", Georgia, serif',
            fontWeight: 800,
            fontSize: '44px',
            letterSpacing: '-0.01em',
          }}
        >
          Match
        </text>
      </svg>
    </div>
  );
}

export function MiniScoopSvg({ flavor, size = 22 }: { flavor: BaseFlavorId; size?: number }) {
  const info = FLAVORS[flavor];
  return (
    <svg width={size} height={size} viewBox="0 0 28 28" fill="none" aria-hidden="true">
      <circle cx="14" cy="14" r="10.5" fill={info.color} stroke="#3A241E" strokeWidth="1.6" />
      <ellipse cx="14" cy="21" rx="9" ry="3.2" fill={info.secondaryColor} stroke="#3A241E" strokeWidth="1.4" />
      <circle cx="10.5" cy="10" r="2.8" fill="#FFFFFF" fillOpacity="0.6" />
    </svg>
  );
}

export function ObjectiveIcon({ obj, size = 22 }: { obj: LevelObjective; size?: number }) {
  if (obj.type === 'COLLECT_FLAVOR' && obj.flavor) {
    return <MiniScoopSvg flavor={obj.flavor} size={size} />;
  }
  if (obj.type === 'CLEAR_ICE') {
    return (
      <svg width={size} height={size} viewBox="0 0 24 24" fill="none" aria-hidden="true">
        <rect x="3" y="4" width="18" height="16" rx="4" fill="#B2E2F8" stroke="#2D6A8F" strokeWidth="1.8" />
        <path d="M7 9 L12 14 M13 8 L16 11" stroke="#FFFFFF" strokeWidth="1.8" strokeLinecap="round" />
      </svg>
    );
  }
  if (obj.type === 'CLEAR_FROZEN') {
    return (
      <svg width={size} height={size} viewBox="0 0 24 24" fill="none" aria-hidden="true">
        <polygon points="12,2 20,8 20,16 12,22 4,16 4,8" fill="#D4F2FF" stroke="#2D6A8F" strokeWidth="1.7" />
        <circle cx="12" cy="12" r="4" fill="#F48CA4" />
      </svg>
    );
  }
  if (obj.type === 'CLEAR_WAFFLE') {
    return (
      <svg width={size} height={size} viewBox="0 0 24 24" fill="none" aria-hidden="true">
        <rect x="3" y="3" width="18" height="18" rx="3" fill="#D99E60" stroke="#6E4117" strokeWidth="1.7" />
        <path d="M9 3 V21 M15 3 V21 M3 9 H21 M3 15 H21" stroke="#8C5320" strokeWidth="1.5" />
      </svg>
    );
  }
  if (obj.type === 'CLEAR_BARRIER') {
    return (
      <svg width={size} height={size} viewBox="0 0 24 24" fill="none" aria-hidden="true">
        <rect x="3" y="4" width="18" height="16" rx="3" fill="#593122" stroke="#2E160D" strokeWidth="1.7" />
        <path d="M12 4 V20 M3 12 H21" stroke="#8C5942" strokeWidth="1.5" />
      </svg>
    );
  }
  if (obj.type === 'CLEAR_CARAMEL') {
    return (
      <svg width={size} height={size} viewBox="0 0 24 24" fill="none" aria-hidden="true">
        <circle cx="12" cy="12" r="8.5" fill="none" stroke="#D8964D" strokeWidth="3.5" />
        <circle cx="12" cy="12" r="4" fill="#FFE6BC" />
      </svg>
    );
  }
  if (obj.type === 'CLEAR_LOCKED') {
    return (
      <svg width={size} height={size} viewBox="0 0 24 24" fill="none" aria-hidden="true">
        <rect x="5" y="10" width="14" height="11" rx="2.5" fill="#C99642" stroke="#5E4014" strokeWidth="1.7" />
        <path d="M8 10 V7 A4 4 0 0 1 16 7 V10" stroke="#5E4014" strokeWidth="1.9" fill="none" />
      </svg>
    );
  }
  if (obj.type === 'COLLECT_RAINBOW' || obj.type === 'COLLECT_SPECIAL') {
    return (
      <svg width={size} height={size} viewBox="0 0 24 24" fill="none" aria-hidden="true">
        <path d="M12 2 L14.8 8.8 L22 9.4 L16.5 14 L18.2 21 L12 17.2 L5.8 21 L7.5 14 L2 9.4 L9.2 8.8 Z" fill="#FFB703" stroke="#6E4600" strokeWidth="1.4" />
      </svg>
    );
  }
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" fill="none" aria-hidden="true">
      <circle cx="12" cy="12" r="8.5" fill="#FFE066" stroke="#8A5A00" strokeWidth="1.6" />
      <path d="M12 7.5 L13.4 10.6 L16.8 11 L14.2 13.3 L15 16.5 L12 14.8 L9 16.5 L9.8 13.3 L7.2 11 L10.6 10.6 Z" fill="#FFFDF5" />
    </svg>
  );
}

export function StarSvg({ filled, size = 20, className = '' }: { filled: boolean; size?: number; className?: string }) {
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" fill="none" className={className} aria-hidden="true">
      <path
        d="M12 2.4 L14.95 8.4 L21.55 9.35 L16.78 14 L17.9 20.56 L12 17.46 L6.1 20.56 L7.22 14 L2.45 9.35 L9.05 8.4 Z"
        fill={filled ? '#FFB703' : '#EADED8'}
        stroke={filled ? '#9C6600' : '#BFAEA6'}
        strokeWidth="1.5"
        strokeLinejoin="round"
      />
    </svg>
  );
}
