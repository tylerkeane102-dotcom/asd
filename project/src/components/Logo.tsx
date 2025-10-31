import React from 'react';

interface LogoProps {
  size?: number;
  className?: string;
}

export const Logo: React.FC<LogoProps> = ({ size = 40, className = '' }) => {
  return (
    <div className={`relative ${className}`} style={{ width: size, height: size }}>
      <img
        src="/ChatGPT Image Oct 30, 2025, 06_18_37 PM.png"
        alt="Triad Ledger"
        className="w-full h-full object-contain"
      />
    </div>
  );
};
