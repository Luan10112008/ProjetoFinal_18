import { useEffect, useState } from 'react';
import { Download, Smartphone } from 'lucide-react';
import { isNative } from '../lib/device';

export function DeliveryFiles() {
  const [available, setAvailable] = useState<{ source: boolean; apk: boolean } | null>(null);
  useEffect(() => {
    if (isNative) return;
    const controller = new AbortController();
    fetch('/downloads/manifest.json', { signal: controller.signal })
      .then(async (response) => {
        if (!response.ok || !response.headers.get('content-type')?.includes('json')) return;
        const files = await response.json();
        if (!controller.signal.aborted)
          setAvailable({ source: files.source === true, apk: files.apk === true });
      })
      .catch(() => {});
    return () => controller.abort();
  }, []);
  if (!available?.source) return null;
  return (
    <div className="delivery-files">
      <h3>Arquivos do projeto</h3>
      <p>Baixe o código, extraia o ZIP e abra a pasta no VS Code.</p>
      <div>
        <a className="secondary-button compact" href="/downloads/UrbanCheck-fonte.zip" download>
          <Download size={14} />
          Código-fonte
        </a>
        {available.apk && (
          <a className="secondary-button compact" href="/downloads/UrbanCheck-demo.apk" download>
            <Smartphone size={14} />
            APK de demonstração
          </a>
        )}
      </div>
    </div>
  );
}
