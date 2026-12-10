import { useEffect, useState } from 'react';

/** Cria um endereço temporário (blob:) para mostrar uma imagem guardada no banco, e libera ao sair. */
export function useUrlBlob(blob?: Blob): string | undefined {
  const [url, setUrl] = useState<string>();
  useEffect(() => {
    if (!blob) return setUrl(undefined);
    const u = URL.createObjectURL(blob);
    setUrl(u);
    return () => URL.revokeObjectURL(u);
  }, [blob]);
  return url;
}
