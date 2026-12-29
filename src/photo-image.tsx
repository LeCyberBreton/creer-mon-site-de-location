import { useEffect, useState } from 'preact/hooks';
import type { Photo } from './photos';

export function PhotoImage({ photo, alt }: { photo: Photo; alt: string }) {
  const [address, setAddress] = useState<string>();

  useEffect(() => {
    const made = URL.createObjectURL(new Blob([photo.bytes], { type: 'image/jpeg' }));
    setAddress(made);
    return () => URL.revokeObjectURL(made);
  }, [photo]);

  // The size is known before the picture appears, so nothing moves on the screen.
  return <img class="photo" src={address} alt={alt} width={photo.width} height={photo.height} />;
}
