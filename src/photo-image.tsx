import { useLayoutEffect, useRef } from 'preact/hooks';
import type { Photo } from './photos';

export function PhotoImage({ photo, alt }: { photo: Photo; alt: string }) {
  const image = useRef<HTMLImageElement>(null);

  // Done while the screen is drawn, so the photo never appears without its image.
  useLayoutEffect(() => {
    const address = URL.createObjectURL(new Blob([photo.bytes], { type: 'image/jpeg' }));
    if (image.current) image.current.src = address;
    return () => URL.revokeObjectURL(address);
  }, [photo]);

  // The size is known before the picture appears, so nothing moves on the screen.
  return <img ref={image} class="photo" alt={alt} width={photo.width} height={photo.height} />;
}
