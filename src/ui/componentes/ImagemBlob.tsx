import { useUrlBlob } from '../hooks/useUrlBlob';

export function ImagemBlob({ blob, alt, className }: { blob?: Blob; alt: string; className?: string }) {
  const url = useUrlBlob(blob);
  if (!url) return null;
  return <img src={url} alt={alt} className={className} />;
}
