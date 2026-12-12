import type { PictureHintSceneId } from '../lib/examUtils';

/**
 * Pure visual SVG illustrations for Listening (Hören) hints.
 * Strictly picture/iconography scenes — ZERO explanatory text, captions, or transcripts.
 */
export function ListeningPictureHint({ scene }: { scene: PictureHintSceneId }) {
  const renderScene = () => {
    switch (scene) {
      case 'supermarket_prices':
        return (
          <svg viewBox="0 0 320 140" className="w-full h-36 rounded-xl" role="img" aria-label="Supermarket fruit produce scene">
            <rect width="320" height="140" rx="14" fill="#FEF3C7" />
            <rect x="18" y="88" width="284" height="36" rx="8" fill="#B45309" />
            {/* Basket 1: Apple */}
            <rect x="28" y="42" width="76" height="52" rx="10" fill="#FFFBEB" stroke="#D97706" strokeWidth="2" />
            <circle cx="66" cy="64" r="14" fill="#DC2626" />
            <path d="M66 49 Q71 42 75 46" stroke="#16A34A" strokeWidth="3" fill="none" strokeLinecap="round" />
            {/* Basket 2: Strawberries */}
            <rect x="122" y="42" width="76" height="52" rx="10" fill="#FFFBEB" stroke="#D97706" strokeWidth="2" />
            <path d="M150 56 C150 48 170 48 170 56 C170 68 160 76 160 76 C160 76 150 68 150 56 Z" fill="#E11D48" />
            <path d="M155 50 L160 45 L165 50" stroke="#16A34A" strokeWidth="2.5" fill="none" />
            {/* Basket 3: Banana */}
            <rect x="216" y="42" width="76" height="52" rx="10" fill="#FFFBEB" stroke="#D97706" strokeWidth="2" />
            <path d="M236 68 Q254 80 272 56 Q258 68 236 68 Z" fill="#FACC15" stroke="#CA8A04" strokeWidth="2" />
          </svg>
        );
      case 'cafe_order':
        return (
          <svg viewBox="0 0 320 140" className="w-full h-36 rounded-xl" role="img" aria-label="Café coffee and roll scene">
            <rect width="320" height="140" rx="14" fill="#FDE68A" />
            <rect x="20" y="96" width="280" height="28" rx="8" fill="#78350F" />
            {/* Black Coffee Cup */}
            <ellipse cx="105" cy="96" rx="34" ry="8" fill="#E5E7EB" />
            <path d="M80 62 H130 L124 94 H86 Z" fill="#FFFFFF" stroke="#D1D5DB" strokeWidth="2" />
            <path d="M130 68 C142 68 142 84 127 84" fill="none" stroke="#FFFFFF" strokeWidth="4" />
            <ellipse cx="105" cy="64" rx="22" ry="5" fill="#451A03" />
            {/* Steam */}
            <path d="M96 52 Q92 42 98 34 M112 52 Q108 42 114 34" stroke="#92400E" strokeWidth="2" fill="none" opacity="0.6" strokeLinecap="round" />
            {/* Roll / Bread */}
            <ellipse cx="215" cy="84" rx="36" ry="18" fill="#D97706" />
            <path d="M190 80 Q215 72 240 80" stroke="#FEF08A" strokeWidth="4" fill="none" strokeLinecap="round" />
          </svg>
        );
      case 'family_livingroom':
        return (
          <svg viewBox="0 0 320 140" className="w-full h-36 rounded-xl" role="img" aria-label="Family gathering at home scene">
            <rect width="320" height="140" rx="14" fill="#DBEAFE" />
            <path d="M60 66 L160 22 L260 66 V122 H60 Z" fill="#FFFFFF" stroke="#2563EB" strokeWidth="3" />
            <rect x="142" y="82" width="36" height="40" rx="4" fill="#93C5FD" />
            <circle cx="104" cy="82" r="10" fill="#F59E0B" />
            <path d="M90 116 C90 100 118 100 118 116" fill="#2563EB" />
            <circle cx="216" cy="82" r="10" fill="#EF4444" />
            <path d="M202 116 C202 100 230 100 230 116" fill="#16A34A" />
          </svg>
        );
      case 'train_platform':
        return (
          <svg viewBox="0 0 320 140" className="w-full h-36 rounded-xl" role="img" aria-label="Train station platform scene">
            <rect width="320" height="140" rx="14" fill="#E2E8F0" />
            <rect x="0" y="102" width="320" height="38" fill="#475569" />
            {/* ICE Train */}
            <path d="M36 60 H220 C244 60 258 76 262 96 H36 Z" fill="#FFFFFF" stroke="#1E293B" strokeWidth="3" />
            <rect x="36" y="80" width="218" height="7" fill="#DC2626" />
            <rect x="54" y="66" width="24" height="11" rx="2" fill="#38BDF8" />
            <rect x="88" y="66" width="24" height="11" rx="2" fill="#38BDF8" />
            <rect x="122" y="66" width="24" height="11" rx="2" fill="#38BDF8" />
            <rect x="156" y="66" width="24" height="11" rx="2" fill="#38BDF8" />
            {/* Station clock */}
            <circle cx="278" cy="36" r="18" fill="#FFFFFF" stroke="#0F172A" strokeWidth="3" />
            <path d="M278 36 V25 M278 36 L286 42" stroke="#DC2626" strokeWidth="2.5" strokeLinecap="round" />
          </svg>
        );
      case 'store_closing':
        return (
          <svg viewBox="0 0 320 140" className="w-full h-36 rounded-xl" role="img" aria-label="Department store checkout scene">
            <rect width="320" height="140" rx="14" fill="#F3E8FF" />
            <rect x="52" y="42" width="120" height="76" rx="10" fill="#FFFFFF" stroke="#7C3AED" strokeWidth="3" />
            <rect x="70" y="60" width="36" height="58" fill="#DDD6FE" />
            <rect x="120" y="60" width="36" height="32" rx="4" fill="#C4B5FD" />
            {/* Shopping bag */}
            <rect x="206" y="54" width="54" height="60" rx="8" fill="#EF4444" />
            <path d="M218 54 C218 36 248 36 248 54" fill="none" stroke="#1F2937" strokeWidth="3" />
          </svg>
        );
      case 'airport_gate':
        return (
          <svg viewBox="0 0 320 140" className="w-full h-36 rounded-xl" role="img" aria-label="Airport departure gate scene">
            <rect width="320" height="140" rx="14" fill="#E0F2FE" />
            <path d="M30 112 H290" stroke="#64748B" strokeWidth="4" strokeDasharray="8 6" />
            {/* Airplane */}
            <path d="M72 72 L152 60 L212 36 L224 44 L176 74 L244 74 L256 62 L266 64 L254 84 L164 88 L120 104 L106 98 L130 82 L72 80 Z" fill="#0F172A" />
            <circle cx="192" cy="70" r="3" fill="#38BDF8" />
            <circle cx="176" cy="71" r="3" fill="#38BDF8" />
          </svg>
        );
      case 'clinic_calendar':
        return (
          <svg viewBox="0 0 320 140" className="w-full h-36 rounded-xl" role="img" aria-label="Medical clinic appointment calendar scene">
            <rect width="320" height="140" rx="14" fill="#ECFDF5" />
            {/* Medical Cross Card */}
            <rect x="44" y="34" width="94" height="72" rx="12" fill="#FFFFFF" stroke="#10B981" strokeWidth="3" />
            <rect x="85" y="48" width="12" height="44" rx="2" fill="#DC2626" />
            <rect x="69" y="64" width="44" height="12" rx="2" fill="#DC2626" />
            {/* Calendar */}
            <rect x="176" y="32" width="96" height="76" rx="10" fill="#FFFFFF" stroke="#0F172A" strokeWidth="2.5" />
            <rect x="176" y="32" width="96" height="22" rx="8" fill="#0F172A" />
            <circle cx="204" cy="76" r="8" fill="#10B981" />
            <rect x="228" y="68" width="26" height="16" rx="4" fill="#E2E8F0" />
          </svg>
        );
      case 'restaurant_water':
        return (
          <svg viewBox="0 0 320 140" className="w-full h-36 rounded-xl" role="img" aria-label="Restaurant table and water glass scene">
            <rect width="320" height="140" rx="14" fill="#EFF6FF" />
            <rect x="40" y="102" width="240" height="20" rx="6" fill="#94A3B8" />
            {/* Water glass */}
            <path d="M126 38 H194 L184 102 H136 Z" fill="#FFFFFF" stroke="#2563EB" strokeWidth="3" />
            <path d="M132 62 H188 L182 98 H138 Z" fill="#60A5FA" opacity="0.65" />
          </svg>
        );
      case 'classroom_floor':
        return (
          <svg viewBox="0 0 320 140" className="w-full h-36 rounded-xl" role="img" aria-label="Language school building floors scene">
            <rect width="320" height="140" rx="14" fill="#FEF2F2" />
            <rect x="70" y="20" width="180" height="104" rx="8" fill="#FFFFFF" stroke="#1E293B" strokeWidth="3" />
            <line x1="70" y1="54" x2="250" y2="54" stroke="#CBD5E1" strokeWidth="2" />
            <line x1="70" y1="88" x2="250" y2="88" stroke="#CBD5E1" strokeWidth="2" />
            <rect x="92" y="28" width="32" height="18" rx="3" fill="#FCA5A5" stroke="#DC2626" strokeWidth="2" />
            <rect x="144" y="28" width="32" height="18" rx="3" fill="#FCA5A5" stroke="#DC2626" strokeWidth="2" />
            <rect x="196" y="28" width="32" height="18" rx="3" fill="#FCA5A5" stroke="#DC2626" strokeWidth="2" />
            <rect x="144" y="96" width="32" height="28" fill="#64748B" />
          </svg>
        );
      case 'office_meeting':
        return (
          <svg viewBox="0 0 320 140" className="w-full h-36 rounded-xl" role="img" aria-label="Office workplace meeting scene">
            <rect width="320" height="140" rx="14" fill="#F1F5F9" />
            <rect x="78" y="22" width="164" height="66" rx="6" fill="#FFFFFF" stroke="#334155" strokeWidth="3" />
            <polyline points="96,70 130,52 162,62 212,38" fill="none" stroke="#DD0000" strokeWidth="4" strokeLinecap="round" strokeLinejoin="round" />
            <circle cx="96" cy="112" r="14" fill="#3B82F6" />
            <circle cx="160" cy="112" r="14" fill="#10B981" />
            <circle cx="224" cy="112" r="14" fill="#F59E0B" />
          </svg>
        );
      case 'weather_forecast':
        return (
          <svg viewBox="0 0 320 140" className="w-full h-36 rounded-xl" role="img" aria-label="Weather sun and rain clouds scene">
            <rect width="320" height="140" rx="14" fill="#E0F2FE" />
            <circle cx="110" cy="56" r="24" fill="#FACC15" />
            <path d="M132 82 C132 66 156 58 172 68 C184 56 212 64 212 84 C224 88 222 104 206 104 H138 C122 104 120 86 132 82 Z" fill="#FFFFFF" stroke="#64748B" strokeWidth="2.5" />
            <line x1="150" y1="112" x2="144" y2="124" stroke="#2563EB" strokeWidth="3" strokeLinecap="round" />
            <line x1="176" y1="112" x2="170" y2="124" stroke="#2563EB" strokeWidth="3" strokeLinecap="round" />
            <line x1="202" y1="112" x2="196" y2="124" stroke="#2563EB" strokeWidth="3" strokeLinecap="round" />
          </svg>
        );
      case 'pharmacy_medicine':
        return (
          <svg viewBox="0 0 320 140" className="w-full h-36 rounded-xl" role="img" aria-label="Pharmacy bottle and pills scene">
            <rect width="320" height="140" rx="14" fill="#ECFDF5" />
            <rect x="90" y="42" width="54" height="68" rx="8" fill="#FFFFFF" stroke="#059669" strokeWidth="3" />
            <rect x="98" y="28" width="38" height="14" rx="4" fill="#059669" />
            <rect x="112" y="58" width="10" height="34" fill="#DC2626" />
            <rect x="100" y="70" width="34" height="10" fill="#DC2626" />
            <ellipse cx="204" cy="84" rx="22" ry="11" fill="#F59E0B" transform="rotate(-20 204 84)" />
            <ellipse cx="228" cy="100" rx="20" ry="10" fill="#3B82F6" transform="rotate(15 228 100)" />
          </svg>
        );
      case 'university_lecture':
        return (
          <svg viewBox="0 0 320 140" className="w-full h-36 rounded-xl" role="img" aria-label="University lecture hall podium scene">
            <rect width="320" height="140" rx="14" fill="#EEF2FF" />
            <rect x="54" y="24" width="212" height="58" rx="6" fill="#1E293B" />
            <path d="M90 48 H230 M90 62 H190" stroke="#94A3B8" strokeWidth="4" strokeLinecap="round" />
            <rect x="132" y="88" width="56" height="40" rx="6" fill="#7C3AED" />
            <circle cx="160" cy="76" r="10" fill="#FDBA74" />
          </svg>
        );
      case 'city_cycling':
        return (
          <svg viewBox="0 0 320 140" className="w-full h-36 rounded-xl" role="img" aria-label="City bicycle lane scene">
            <rect width="320" height="140" rx="14" fill="#F0FDF4" />
            <rect x="0" y="106" width="320" height="34" fill="#16A34A" opacity="0.25" />
            <circle cx="106" cy="92" r="22" fill="none" stroke="#0F172A" strokeWidth="4" />
            <circle cx="212" cy="92" r="22" fill="none" stroke="#0F172A" strokeWidth="4" />
            <polyline points="106,92 146,62 192,62 212,92" fill="none" stroke="#DC2626" strokeWidth="4" strokeLinejoin="round" />
            <line x1="146" y1="62" x2="156" y2="92" stroke="#DC2626" strokeWidth="4" />
          </svg>
        );
      case 'conference_stage':
      default:
        return (
          <svg viewBox="0 0 320 140" className="w-full h-36 rounded-xl" role="img" aria-label="Academic symposium and microphone scene">
            <rect width="320" height="140" rx="14" fill="#18181B" />
            <rect x="44" y="96" width="232" height="24" rx="6" fill="#3F3F46" />
            <circle cx="160" cy="54" r="14" fill="#E4E4E7" />
            <rect x="155" y="68" width="10" height="28" fill="#A1A1AA" />
            <circle cx="90" cy="70" r="18" fill="#7C3AED" opacity="0.5" />
            <circle cx="230" cy="70" r="18" fill="#FF1744" opacity="0.5" />
          </svg>
        );
    }
  };

  return (
    <div className="p-3 rounded-2xl bg-[#F1F3F4] dark:bg-[#131314] border border-slate-200 dark:border-[#39393A] flex flex-col items-center">
      {renderScene()}
    </div>
  );
}
