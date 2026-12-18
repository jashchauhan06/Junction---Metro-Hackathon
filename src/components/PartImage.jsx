import { useEffect, useState } from 'react';
import Icon from './Icon';
import { SkeletonBlock } from './Skeletons';
import { findLocalPartImage, resolvePartImage } from '../utils/partImageResolver';

/** Displays a part thumbnail from local assets or dynamically searches the web by part text. */
export default function PartImage({
  sku = '',
  name = '',
  category = '',
  imageUrl = '',
  fallbackIcon = 'circle-dot',
  className = 'w-12 h-12',
  iconClassName = 'w-5 h-5 text-gray-400',
}) {
  const immediateSrc = imageUrl || findLocalPartImage(sku, name, category);
  const [src, setSrc] = useState(immediateSrc);
  const [failed, setFailed] = useState(false);
  const [loadedSrc, setLoadedSrc] = useState(null);
  const [resolving, setResolving] = useState(!immediateSrc);

  useEffect(() => {
    let active = true;
    setFailed(false);
    setResolving(!imageUrl && !findLocalPartImage(sku, name, category));

    if (imageUrl) {
      setSrc(imageUrl);
      return () => {
        active = false;
      };
    }

    const local = findLocalPartImage(sku, name, category);
    if (local) {
      setSrc(local);
      return () => {
        active = false;
      };
    }

    setSrc(null);
    resolvePartImage({ sku, name, category }).then((resolved) => {
      if (active) {
        if (resolved) setSrc(resolved);
        setResolving(false);
      }
    }).catch(() => { if (active) setResolving(false); });

    return () => {
      active = false;
    };
  }, [sku, name, category, imageUrl]);

  return (
    <div
      className={`relative bg-gray-50 rounded-lg flex items-center justify-center overflow-hidden border border-gray-200 p-1.5 flex-shrink-0 ${className}`}
    >
      {((src && !failed && loadedSrc !== src) || (!src && resolving)) && (
        <SkeletonBlock className="absolute inset-0 rounded-lg" />
      )}
      {src && !failed ? (
        <img
          src={src}
          alt={sku || name || 'Spare part'}
          onError={() => setFailed(true)}
          onLoad={() => setLoadedSrc(src)}
          className={`w-full h-full object-contain ${loadedSrc !== src ? 'invisible' : ''}`}
        />
      ) : !resolving && (
        <Icon name={fallbackIcon} className={iconClassName} />
      )}
    </div>
  );
}
