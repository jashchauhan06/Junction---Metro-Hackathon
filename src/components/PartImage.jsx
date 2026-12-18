import { useEffect, useState } from 'react';
import Icon from './Icon';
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
  const immediateSrc = imageUrl || findLocalPartImage(sku, name);
  const [src, setSrc] = useState(immediateSrc);
  const [failed, setFailed] = useState(false);

  useEffect(() => {
    let active = true;
    setFailed(false);

    if (imageUrl) {
      setSrc(imageUrl);
      return () => {
        active = false;
      };
    }

    const local = findLocalPartImage(sku, name);
    if (local) {
      setSrc(local);
      return () => {
        active = false;
      };
    }

    setSrc(null);
    resolvePartImage({ sku, name, category }).then((resolved) => {
      if (active && resolved) {
        setSrc(resolved);
      }
    });

    return () => {
      active = false;
    };
  }, [sku, name, category, imageUrl]);

  return (
    <div
      className={`bg-gray-50 rounded-lg flex items-center justify-center overflow-hidden border border-gray-200 p-1.5 flex-shrink-0 ${className}`}
    >
      {src && !failed ? (
        <img
          src={src}
          alt={sku || name || 'Spare part'}
          onError={() => setFailed(true)}
          className="w-full h-full object-contain"
        />
      ) : (
        <Icon name={fallbackIcon} className={iconClassName} />
      )}
    </div>
  );
}
