import { useState } from 'react';
import { ArrowUpRight, CalendarDays, MapPin, Pencil, Trash2, TriangleAlert } from 'lucide-react';
import { errorMessage, protocol, shortDate, type Report } from '../lib/types';
import { CategoryIcon, Dialog, ErrorNotice, Spinner, Status } from './UI';

export function ReportDetails({
  report,
  onClose,
  onEdit,
  onDelete,
  onMap,
}: {
  report: Report;
  onClose: () => void;
  onEdit: () => void;
  onDelete: () => Promise<void>;
  onMap: () => void;
}) {
  const [deleting, setDeleting] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  async function remove() {
    setBusy(true);
    try {
      await onDelete();
    } catch (e) {
      setError(errorMessage(e));
      setBusy(false);
    }
  }
  return (
    <Dialog
      title={deleting ? 'Excluir ocorrência?' : report.title}
      eyebrow={protocol(report)}
      onClose={onClose}
      busy={busy}
      className="detail-dialog"
    >
      {deleting ? (
        <>
          <div className="dialog-content">
            <div className="delete-warning">
              <TriangleAlert size={22} />
              <p>
                O registro <strong>“{report.title}”</strong> e sua fotografia serão excluídos. Esta
                ação não pode ser desfeita.
              </p>
            </div>
            <ErrorNotice text={error} />
          </div>
          <div className="dialog-actions">
            <button className="secondary-button" onClick={() => setDeleting(false)} disabled={busy}>
              Manter ocorrência
            </button>
            <button className="danger-button" onClick={remove} disabled={busy}>
              {busy ? <Spinner /> : <Trash2 size={16} />}Confirmar exclusão
            </button>
          </div>
        </>
      ) : (
        <>
          <img className="detail-photo" src={report.photo_url} alt={report.title} />
          <div className="dialog-content detail-content">
            <div className="detail-meta">
              <span>
                <CategoryIcon category={report.category} />
                {report.category}
              </span>
              <Status value={report.status} />
            </div>
            <h3>Descrição</h3>
            <p className="detail-description">{report.description}</p>
            <div className="detail-place">
              <MapPin size={19} />
              <div>
                <strong>{report.address}</strong>
                <small>
                  {report.latitude.toFixed(6)}, {report.longitude.toFixed(6)}
                </small>
              </div>
              <button className="text-button" onClick={onMap}>
                Ver no mapa
                <ArrowUpRight size={14} />
              </button>
            </div>
            <p className="detail-date">
              <CalendarDays size={15} />
              Registrada em {shortDate(report.created_at)}
            </p>
          </div>
          <div className="dialog-actions">
            <button className="text-button delete-link" onClick={() => setDeleting(true)}>
              <Trash2 size={15} />
              Excluir
            </button>
            <button className="primary-button" onClick={onEdit}>
              <Pencil size={15} />
              Editar ocorrência
            </button>
          </div>
        </>
      )}
    </Dialog>
  );
}
