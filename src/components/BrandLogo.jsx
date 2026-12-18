/** Custom geometric SpareGrid mark (2x2 industrial grid + precision bearing ring). */
export default function BrandLogo({ size = 'md', theme = 'dark' }) {
  const iconSize = size === 'sm' ? 'w-6 h-6' : 'w-7 h-7';
  const textSize = size === 'sm' ? 'text-lg' : 'text-xl';
  const textColor = theme === 'light' ? 'text-gray-900' : 'text-white';

  return (
    <div className="inline-flex items-center gap-2.5 select-none">
      <svg
        className={iconSize}
        viewBox="0 0 32 32"
        fill="none"
        xmlns="http://www.w3.org/2000/svg"
        aria-hidden="true"
      >
        {/* Top-left grid block */}
        <rect x="2" y="2" width="12.5" height="12.5" rx="3" fill="#f97316" />
        {/* Top-right grid block */}
        <rect x="17.5" y="2" width="12.5" height="12.5" rx="3" fill="#fb923c" />
        {/* Bottom-left grid block */}
        <rect x="2" y="17.5" width="12.5" height="12.5" rx="3" fill="#ea580c" />
        {/* Bottom-right precision bearing ring */}
        <circle cx="23.75" cy="23.75" r="5" stroke="#f97316" strokeWidth="3" />
        <circle cx="23.75" cy="23.75" r="1.75" fill="#fb923c" />
      </svg>
      <span className={`${textSize} font-bold tracking-tight ${textColor}`}>
        SpareGrid
      </span>
    </div>
  );
}
