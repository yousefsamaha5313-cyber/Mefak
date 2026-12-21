import React from 'react';

interface ItemVisualProps {
  icon: string;
  color: string;
  size?: number;
}

/**
 * Custom crisp SVG product illustrations for "اطلب ده", "قهوة المعلم", and Inventory.
 * Zero external image dependencies, razor-sharp on Android retina screens.
 */
export function ItemVisual({ icon, color, size = 48 }: ItemVisualProps) {
  const renderGlyph = () => {
    switch (icon) {
      case 'coffee':
        return (
          <g>
            <ellipse cx="24" cy="36" rx="13" ry="3" fill="rgba(0,0,0,0.3)" />
            <path d="M13 18h18l-2 15a4 4 0 0 1-4 3h-6a4 4 0 0 1-4-3l-2-15z" fill="#fef3c7" stroke="#78350f" strokeWidth="1.8" />
            <path d="M31 21h3.5a3.5 3.5 0 0 1 0 7H30" fill="none" stroke="#fef3c7" strokeWidth="2.5" strokeLinecap="round" />
            <ellipse cx="22" cy="19.5" rx="8.5" ry="2.6" fill="#451a03" />
            <path d="M19 13c0-2 2-2.5 2-4.5M25 13c0-2 2-2.5 2-4.5" stroke="#fde68a" strokeWidth="1.6" strokeLinecap="round" opacity="0.85" />
          </g>
        );
      case 'tea':
        return (
          <g>
            <path d="M15 13h18l-2.2 22a3 3 0 0 1-3 2.7h-7.6a3 3 0 0 1-3-2.7L15 13z" fill="#e0f2fe" fillOpacity="0.35" stroke="#e2e8f0" strokeWidth="1.6" />
            <path d="M16.2 19h15.6l-1.5 15a2 2 0 0 1-2 1.8h-8.6a2 2 0 0 1-2-1.8L16.2 19z" fill="#b45309" />
            <path d="M16.5 19h15" stroke="#fde68a" strokeWidth="1.4" />
            <path d="M27 11l3 14" stroke="#4ade80" strokeWidth="2" strokeLinecap="round" />
          </g>
        );
      case 'sahlab':
        return (
          <g>
            <path d="M13 18h20l-2 15a4 4 0 0 1-4 3h-8a4 4 0 0 1-4-3l-2-15z" fill="#fef9c3" stroke="#b45309" strokeWidth="1.6" />
            <ellipse cx="23" cy="18.5" rx="9.5" ry="3" fill="#fffbeb" />
            <circle cx="19" cy="18" r="1.2" fill="#92400e" />
            <circle cx="24" cy="17.5" r="1.3" fill="#78350f" />
            <circle cx="27.5" cy="19" r="1.1" fill="#b45309" />
          </g>
        );
      case 'water':
      case 'juice':
        return (
          <g>
            <rect x="19" y="7" width="10" height="4" rx="1.5" fill={icon === 'water' ? '#0284c7' : '#881337'} />
            <path d="M18 11h12l2 5v18a4 4 0 0 1-4 4H20a4 4 0 0 1-4-4V16l2-5z" fill={icon === 'water' ? '#38bdf8' : '#e11d48'} stroke="#f8fafc" strokeWidth="1.5" />
            <rect x="16.5" y="21" width="15" height="8" fill="rgba(255,255,255,0.28)" />
          </g>
        );
      case 'screwdriver':
        return (
          <g transform="rotate(-35 24 24)">
            <rect x="21.5" y="7" width="5" height="19" rx="1" fill="#cbd5e1" stroke="#334155" strokeWidth="1" />
            <polygon points="21.5,7 26.5,7 25,4 23,4" fill="#e2e8f0" />
            <rect x="18" y="25" width="12" height="17" rx="4" fill="#eab308" stroke="#1e293b" strokeWidth="1.5" />
            <rect x="21" y="28" width="6" height="11" rx="2" fill="#1f2937" />
          </g>
        );
      case 'pliers':
      case 'tweezers':
        return (
          <g>
            <path d="M15 37L22 18L20 10L24 8L28 10L26 18L33 37" fill="none" stroke="#94a3b8" strokeWidth="3.5" strokeLinecap="round" strokeLinejoin="round" />
            <path d="M15 37l4-10" stroke="#ef4444" strokeWidth="4.5" strokeLinecap="round" />
            <path d="M33 37l-4-10" stroke="#ef4444" strokeWidth="4.5" strokeLinecap="round" />
            <circle cx="24" cy="20" r="3" fill="#e2e8f0" stroke="#334155" strokeWidth="1.4" />
          </g>
        );
      case 'multimeter':
        return (
          <g>
            <rect x="13" y="8" width="22" height="32" rx="4" fill="#f59e0b" stroke="#78350f" strokeWidth="1.8" />
            <rect x="16" y="12" width="16" height="9" rx="1.5" fill="#bbf7d0" stroke="#14532d" strokeWidth="1.2" />
            <text x="24" y="19" textAnchor="middle" fontSize="6" fontWeight="bold" fill="#064e3b" fontFamily="monospace">6.1V</text>
            <circle cx="24" cy="30" r="6" fill="#1e293b" stroke="#cbd5e1" strokeWidth="1.2" />
            <line x1="24" y1="30" x2="27" y2="26" stroke="#fbbf24" strokeWidth="2" strokeLinecap="round" />
          </g>
        );
      case 'soldering':
        return (
          <g transform="rotate(35 24 24)">
            <rect x="20" y="24" width="8" height="17" rx="3" fill="#ea580c" stroke="#1e293b" strokeWidth="1.4" />
            <rect x="22" y="11" width="4" height="14" fill="#94a3b8" />
            <polygon points="22,11 26,11 24,5" fill="#f8fafc" />
            <circle cx="24" cy="5" r="2.5" fill="#fb923c" opacity="0.7" />
          </g>
        );
      case 'capacitor':
        return (
          <g>
            <line x1="20" y1="31" x2="20" y2="41" stroke="#cbd5e1" strokeWidth="2.5" strokeLinecap="round" />
            <line x1="28" y1="31" x2="28" y2="41" stroke="#cbd5e1" strokeWidth="2.5" strokeLinecap="round" />
            <rect x="15" y="10" width="18" height="22" rx="3" fill="#2563eb" stroke="#1e3a8a" strokeWidth="1.5" />
            <rect x="27" y="10" width="4" height="22" fill="#93c5fd" opacity="0.75" />
            <ellipse cx="24" cy="11" rx="8.5" ry="2.5" fill="#cbd5e1" />
          </g>
        );
      case 'screws':
        return (
          <g>
            {[15, 24, 33].map((x) => (
              <g key={x}>
                <rect x={x - 1.5} y="19" width="3" height="16" rx="1" fill="#cbd5e1" />
                <ellipse cx={x} cy="17" rx="4.5" ry="3.2" fill="#e2e8f0" stroke="#475569" strokeWidth="1.2" />
                <line x1={x - 2.5} y1="17" x2={x + 2.5} y2="17" stroke="#334155" strokeWidth="1.2" />
              </g>
            ))}
          </g>
        );
      case 'sofa':
      case 'chair':
        return (
          <g>
            <rect x="9" y="16" width="30" height="14" rx="4" fill="#fef3c7" fillOpacity="0.2" stroke="#f8fafc" strokeWidth="1.6" />
            <rect x="11" y="23" width="26" height="9" rx="2.5" fill="#f8fafc" fillOpacity="0.88" />
            <rect x="7" y="20" width="5" height="13" rx="2" fill="#e2e8f0" />
            <rect x="36" y="20" width="5" height="13" rx="2" fill="#e2e8f0" />
            <line x1="12" y1="33" x2="12" y2="38" stroke="#fef3c7" strokeWidth="2.5" />
            <line x1="36" y1="33" x2="36" y2="38" stroke="#fef3c7" strokeWidth="2.5" />
          </g>
        );
      case 'bed':
        return (
          <g>
            <rect x="8" y="24" width="32" height="11" rx="2" fill="#fef3c7" stroke="#78350f" strokeWidth="1.6" />
            <rect x="8" y="16" width="6" height="19" rx="2" fill="#78350f" />
            <rect x="15" y="19" width="9" height="5" rx="2" fill="#ffffff" />
            <rect x="24" y="22" width="15" height="9" rx="2" fill="#1d4ed8" />
          </g>
        );
      case 'lamp':
        return (
          <g>
            <polygon points="15,10 33,10 37,23 11,23" fill="#fef08a" stroke="#b45309" strokeWidth="1.5" />
            <line x1="24" y1="23" x2="24" y2="37" stroke="#cbd5e1" strokeWidth="2.8" />
            <ellipse cx="24" cy="38" rx="9" ry="2.5" fill="#475569" />
          </g>
        );
      case 'cabinet':
      case 'shelf':
      case 'toolbox':
      case 'table':
        return (
          <g>
            <rect x="10" y="12" width="28" height="26" rx="2.5" fill="#fef3c7" fillOpacity="0.22" stroke="#f8fafc" strokeWidth="1.8" />
            <line x1="10" y1="22" x2="38" y2="22" stroke="#f8fafc" strokeWidth="1.5" />
            <line x1="24" y1="12" x2="24" y2="38" stroke="#f8fafc" strokeWidth="1.5" />
            <circle cx="20" cy="29" r="1.6" fill="#fbbf24" />
            <circle cx="28" cy="29" r="1.6" fill="#fbbf24" />
          </g>
        );
      case 'rug':
      case 'art':
        return (
          <g>
            <rect x="8" y="12" width="32" height="24" rx="2" fill="#991b1b" stroke="#fbbf24" strokeWidth="2" />
            <polygon points="24,15 34,24 24,33 14,24" fill="#d97706" stroke="#fef3c7" strokeWidth="1.3" />
            <circle cx="24" cy="24" r="3" fill="#fef3c7" />
          </g>
        );
      case 'plant':
        return (
          <g>
            <polygon points="16,25 32,25 29,39 19,39" fill="#c2410c" stroke="#7c2d12" strokeWidth="1.4" />
            <path d="M24 25c-8-4-10-12-2-15 2 5 2 10 2 15zm0 0c8-4 10-12 2-15-2 5-2 10-2 15z" fill="#22c55e" stroke="#14532d" strokeWidth="1.2" />
          </g>
        );
      case 'egg':
        return (
          <g>
            <ellipse cx="19" cy="27" rx="7" ry="9" fill="#fef3c7" stroke="#d97706" strokeWidth="1.4" />
            <ellipse cx="29" cy="23" rx="7" ry="9" fill="#fffbeb" stroke="#d97706" strokeWidth="1.4" />
          </g>
        );
      case 'beans':
        return (
          <g>
            <ellipse cx="24" cy="30" rx="13" ry="8" fill="#78350f" stroke="#fbbf24" strokeWidth="1.5" />
            <ellipse cx="24" cy="26" rx="12" ry="4" fill="#92400e" />
            <circle cx="19" cy="25" r="2" fill="#d97706" />
            <circle cx="25" cy="26" r="2.2" fill="#facc15" />
            <circle cx="29" cy="24.5" r="1.8" fill="#d97706" />
          </g>
        );
      case 'tomato':
      case 'mango':
        return (
          <g>
            <circle cx="24" cy="26" r="12" fill={icon === 'mango' ? '#f59e0b' : '#dc2626'} stroke="#7f1d1d" strokeWidth="1.4" />
            <path d="M24 14l-4-4m4 4l4-4m-4 4v-6" stroke="#22c55e" strokeWidth="2.4" strokeLinecap="round" />
          </g>
        );
      case 'cheese':
        return (
          <g>
            <polygon points="10,33 38,33 34,15 10,24" fill="#fef9c3" stroke="#ca8a04" strokeWidth="1.5" />
            <circle cx="18" cy="28" r="2" fill="#fde047" />
            <circle cx="28" cy="25" r="2.5" fill="#fde047" />
          </g>
        );
      case 'bread':
        return (
          <g>
            <ellipse cx="24" cy="25" rx="15" ry="10" fill="#d97706" stroke="#78350f" strokeWidth="1.6" />
            <path d="M15 23q9-4 18 0M17 28q7-3 14 0" stroke="#fef3c7" strokeWidth="1.4" fill="none" />
          </g>
        );
      case 'chicken':
      case 'meat':
        return (
          <g>
            <ellipse cx="22" cy="25" rx="11" ry="8" fill={icon === 'meat' ? '#b91c1c' : '#f97316'} stroke="#7c2d12" strokeWidth="1.6" />
            <rect x="30" y="22" width="9" height="5" rx="2" fill="#f8fafc" />
            <circle cx="38" cy="21" r="2.5" fill="#f8fafc" />
            <circle cx="38" cy="27" r="2.5" fill="#f8fafc" />
          </g>
        );
      case 'medkit':
        return (
          <g>
            <rect x="9" y="14" width="30" height="23" rx="4" fill="#ffffff" stroke="#b91c1c" strokeWidth="2" />
            <rect x="19" y="9" width="10" height="5" rx="1.5" fill="none" stroke="#b91c1c" strokeWidth="2" />
            <path d="M24 19v13M17.5 25.5h13" stroke="#ef4444" strokeWidth="4" strokeLinecap="round" />
          </g>
        );
      case 'cleaner':
      case 'oil':
        return (
          <g>
            <rect x="19" y="8" width="10" height="6" rx="1.5" fill="#f8fafc" />
            <path d="M16 14h16l3 6v15a3 3 0 0 1-3 3H16a3 3 0 0 1-3-3V20l3-6z" fill={icon === 'oil' ? '#eab308' : '#06b6d4'} stroke="#f8fafc" strokeWidth="1.4" />
            <rect x="17" y="22" width="14" height="9" rx="1.5" fill="rgba(255,255,255,0.35)" />
          </g>
        );
      default:
        return (
          <g>
            <circle cx="24" cy="24" r="12" fill="rgba(255,255,255,0.25)" stroke="#fef3c7" strokeWidth="1.6" />
            <circle cx="24" cy="24" r="5" fill="#fef3c7" />
          </g>
        );
    }
  };

  return (
    <div
      className="rounded-xl flex items-center justify-center shrink-0 border border-white/15 shadow-inner"
      style={{ width: size, height: size, backgroundColor: color }}
    >
      <svg viewBox="0 0 48 48" width={size * 0.88} height={size * 0.88} aria-hidden="true">
        {renderGlyph()}
      </svg>
    </div>
  );
}
