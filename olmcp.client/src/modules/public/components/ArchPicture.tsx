import { useState } from 'react';

import arch from '@/assets/arch.svg';
import { SkeletonBlock } from '@/ui/Skeleton';

/**
 * The arch of the welcome area, which later takes the parish's photo. Its size and color come from the frame, so
 * they are there before the picture, and stay when it cannot load (D-298). In a skeleton the frame holds a
 * shape that fades, and no picture.
 */
export function ArchPicture({ src = arch, skeleton = false }: { src?: string; skeleton?: boolean }) {
  const [failed, setFailed] = useState<string>();

  return (
    <div
      className={`mx-auto aspect-4/5 w-full max-w-70 overflow-hidden rounded-t-arch-phone md:aspect-30/47 md:max-w-75 md:rounded-t-arch-tablet xl:aspect-23/30 xl:max-w-115 xl:rounded-t-arch ${skeleton ? '' : 'bg-placeholder-navy'}`}
    >
      {skeleton && <SkeletonBlock surface="navy" size="size-full" radius="" />}
      {/* The browser draws a grey frame around a picture that failed, so that one is taken away. */}
      {!skeleton && failed !== src && (
        // Decoration: screen readers skip it. It is on the first screen, so it is not lazy.
        <img
          src={src}
          alt=""
          width={460}
          height={600}
          className="size-full object-cover"
          onError={() => setFailed(src)}
        />
      )}
    </div>
  );
}
