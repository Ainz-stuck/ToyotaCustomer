import type { ReactNode, SVGProps } from 'react';

type IconProps = SVGProps<SVGSVGElement>;

function Svg({ children, className = '', ...props }: IconProps) {
  return (
    <svg
      width="18"
      height="18"
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth={1.35}
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
      className={className}
      {...props}
    >
      {children}
    </svg>
  );
}

export const IconArrowUpRight = (p: IconProps) => (
  <Svg {...p}><path d="M7 17L17 7M9 7h8v8" /></Svg>
);

export const IconArrowLeft = (p: IconProps) => (
  <Svg {...p}><path d="M19 12H5M11 6l-6 6 6 6" /></Svg>
);

export const IconArrowRight = (p: IconProps) => (
  <Svg {...p}><path d="M5 12h14M13 6l6 6-6 6" /></Svg>
);

export const IconChevronDown = (p: IconProps) => (
  <Svg {...p}><path d="M6 9l6 6 6-6" /></Svg>
);

export const IconHeart = ({ filled = false, ...p }: IconProps & { filled?: boolean }) => (
  <Svg {...p} fill={filled ? 'currentColor' : 'none'}>
    <path d="M12 20.4s-7.5-4.8-9.3-9.3C1.4 7.8 3.6 4.5 7 4.5c2 0 3.7 1.1 5 2.7 1.3-1.6 3-2.7 5-2.7 3.4 0 5.6 3.3 4.3 6.6-1.8 4.5-9.3 9.3-9.3 9.3Z" />
  </Svg>
);

export const IconSearch = (p: IconProps) => (
  <Svg {...p}><circle cx="11" cy="11" r="7" /><path d="M20 20l-3.5-3.5" /></Svg>
);

export const IconCheck = (p: IconProps) => (
  <Svg {...p}><path d="M5 13l4.5 4.5L19 7" /></Svg>
);

export const IconAlertCircle = (p: IconProps) => (
  <Svg {...p}>
    <circle cx="12" cy="12" r="9" />
    <path d="M12 8v4.5M12 16h.01" />
  </Svg>
);

export const IconEye = (p: IconProps) => (
  <Svg {...p}>
    <path d="M2.5 12s3.5-6 9.5-6 9.5 6 9.5 6-3.5 6-9.5 6-9.5-6-9.5-6Z" />
    <circle cx="12" cy="12" r="2.75" />
  </Svg>
);

export const IconEyeOff = (p: IconProps) => (
  <Svg {...p}>
    <path d="M3 3l18 18" />
    <path d="M10.6 6.2A9.6 9.6 0 0 1 12 6c6 0 9.5 6 9.5 6a16.8 16.8 0 0 1-3.3 4" />
    <path d="M6.4 6.5C3.9 8.3 2.5 12 2.5 12s3.5 6 9.5 6a9.6 9.6 0 0 0 3.7-.7" />
    <path d="M9.9 9.9a2.75 2.75 0 0 0 4.2 3.5" />
  </Svg>
);

export const IconPlus = (p: IconProps) => (
  <Svg {...p}><path d="M12 5v14M5 12h14" /></Svg>
);

export const IconMinus = (p: IconProps) => (
  <Svg {...p}><path d="M5 12h14" /></Svg>
);

export const IconBookmark = (p: IconProps) => (
  <Svg {...p}><path d="M6 4h12v17l-6-4-6 4V4Z" /></Svg>
);

export const IconBell = (p: IconProps) => (
  <Svg {...p}><path d="M6 9a6 6 0 1 1 12 0c0 5 2 7 2 7H4s2-2 2-7M10 20a2 2 0 0 0 4 0" /></Svg>
);

export const IconUser = (p: IconProps) => (
  <Svg {...p}><circle cx="12" cy="8" r="4" /><path d="M4.5 20a7.5 7.5 0 0 1 15 0" /></Svg>
);

export const IconLogOut = (p: IconProps) => (
  <Svg {...p}><path d="M10 4H5a1 1 0 0 0-1 1v14a1 1 0 0 0 1 1h5M15 8l4 4-4 4M9 12h10" /></Svg>
);

export const IconPause = (p: IconProps) => (
  <Svg {...p}><path d="M9 6v12M15 6v12" /></Svg>
);

export const IconPlay = (p: IconProps) => (
  <Svg {...p}><path d="M8 5.5v13l10-6.5-10-6.5Z" /></Svg>
);

export const IconCalendar = (p: IconProps) => (
  <Svg {...p}>
    <rect x="3.5" y="5" width="17" height="15.5" rx="2.5" />
    <path d="M8 3v4M16 3v4M3.5 10h17" />
  </Svg>
);

export const IconCar = (p: IconProps) => (
  <Svg {...p}>
    <path d="M4 15.5V12l2.3-4.6A2 2 0 0 1 8.1 6.3h7.8a2 2 0 0 1 1.8 1.1L20 12v3.5" />
    <path d="M3 15.5h18M5.5 15.5v2M18.5 15.5v2M6.5 12h2M15.5 12h2" />
  </Svg>
);

export function CtaPill({
  children,
  variant = 'primary',
  className = '',
  type = 'button',
  disabled = false,
  onClick,
}: {
  children: ReactNode;
  variant?: 'primary' | 'secondary' | 'light';
  className?: string;
  type?: 'button' | 'submit';
  disabled?: boolean;
  onClick?: () => void;
}) {
  return (
    <button
      type={type}
      disabled={disabled}
      onClick={onClick}
      className={`cta-pill cta-pill-${variant} ${className}`}
    >
      <span>{children}</span>
      <span className="cta-pill-circle" aria-hidden="true">
        <IconArrowUpRight />
      </span>
    </button>
  );
}
