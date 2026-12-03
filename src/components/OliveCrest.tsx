import React from 'react';

interface OliveCrestProps {
  size?: 'sm' | 'md' | 'lg';
}

export const OliveCrest: React.FC<OliveCrestProps> = ({ size = 'md' }) => {
  const dims =
    size === 'sm'
      ? 'w-8 h-8'
      : size === 'lg'
      ? 'w-16 h-16'
      : 'w-10 h-10';

  return (
    <span
      className={`${dims} rounded-xl bg-gradient-to-br from-amber-600 to-amber-700 border border-amber-400/50 flex items-center justify-center shadow-sm shrink-0`}
      aria-hidden="true"
    >
      <svg
        viewBox="0 0 36 36"
        fill="none"
        className="w-[72%] h-[72%]"
        xmlns="http://www.w3.org/2000/svg"
      >
        {/* Graceful olive stem */}
        <path
          d="M8 28C13 22 20 15 28 8"
          stroke="#FFFDF8"
          strokeWidth="1.8"
          strokeLinecap="round"
        />
        {/* Upper leaves */}
        <path
          d="M15 20C12 16 12 12 15 9C18 12 18 16 15 20Z"
          fill="#FFFDF8"
          fillOpacity="0.92"
        />
        <path
          d="M22 14C20 10 21 7 25 6C26 9 25 12 22 14Z"
          fill="#FFFDF8"
          fillOpacity="0.92"
        />
        {/* Lower leaves */}
        <path
          d="M19 19C23 19 26 21 28 24C24 25 21 23 19 19Z"
          fill="#FFFDF8"
          fillOpacity="0.88"
        />
        <path
          d="M12 25C16 25 19 26 21 29C17 30 14 28 12 25Z"
          fill="#FFFDF8"
          fillOpacity="0.85"
        />
        {/* Antique gold olives */}
        <circle cx="17.5" cy="14.5" r="2.2" fill="#F2C879" />
        <circle cx="23.5" cy="17.5" r="2.0" fill="#F2C879" />
        <circle cx="13.5" cy="21.5" r="1.9" fill="#F2C879" />
      </svg>
    </span>
  );
};
