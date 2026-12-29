import { useEffect, useState } from 'react';
import { makeFallbackSvg } from '../lib/utils';

interface FallbackImageProps {
  src: string;
  alt: string;
  fallbackLabel?: string;
  className?: string;
  loading?: 'lazy' | 'eager';
}

export function FallbackImage({ src, alt, fallbackLabel, className, loading = 'lazy' }: FallbackImageProps) {
  const [failed, setFailed] = useState(false);

  useEffect(() => {
    setFailed(false);
  }, [src]);

  const resolvedSrc = !src || failed ? makeFallbackSvg(fallbackLabel || alt) : src;

  return (
    <img
      src={resolvedSrc}
      alt={alt}
      className={className}
      loading={loading}
      onError={() => {
        if (!failed) setFailed(true);
      }}
    />
  );
}
