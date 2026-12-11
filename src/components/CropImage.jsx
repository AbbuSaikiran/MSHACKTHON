import React, { useState } from 'react';

export const CROP_IMAGES = {
  tomato: '/images/crops/tomato.jpg',
  onion: '/images/crops/onion.jpg',
  potato: '/images/crops/potato.jpg',
  chilli: '/images/crops/chilli.jpg',
  mango: '/images/crops/mango.jpg',
  paddy: '/images/crops/paddy.jpg',
  turmeric: '/images/crops/turmeric.jpg',
  redgram: '/images/crops/redgram.jpg',
};

export function getCropImageUrl(cropId, explicitImage) {
  if (explicitImage) return explicitImage;
  const key = String(cropId || '').toLowerCase();
  return CROP_IMAGES[key] || null;
}

export function CropImage({
  cropId,
  image,
  emoji = '🌱',
  alt = 'Fresh crop',
  className = 'w-14 h-14 rounded-2xl',
  emojiClassName = 'text-3xl',
}) {
  const [failed, setFailed] = useState(false);
  const src = getCropImageUrl(cropId, image);

  if (!src || failed) {
    return (
      <div
        className={`flex items-center justify-center bg-[#EAF6EE] shrink-0 ${className} ${emojiClassName}`}
        aria-label={alt}
      >
        {emoji}
      </div>
    );
  }

  return (
    <img
      src={src}
      alt={alt}
      loading="lazy"
      onError={() => setFailed(true)}
      className={`object-cover shrink-0 bg-[#F7F9F5] ${className}`}
    />
  );
}
