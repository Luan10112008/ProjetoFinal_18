import { useEffect, useId, useRef, type ReactNode } from 'react';
import {
  AlertCircle,
  Construction,
  Ellipsis,
  Footprints,
  Lightbulb,
  LoaderCircle,
  Recycle,
  TreePine,
  X,
} from 'lucide-react';
import { statusLabels, type Category, type ReportStatus } from '../lib/types';

export function Brand({ small = false }: { small?: boolean }) {
  return (
    <span className={`brand ${small ? 'brand-small' : ''}`}>
      <img src="/favicon.svg" alt="" />
      <span>
        Urban<span className="brand-accent">Check</span>
      </span>
    </span>
  );
}
export function CategoryIcon({ category, size = 15 }: { category: Category; size?: number }) {
  const Icon =
    {
      Infraestrutura: Construction,
      Iluminação: Lightbulb,
      'Limpeza urbana': Recycle,
      Arborização: TreePine,
      Mobilidade: Footprints,
      Outros: Ellipsis,
    }[category] || Ellipsis;
  return <Icon size={size} strokeWidth={1.8} />;
}
export function Status({ value }: { value: ReportStatus }) {
  return (
    <span className={`status status-${value}`}>
      <i />
      {statusLabels[value]}
    </span>
  );
}
export function Spinner({ size = 18 }: { size?: number }) {
  return <LoaderCircle size={size} className="spin" aria-label="Carregando" />;
}
export function ErrorNotice({ text }: { text: string }) {
  return text ? (
    <p className="error-notice" role="alert">
      <AlertCircle size={17} />
      <span>{text}</span>
    </p>
  ) : null;
}

export function Dialog({
  title,
  children,
  onClose,
  busy = false,
  className = '',
  eyebrow,
}: {
  title: string;
  children: ReactNode;
  onClose: () => void;
  busy?: boolean;
  className?: string;
  eyebrow?: string;
}) {
  const ref = useRef<HTMLDialogElement>(null);
  const id = useId();
  useEffect(() => {
    const dialog = ref.current;
    const previous = document.activeElement as HTMLElement | null;
    dialog?.showModal();
    const overflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    return () => {
      dialog?.close();
      document.body.style.overflow = overflow;
      previous?.focus({ preventScroll: true });
    };
  }, []);
  return (
    <dialog
      ref={ref}
      className={`app-dialog ${className}`}
      aria-labelledby={id}
      onCancel={(e) => {
        e.preventDefault();
        if (!busy) onClose();
      }}
      onClick={(e) => {
        if (e.target === ref.current && !busy) {
          const rect = ref.current.getBoundingClientRect();
          if (
            e.clientX < rect.left ||
            e.clientX > rect.right ||
            e.clientY < rect.top ||
            e.clientY > rect.bottom
          )
            onClose();
        }
      }}
    >
      <div className="dialog-head">
        <div>
          {eyebrow && <p className="eyebrow purple">{eyebrow}</p>}
          <h2 id={id}>{title}</h2>
        </div>
        <button
          className="icon-button"
          onClick={onClose}
          disabled={busy}
          aria-label="Fechar janela"
        >
          <X size={20} />
        </button>
      </div>
      {children}
    </dialog>
  );
}

export function initials(name: string) {
  const words = name.trim().split(/\s+/);
  return (words[0][0] + (words.length > 1 ? words[words.length - 1][0] : '')).toUpperCase();
}
