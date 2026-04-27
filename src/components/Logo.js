import React from 'react';

/**
 * ORIGIN Health Logo Component - Professional Design
 * 
 * Based on reference: Organic/health hybrid with medical cross
 * Colors: Sage green (#5A8B7D) and warm beige (#C9A87C)
 * 
 * Design Elements:
 * - Stylized "O" with organic flowing lines representing life/health
 * - Medical cross integrated into the design
 * - Modern, trustworthy, professional aesthetic
 * 
 * Variants:
 * - default: Icon only
 * - withText: Icon + ORIGIN
 * - full: Icon + ORIGIN + tagline
 */

const Logo = ({ 
  size = 40, 
  variant = 'default',
  className = '' 
}) => {
  // Brand colors based on reference image
  const colors = {
    primary: '#5A8B7D',    // Sage green - health/trust
    secondary: '#C9A87C',  // Warm beige - warmth/care
    accent: '#4A7A6E',     // Darker sage for depth
    dark: '#2D3748',       // Charcoal - text/strength
    light: '#F7F5F3'       // Cream - background
  };

  const LogoIcon = () => (
    <svg 
      width={size} 
      height={size} 
      viewBox="0 0 100 100" 
      fill="none" 
      xmlns="http://www.w3.org/2000/svg"
      className={className}
    >
      {/* Background circle with gradient */}
      <defs>
        <linearGradient id="logoGradient" x1="0%" y1="0%" x2="100%" y2="100%">
          <stop offset="0%" stopColor={colors.primary} />
          <stop offset="100%" stopColor={colors.secondary} />
        </linearGradient>
        <linearGradient id="crossGradient" x1="0%" y1="0%" x2="100%" y2="100%">
          <stop offset="0%" stopColor="#FFFFFF" />
          <stop offset="100%" stopColor={colors.light} />
        </linearGradient>
      </defs>
      
      {/* Outer ring - represents unity and completeness */}
      <circle 
        cx="50" 
        cy="50" 
        r="46" 
        stroke="url(#logoGradient)" 
        strokeWidth="3"
        fill="none"
        opacity="0.3"
      />
      
      {/* Main "O" shape - organic flowing lines */}
      <path
        d="M50 8 C30 8, 8 25, 8 50 C8 75, 30 92, 50 92 C70 92, 92 75, 92 50 C92 25, 70 8, 50 8 Z"
        fill="url(#logoGradient)"
        opacity="0.9"
      />
      
      {/* Inner organic detail - flowing curves representing life */}
      <path
        d="M25 50 Q35 35, 50 35 Q65 35, 75 50 Q65 65, 50 65 Q35 65, 25 50"
        fill="none"
        stroke={colors.light}
        strokeWidth="2"
        opacity="0.4"
      />
      
      {/* Medical cross in center */}
      <g transform="translate(50, 50)">
        {/* Vertical bar of cross */}
        <rect
          x="-4"
          y="-20"
          width="8"
          height="40"
          rx="2"
          fill="url(#crossGradient)"
        />
        {/* Horizontal bar of cross */}
        <rect
          x="-20"
          y="-4"
          width="40"
          height="8"
          rx="2"
          fill="url(#crossGradient)"
        />
      </g>
      
      {/* Decorative dots representing data points/connection */}
      <circle cx="20" cy="35" r="3" fill={colors.light} opacity="0.6" />
      <circle cx="80" cy="35" r="3" fill={colors.light} opacity="0.6" />
      <circle cx="20" cy="65" r="3" fill={colors.light} opacity="0.6" />
      <circle cx="80" cy="65" r="3" fill={colors.light} opacity="0.6" />
    </svg>
  );

  if (variant === 'default') {
    return <LogoIcon />;
  }

  if (variant === 'withText') {
    return (
      <div className="flex items-center gap-3">
        <LogoIcon />
        <div>
          <span className="text-2xl font-bold tracking-tight text-slate-900 block">
            ORIGIN
          </span>
          <span className="text-xs text-slate-500 tracking-widest uppercase">
            Health Identity
          </span>
        </div>
      </div>
    );
  }

  if (variant === 'full') {
    return (
      <div className="flex flex-col items-center text-center">
        <LogoIcon />
        <h1 className="text-3xl font-bold tracking-tight text-slate-900 mt-4">
          ORIGIN
        </h1>
        <p className="text-sm tracking-[0.3em] text-slate-500 uppercase mt-1">
          Health Identity
        </p>
        <p className="text-lg font-medium text-slate-600 mt-3">
          Universal Health Platform
        </p>
        <p className="text-sm text-slate-400 mt-2 max-w-md">
          One Patient. One Record. Every Hospital.
        </p>
      </div>
    );
  }

  return <LogoIcon />;
};

export default Logo;
