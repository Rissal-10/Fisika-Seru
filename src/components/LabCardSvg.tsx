import React from 'react';
import { ModuleId } from '../types/lab';

export function LabCardSvg({ moduleId }: { moduleId: ModuleId }) {
  switch (moduleId) {
    case 'rangkaian-listrik':
      return (
        <svg viewBox="0 0 400 300" className="aspect-[4/3] h-full w-full bg-[#152842]" aria-hidden="true">
          <defs>
            <linearGradient id="elec-wall" x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stopColor="#1B3457" />
              <stop offset="100%" stopColor="#12233B" />
            </linearGradient>
            <linearGradient id="elec-desk" x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stopColor="#C98A4B" />
              <stop offset="100%" stopColor="#9A622D" />
            </linearGradient>
            <radialGradient id="bulb-halo" cx="50%" cy="50%" r="50%">
              <stop offset="0%" stopColor="#FFE18D" stopOpacity="0.85" />
              <stop offset="45%" stopColor="#FFC24F" stopOpacity="0.32" />
              <stop offset="100%" stopColor="#FFC24F" stopOpacity="0" />
            </radialGradient>
          </defs>

          {/* Classroom evening backdrop & subtle chalkboard */}
          <rect width="400" height="300" fill="url(#elec-wall)" />
          <rect x="28" y="22" width="132" height="84" rx="6" fill="#17383B" stroke="#8C592C" strokeWidth="4" />
          <path d="M46 52 H88 M68 38 V66 M106 46 H138 M106 62 H138" stroke="#F5EAD8" strokeOpacity="0.35" strokeWidth="2.5" strokeLinecap="round" />
          <circle cx="332" cy="48" r="22" fill="#23436E" opacity="0.55" />

          {/* Wooden physics workbench */}
          <polygon points="0,208 400,208 400,300 0,300" fill="url(#elec-desk)" />
          <line x1="0" y1="208" x2="400" y2="208" stroke="#6E411A" strokeWidth="4" />
          <line x1="22" y1="242" x2="155" y2="242" stroke="#8A5222" strokeWidth="2" opacity="0.45" />
          <line x1="230" y1="264" x2="380" y2="264" stroke="#8A5222" strokeWidth="2" opacity="0.45" />

          {/* Wooden breadboard base */}
          <rect x="52" y="182" width="296" height="44" rx="8" fill="#E8C794" stroke="#6E411A" strokeWidth="3" />
          <rect x="58" y="222" width="284" height="10" rx="3" fill="#B8834B" />

          {/* Glowing copper wires */}
          <path
            d="M106 144 V88 H302 V186"
            fill="none"
            stroke="#E07B39"
            strokeWidth="6"
            strokeLinecap="round"
            strokeLinejoin="round"
          />
          <path
            d="M106 144 V88 H302 V186"
            fill="none"
            stroke="#FFC24F"
            strokeWidth="2.5"
            strokeDasharray="8 7"
            strokeLinecap="round"
            strokeLinejoin="round"
          />
          <path d="M106 188 H302" fill="none" stroke="#2E9B6B" strokeWidth="5.5" strokeLinecap="round" />

          {/* Realistic 1.5V Battery cell */}
          <rect x="82" y="122" width="48" height="68" rx="8" fill="#D94F3D" stroke="#152842" strokeWidth="3" />
          <rect x="82" y="122" width="48" height="22" rx="6" fill="#FFC24F" stroke="#152842" strokeWidth="3" />
          <rect x="97" y="112" width="18" height="11" rx="3" fill="#E2D3BC" stroke="#152842" strokeWidth="2.5" />
          <text x="106" y="168" textAnchor="middle" fill="#FFFBF2" fontSize="13" fontWeight="bold">1.5V</text>

          {/* Bulb 1 with warm halo */}
          <circle cx="186" cy="86" r="46" fill="url(#bulb-halo)" />
          <rect x="174" y="100" width="24" height="14" rx="3" fill="#94A3B8" stroke="#152842" strokeWidth="2.5" />
          <circle cx="186" cy="80" r="22" fill="#FFE694" fillOpacity="0.92" stroke="#FFFBF2" strokeWidth="2.5" />
          <path d="M179 96 L183 78 L189 78 L193 96" fill="none" stroke="#E05A47" strokeWidth="2.5" strokeLinecap="round" />

          {/* Bulb 2 with warm halo */}
          <circle cx="282" cy="86" r="46" fill="url(#bulb-halo)" />
          <rect x="270" y="100" width="24" height="14" rx="3" fill="#94A3B8" stroke="#152842" strokeWidth="2.5" />
          <circle cx="282" cy="80" r="22" fill="#FFE694" fillOpacity="0.92" stroke="#FFFBF2" strokeWidth="2.5" />
          <path d="M275 96 L279 78 L285 78 L289 96" fill="none" stroke="#E05A47" strokeWidth="2.5" strokeLinecap="round" />

          {/* Knife switch */}
          <rect x="178" y="170" width="56" height="20" rx="5" fill="#2E9B6B" stroke="#152842" strokeWidth="2.5" />
          <circle cx="188" cy="180" r="4.5" fill="#FFC24F" />
          <circle cx="224" cy="180" r="4.5" fill="#FFC24F" />
          <line x1="188" y1="180" x2="224" y2="180" stroke="#FFFBF2" strokeWidth="4" strokeLinecap="round" />
        </svg>
      );
    case 'sinar-cermin':
      return (
        <svg viewBox="0 0 400 300" className="aspect-[4/3] h-full w-full bg-[#152842]" aria-hidden="true">
          <defs>
            <linearGradient id="opt-wall" x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stopColor="#12243D" />
              <stop offset="100%" stopColor="#1B3558" />
            </linearGradient>
            <linearGradient id="opt-desk" x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stopColor="#C48447" />
              <stop offset="100%" stopColor="#8F5928" />
            </linearGradient>
            <radialGradient id="crystal-glow" cx="50%" cy="50%" r="50%">
              <stop offset="0%" stopColor="#4ADE80" stopOpacity="0.7" />
              <stop offset="100%" stopColor="#2E9B6B" stopOpacity="0" />
            </radialGradient>
            <linearGradient id="prism-glass" x1="0" y1="0" x2="1" y2="1">
              <stop offset="0%" stopColor="#BAE6FD" stopOpacity="0.65" />
              <stop offset="100%" stopColor="#38BDF8" stopOpacity="0.25" />
            </linearGradient>
          </defs>

          {/* Dark optical room backdrop */}
          <rect width="400" height="300" fill="url(#opt-wall)" />
          <g stroke="#2B7A9B" strokeOpacity="0.18" strokeWidth="1">
            <line x1="0" y1="56" x2="400" y2="56" />
            <line x1="0" y1="112" x2="400" y2="112" />
            <line x1="0" y1="168" x2="400" y2="168" />
            <line x1="80" y1="0" x2="80" y2="212" />
            <line x1="160" y1="0" x2="160" y2="212" />
            <line x1="240" y1="0" x2="240" y2="212" />
            <line x1="320" y1="0" x2="320" y2="212" />
          </g>

          {/* Wooden optical bench */}
          <rect x="0" y="212" width="400" height="88" fill="url(#opt-desk)" />
          <line x1="0" y1="212" x2="400" y2="212" stroke="#6E411A" strokeWidth="4" />

          {/* Light rays */}
          <line x1="94" y1="192" x2="196" y2="86" stroke="#FFE18D" strokeWidth="10" strokeOpacity="0.28" strokeLinecap="round" />
          <line x1="94" y1="192" x2="196" y2="86" stroke="#FFC24F" strokeWidth="4.5" strokeLinecap="round" />
          <line x1="196" y1="86" x2="330" y2="188" stroke="#FFE18D" strokeWidth="10" strokeOpacity="0.24" strokeLinecap="round" />
          <line x1="196" y1="86" x2="330" y2="188" stroke="#FFC24F" strokeWidth="4.5" strokeLinecap="round" />

          {/* Dispersion rainbow beams from prism */}
          <polygon points="274,146 374,116 374,126" fill="#EF4444" opacity="0.72" />
          <polygon points="274,146 374,128 374,138" fill="#FBBF24" opacity="0.72" />
          <polygon points="274,146 374,140 374,152" fill="#34D399" opacity="0.72" />
          <polygon points="274,146 374,154 374,166" fill="#38BDF8" opacity="0.72" />

          {/* Brass flashlight emitter on stand */}
          <rect x="42" y="196" width="48" height="24" rx="5" fill="#526785" stroke="#152842" strokeWidth="2.5" />
          <g transform="rotate(-44 74 196)">
            <rect x="38" y="182" width="54" height="24" rx="6" fill="#2B7A9B" stroke="#FFFBF2" strokeWidth="2.5" />
            <rect x="86" y="179" width="12" height="30" rx="3" fill="#FFC24F" stroke="#152842" strokeWidth="2" />
          </g>

          {/* Framed tilt mirror */}
          <line x1="196" y1="90" x2="196" y2="220" stroke="#64748B" strokeWidth="6" strokeLinecap="round" />
          <rect x="172" y="214" width="48" height="12" rx="4" fill="#334155" stroke="#152842" strokeWidth="2" />
          <g transform="rotate(36 196 86)">
            <rect x="150" y="79" width="92" height="12" rx="5" fill="#94A3B8" stroke="#152842" strokeWidth="2.5" />
            <rect x="154" y="81" width="84" height="5" rx="2" fill="#E0F2FE" />
          </g>

          {/* Triangular glass prism */}
          <polygon points="264,122 238,168 290,168" fill="url(#prism-glass)" stroke="#BAE6FD" strokeWidth="2.5" strokeLinejoin="round" />

          {/* Glowing emerald target crystal */}
          <circle cx="332" cy="188" r="34" fill="url(#crystal-glow)" />
          <rect x="314" y="212" width="36" height="12" rx="4" fill="#334155" stroke="#152842" strokeWidth="2" />
          <polygon points="332,162 352,188 332,214 312,188" fill="#2E9B6B" stroke="#A7F3D0" strokeWidth="2.5" />
          <polygon points="332,162 342,188 332,214 322,188" fill="#6EE7B7" opacity="0.45" />
        </svg>
      );
    default:
      return (
        <svg viewBox="0 0 400 300" className="aspect-[4/3] h-full w-full bg-[#FFFBF2]" aria-hidden="true">
          <rect x="20" y="20" width="360" height="260" rx="16" fill="#F5EAD8" stroke="#E2D3BC" strokeWidth="3" />
          <circle cx="200" cy="150" r="45" fill="#FFC24F" stroke="#1F3B60" strokeWidth="4" />
        </svg>
      );
  }
}
