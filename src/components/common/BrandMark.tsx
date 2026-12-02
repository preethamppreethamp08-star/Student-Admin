import React from 'react';

interface BrandMarkProps {
  onClick?: () => void;
  variant?: 'light' | 'dark';
}

export const BrandMark: React.FC<BrandMarkProps> = ({
  onClick,
  variant = 'light',
}) => {
  const textColor = variant === 'dark' ? 'text-white' : 'text-slate-900';

  const content = (
    <span className="inline-flex items-center gap-2.5 whitespace-nowrap shrink-0">
      <svg
        width="28"
        height="28"
        viewBox="0 0 28 28"
        fill="none"
        xmlns="http://www.w3.org/2000/svg"
        aria-hidden="true"
        className="shrink-0"
      >
        <rect width="28" height="28" rx="7" fill="#1D4ED8" />
        <path
          d="M7.5 10.5L14 7L20.5 10.5L14 14L7.5 10.5Z"
          stroke="#FFFFFF"
          strokeWidth="1.75"
          strokeLinejoin="round"
        />
        <path
          d="M9.5 12.2V16.8C9.5 17.8 11.5 19.2 14 19.2C16.5 19.2 18.5 17.8 18.5 16.8V12.2"
          stroke="#FFFFFF"
          strokeWidth="1.75"
          strokeLinecap="round"
          strokeLinejoin="round"
        />
        <path
          d="M20.5 10.5V16.5"
          stroke="#93C5FD"
          strokeWidth="1.75"
          strokeLinecap="round"
        />
      </svg>
      <span className={`font-display text-lg font-bold tracking-tight ${textColor}`}>
        EduConnect
      </span>
    </span>
  );

  if (onClick) {
    return (
      <button
        type="button"
        onClick={onClick}
        className="inline-flex items-center focus:outline-none focus-visible:ring-2 focus-visible:ring-blue-600 rounded-md cursor-pointer"
      >
        {content}
      </button>
    );
  }

  return content;
};
