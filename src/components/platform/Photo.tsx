// Licensed photographs of the UAE. Each one carries its author and licence, shown with the image.
import photosJson from "@/data/photos.json";

export interface PhotoInfo { src: string; srcSmall?: string; width: number; height: number; alt: string; author: string; license: string; sourceUrl: string; position?: string }
export const PHOTOS = photosJson as Record<string, PhotoInfo | undefined>;

export function Photo({ photo, className = "", sizes = "100vw", eager = false }: { photo: PhotoInfo; className?: string; sizes?: string; eager?: boolean }) {
  return (
    <figure className={`relative overflow-hidden bg-[var(--secondary)] ${className}`}>
      <img src={photo.src} srcSet={photo.srcSmall ? `${photo.srcSmall} 800w, ${photo.src} ${photo.width}w` : undefined} sizes={sizes} width={photo.width} height={photo.height} alt={photo.alt}
        loading={eager ? "eager" : "lazy"} decoding="async" className="absolute inset-0 h-full w-full object-cover" style={{ objectPosition: photo.position ?? "center" }} />
      <figcaption className="sb-credit absolute bottom-0 right-0">
        Photo: <a href={photo.sourceUrl} target="_blank" rel="noopener noreferrer nofollow">{photo.author}</a>, {photo.license}
      </figcaption>
    </figure>
  );
}
