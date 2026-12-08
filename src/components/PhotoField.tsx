import { useEffect, useRef, useState } from 'react';
import { Camera as CameraIcon, ImagePlus, RefreshCw, Upload, X } from 'lucide-react';
import { isNative, nativePhoto, preparePhoto } from '../lib/device';
import { errorMessage } from '../lib/types';
import { ErrorNotice, Spinner } from './UI';

export function PhotoField({ value, onChange }: { value: string; onChange: (v: string) => void }) {
  const input = useRef<HTMLInputElement>(null);
  const video = useRef<HTMLVideoElement>(null);
  const mounted = useRef(true);
  const [stream, setStream] = useState<MediaStream | null>(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const [drag, setDrag] = useState(false);
  useEffect(() => {
    mounted.current = true;
    return () => {
      mounted.current = false;
    };
  }, []);
  useEffect(() => {
    if (stream && video.current) video.current.srcObject = stream;
    return () => stream?.getTracks().forEach((t) => t.stop());
  }, [stream]);
  async function upload(file?: File) {
    if (!file) return;
    setBusy(true);
    setError('');
    try {
      onChange(await preparePhoto(file));
    } catch (e) {
      setError(errorMessage(e));
    } finally {
      setBusy(false);
      if (input.current) input.current.value = '';
    }
  }
  async function openCamera(gallery = false) {
    setError('');
    if (gallery && !isNative) {
      input.current?.click();
      return;
    }
    setBusy(true);
    try {
      if (isNative) onChange(await nativePhoto(gallery));
      else {
        if (!navigator.mediaDevices?.getUserMedia)
          throw new Error(
            'A câmera precisa de HTTPS ou localhost. Você também pode enviar uma foto.',
          );
        const media = await navigator.mediaDevices.getUserMedia({
          video: { facingMode: { ideal: 'environment' }, width: { ideal: 1400 } },
          audio: false,
        });
        if (mounted.current) setStream(media);
        else media.getTracks().forEach((t) => t.stop());
      }
    } catch (e) {
      const name = e instanceof Error ? e.name : '';
      if (!/cancel/i.test(errorMessage(e)))
        setError(
          name === 'NotAllowedError'
            ? 'Permissão de câmera negada. Libere a câmera no navegador ou envie uma foto.'
            : name === 'NotFoundError' || name === 'NotReadableError'
              ? 'Nenhuma câmera disponível. Use “Enviar foto” para escolher uma imagem.'
              : errorMessage(e),
        );
    } finally {
      setBusy(false);
    }
  }
  function capture() {
    if (!video.current?.videoWidth) {
      setError('A câmera está iniciando. Tente capturar novamente.');
      return;
    }
    const canvas = document.createElement('canvas');
    canvas.width = video.current.videoWidth;
    canvas.height = video.current.videoHeight;
    canvas.getContext('2d')?.drawImage(video.current, 0, 0);
    onChange(canvas.toDataURL('image/jpeg', 0.84));
    setStream(null);
    setError('');
  }
  return (
    <div className="photo-field">
      <span className="field-label">Fotografia da ocorrência</span>
      <input
        ref={input}
        type="file"
        aria-label="Selecionar arquivo de imagem"
        accept="image/jpeg,image/png,image/webp"
        className="sr-only"
        onChange={(e) => upload(e.target.files?.[0])}
      />
      {stream ? (
        <div className="camera-preview">
          <video ref={video} autoPlay playsInline muted />
          <div>
            <button type="button" className="white-button" onClick={capture}>
              <CameraIcon size={16} />
              Capturar foto
            </button>
            <button
              type="button"
              className="white-button"
              onClick={() => setStream(null)}
              aria-label="Cancelar câmera"
            >
              <X size={16} />
            </button>
          </div>
        </div>
      ) : value ? (
        <div className="photo-preview">
          <img src={value} alt="Fotografia selecionada para a ocorrência" />
          <div>
            <button
              type="button"
              className="white-button"
              disabled={busy}
              onClick={() => openCamera(true)}
            >
              <RefreshCw size={14} />
              Trocar foto
            </button>
            <button
              type="button"
              className="white-button"
              onClick={() => onChange('')}
              aria-label="Remover fotografia"
            >
              <X size={15} />
            </button>
          </div>
        </div>
      ) : (
        <div
          className={`photo-drop ${drag ? 'dragging' : ''}`}
          onDragOver={(e) => {
            e.preventDefault();
            setDrag(true);
          }}
          onDragLeave={() => setDrag(false)}
          onDrop={(e) => {
            e.preventDefault();
            setDrag(false);
            upload(e.dataTransfer.files[0]);
          }}
        >
          <span className="photo-drop-icon">
            {busy ? <Spinner size={22} /> : <ImagePlus size={24} />}
          </span>
          <strong>Mostre o que está acontecendo</strong>
          <small>JPG, PNG ou WebP, até 10 MB</small>
          <div>
            <button
              type="button"
              className="secondary-button compact"
              onClick={() => openCamera()}
              disabled={busy}
            >
              <CameraIcon size={15} />
              Usar câmera
            </button>
            <button
              type="button"
              className="secondary-button compact"
              onClick={() => openCamera(true)}
              disabled={busy}
            >
              <Upload size={15} />
              Enviar foto
            </button>
          </div>
        </div>
      )}
      <ErrorNotice text={error} />
    </div>
  );
}
