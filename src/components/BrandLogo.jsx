import React from 'react';

export function BrandLogo({ size = 'md', showText = true, light = false }) {
  const sizes = {
    sm: 'w-9 h-9',
    md: 'w-11 h-11',
    lg: 'w-20 h-20',
    xl: 'w-24 h-24',
  };

  return (
    <div className="inline-flex items-center gap-3 select-none">
      <div
        className={`${sizes[size] || sizes.md} rounded-full overflow-hidden ring-2 ring-[#F4B942] shadow-md shrink-0 bg-[#0B4D25]`}
      >
        <img
          src="/images/panta-setu-logo.jpg"
          alt="Panta Setu Logo"
          className="w-full h-full object-cover"
        />
      </div>
      {showText && (
        <div className="leading-tight">
          <div
            className={`notranslate font-extrabold tracking-tight ${
              size === 'lg' || size === 'xl' ? 'text-2xl' : 'text-lg'
            } ${light ? 'text-white' : 'text-[#167A43]'}`}
          >
            PANTA <span className="text-[#F4B942]">SETU</span>
          </div>
          <div
            className={`text-[11px] font-medium ${
              light ? 'text-emerald-100' : 'text-[#5C6B5C]'
            }`}
          >
            Bridging Farmers and Markets.
          </div>
        </div>
      )}
    </div>
  );
}
