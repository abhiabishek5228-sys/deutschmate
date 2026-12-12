interface BrandLogoProps {
  size?: 'sm' | 'md' | 'lg';
  className?: string;
}

const SIZE_MAP = {
  sm: 'w-8 h-8',
  md: 'w-10 h-10',
  lg: 'w-12 h-12',
} as const;

export function BrandLogo({ size = 'md', className = '' }: BrandLogoProps) {
  return (
    <img
      src="/assets/deutschmate-logo.png"
      alt="DeutschMate Logo"
      className={`${SIZE_MAP[size]} rounded-xl object-cover shrink-0 select-none shadow-xs ${className}`}
    />
  );
}
