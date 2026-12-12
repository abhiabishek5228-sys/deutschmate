import { resolveAvatarOption } from '../lib/avatars';

interface UserAvatarBadgeProps {
  avatarId?: string | null;
  userName?: string;
  size?: 'sm' | 'md' | 'lg' | 'xl';
  className?: string;
}

const SIZE_CLASSES: Record<'sm' | 'md' | 'lg' | 'xl', string> = {
  sm: 'w-8 h-8 rounded-full',
  md: 'w-10 h-10 rounded-full',
  lg: 'w-14 h-14 rounded-2xl',
  xl: 'w-16 h-16 rounded-2xl',
};

function renderAvatarArtwork(id: string, initial: string) {
  switch (id) {
    case 'dm_brandenburg':
      return (
        <svg viewBox="0 0 48 48" className="w-full h-full" aria-hidden="true">
          <rect x="8" y="34" width="32" height="3.5" rx="1.5" fill="#E0F2FE" />
          <rect x="11" y="20" width="3" height="14" rx="1" fill="#FFFFFF" />
          <rect x="17" y="20" width="3" height="14" rx="1" fill="#FFFFFF" />
          <rect x="22.5" y="20" width="3" height="14" rx="1" fill="#FFFFFF" />
          <rect x="28" y="20" width="3" height="14" rx="1" fill="#FFFFFF" />
          <rect x="34" y="20" width="3" height="14" rx="1" fill="#FFFFFF" />
          <rect x="9" y="16" width="30" height="4" rx="1.5" fill="#BAE6FD" />
          <path d="M18 16 L24 9 L30 16 Z" fill="#FCD34D" />
          <circle cx="24" cy="10" r="2" fill="#FEF08A" />
        </svg>
      );
    case 'dm_owl':
      return (
        <svg viewBox="0 0 48 48" className="w-full h-full" aria-hidden="true">
          <path d="M12 18 C12 11 36 11 36 18 L34 35 C34 39 14 39 14 35 Z" fill="#E0E7FF" opacity="0.95" />
          <path d="M13 15 L17 10 L21 15 M27 15 L31 10 L35 15" fill="#C4B5FD" />
          <circle cx="19" cy="22" r="5" fill="#FFFFFF" stroke="#4338CA" strokeWidth="1.5" />
          <circle cx="29" cy="22" r="5" fill="#FFFFFF" stroke="#4338CA" strokeWidth="1.5" />
          <circle cx="19" cy="22" r="2.2" fill="#0F172A" />
          <circle cx="29" cy="22" r="2.2" fill="#0F172A" />
          <path d="M22 26 L26 26 L24 30 Z" fill="#F59E0B" />
          <path d="M18 33 Q24 36 30 33" fill="none" stroke="#6366F1" strokeWidth="2" strokeLinecap="round" />
        </svg>
      );
    case 'dm_eagle':
      return (
        <svg viewBox="0 0 48 48" className="w-full h-full" aria-hidden="true">
          <path d="M24 10 L35 16 L33 30 C32 35 24 39 24 39 C24 39 16 35 15 30 L13 16 Z" fill="#1E293B" stroke="#FBBF24" strokeWidth="2" />
          <path d="M16 20 L24 15 L32 20 L29 25 L24 22 L19 25 Z" fill="#FBBF24" />
          <circle cx="24" cy="28" r="3" fill="#60A5FA" />
        </svg>
      );
    case 'dm_compass':
      return (
        <svg viewBox="0 0 48 48" className="w-full h-full" aria-hidden="true">
          <circle cx="24" cy="24" r="14" fill="none" stroke="#A7F3D0" strokeWidth="2.4" />
          <circle cx="24" cy="24" r="10.5" fill="none" stroke="#38BDF8" strokeWidth="1" strokeDasharray="2 2" />
          <path d="M24 12 L28 24 L24 36 L20 24 Z" fill="#FFFFFF" />
          <path d="M24 12 L28 24 L20 24 Z" fill="#34D399" />
          <circle cx="24" cy="24" r="2.2" fill="#0F172A" />
        </svg>
      );
    case 'dm_scholar':
      return (
        <svg viewBox="0 0 48 48" className="w-full h-full" aria-hidden="true">
          <path d="M11 16 C16 14 21 15 24 18 C27 15 32 14 37 16 L37 33 C32 31 27 32 24 35 C21 32 16 31 11 33 Z" fill="#F5F3FF" />
          <line x1="24" y1="18" x2="24" y2="35" stroke="#6D28D9" strokeWidth="2" />
          <path d="M33 9 L34.5 12.5 L38 14 L34.5 15.5 L33 19 L31.5 15.5 L28 14 L31.5 12.5 Z" fill="#FCD34D" />
        </svg>
      );
    case 'dm_cafe':
      return (
        <svg viewBox="0 0 48 48" className="w-full h-full" aria-hidden="true">
          <path d="M14 21 H31 V30 C31 34 27 37 22.5 37 C18 37 14 34 14 30 Z" fill="#FEF3C7" />
          <path d="M31 23 H34 C36 23 37 24.5 37 26.5 C37 28.5 36 30 34 30 H31" fill="none" stroke="#FEF3C7" strokeWidth="2.4" />
          <path d="M18 16 C18 13.5 20 13.5 20 11 M23 16 C23 13.5 25 13.5 25 11 M28 16 C28 13.5 30 13.5 30 11" fill="none" stroke="#FCD34D" strokeWidth="1.8" strokeLinecap="round" />
        </svg>
      );
    case 'dm_alps':
      return (
        <svg viewBox="0 0 48 48" className="w-full h-full" aria-hidden="true">
          <circle cx="34" cy="14" r="4" fill="#FDE68A" />
          <path d="M8 36 L20 17 L29 29 L33 23 L41 36 Z" fill="#E0F2FE" />
          <path d="M16 23 L20 17 L24 23 L21 21 L19 23 Z" fill="#FFFFFF" />
          <path d="M8 36 L20 17 L26 26 L20 36 Z" fill="#38BDF8" opacity="0.45" />
        </svg>
      );
    case 'dm_rocket':
      return (
        <svg viewBox="0 0 48 48" className="w-full h-full" aria-hidden="true">
          <path d="M24 9 C30 14 32 22 30 30 L18 30 C16 22 18 14 24 9 Z" fill="#F8FAFC" />
          <circle cx="24" cy="20" r="3.2" fill="#2563EB" />
          <path d="M18 26 L13 32 L18 31 Z M30 26 L35 32 L30 31 Z" fill="#F472B6" />
          <path d="M21 31 L24 39 L27 31 Z" fill="#FBBF24" />
        </svg>
      );
    case 'dm_fox':
      return (
        <svg viewBox="0 0 48 48" className="w-full h-full" aria-hidden="true">
          <path d="M12 14 L20 20 L28 20 L36 14 L34 29 L24 37 L14 29 Z" fill="#FB923C" />
          <path d="M14 29 L20 25 L24 37 Z M34 29 L28 25 L24 37 Z" fill="#FFF7ED" />
          <circle cx="19" cy="24" r="1.8" fill="#0F172A" />
          <circle cx="29" cy="24" r="1.8" fill="#0F172A" />
          <circle cx="24" cy="30" r="2" fill="#0F172A" />
        </svg>
      );
    case 'dm_initial':
    default:
      return (
        <span className="font-extrabold text-white tracking-tight select-none leading-none text-base sm:text-lg">
          {initial}
        </span>
      );
  }
}

export function UserAvatarBadge({
  avatarId,
  userName = 'Learner',
  size = 'md',
  className = '',
}: UserAvatarBadgeProps) {
  const option = resolveAvatarOption(avatarId);
  const initial = (userName.trim().charAt(0) || 'D').toUpperCase();

  return (
    <div
      className={`${SIZE_CLASSES[size]} flex items-center justify-center shrink-0 overflow-hidden shadow-sm border border-white/25 ${className}`}
      style={{ background: option.bgGradient }}
      aria-label={`${userName} avatar (${option.label})`}
      title={option.label}
    >
      {renderAvatarArtwork(option.id, initial)}
    </div>
  );
}
