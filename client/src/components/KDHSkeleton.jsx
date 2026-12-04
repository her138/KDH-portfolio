import React, { useState, useLayoutEffect, useRef } from 'react';
import './KDHSkeleton.css';

// A new image URL gets its own loading state, including carousel changes.
export function SkeletonImage({ src, srcSet, sizes, variant = 'square', alt = '', ...props }) {
  return <ImageFrame key={JSON.stringify([src, srcSet, sizes])} src={src} srcSet={srcSet} sizes={sizes} variant={variant} alt={alt} {...props} />;
}

function ImageFrame({ src, srcSet, sizes, variant, alt, className = '', onLoad, onError, ...props }) {
  const image = useRef(null);
  const [state, setState] = useState(src || srcSet ? 'loading' : 'error');
  useLayoutEffect(() => {
    const el = image.current;
    if (el?.complete) setState(el.naturalWidth > 0 ? 'ready' : 'error');
  }, []);
  return (
    <span className={`kdh-image-frame kdh-image-${variant} kdh-image-${state}`} aria-busy={state === 'loading'}>
      {state === 'loading' && <span className="kdh-shimmer kdh-image-placeholder" aria-hidden="true" />}
      {state === 'error' && <span className="kdh-image-error" role={alt ? 'img' : undefined} aria-label={alt ? `${alt} — image unavailable` : undefined} aria-hidden={!alt || undefined}>{variant !== 'icon' && 'Image unavailable'}</span>}
      {(src || srcSet) && <img {...props} ref={image} src={src || undefined} srcSet={srcSet} sizes={sizes} alt={alt} className={`kdh-image-content ${className}`} aria-hidden={state === 'error' || undefined} onLoad={event => { setState('ready'); onLoad?.(event); }} onError={event => { setState('error'); onError?.(event); }} />}
    </span>
  );
}

export function LoadingSkeleton({ label = 'Loading content', variant = 'page' }) {
  const count = variant === 'skills' ? 6 : variant === 'cards' ? 3 : 1;
  return <div className={`kdh-loading kdh-loading-${variant}`} role="status">
    <span className="kdh-sr-only">{label}</span>
    <div className="kdh-loading-grid" aria-hidden="true">
      {Array.from({ length: count }, (_, i) => <div className="kdh-loading-card" key={i}>
        <span className="kdh-shimmer kdh-loading-block" />
        <div className="kdh-loading-lines"><span className="kdh-shimmer kdh-line kdh-line-title"/><span className="kdh-shimmer kdh-line"/><span className="kdh-shimmer kdh-line kdh-line-short"/></div>
      </div>)}
    </div>
  </div>;
}
