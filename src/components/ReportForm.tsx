import { useState, type FormEvent } from 'react';
import {
  ArrowLeft,
  ArrowRight,
  Bell,
  Check,
  CheckCheck,
  Crosshair,
  LocateFixed,
  MapPin,
  Navigation,
  Send,
} from 'lucide-react';
import {
  categories,
  errorMessage,
  protocol,
  statusLabels,
  type Category,
  type Citizen,
  type Report,
  type ReportInput,
  type ReportStatus,
} from '../lib/types';
import { captureLocation, requestNotifications } from '../lib/device';
import { Dialog, ErrorNotice, Spinner } from './UI';
import { PhotoField } from './PhotoField';

export function ReportForm({
  user,
  existing,
  onClose,
  onSave,
}: {
  user: Citizen;
  existing?: Report;
  onClose: () => void;
  onSave: (input: ReportInput, notify: boolean) => Promise<void>;
}) {
  const [step, setStep] = useState(1);
  const [title, setTitle] = useState(existing?.title || '');
  const [description, setDescription] = useState(existing?.description || '');
  const [category, setCategory] = useState<Category>(existing?.category || 'Infraestrutura');
  const [status, setStatus] = useState<ReportStatus>(existing?.status || 'open');
  const [photo, setPhoto] = useState(existing?.photo_url || '');
  const [address, setAddress] = useState(existing?.address || '');
  const [lat, setLat] = useState(existing?.latitude.toString() || '');
  const [lng, setLng] = useState(existing?.longitude.toString() || '');
  const [manual, setManual] = useState(false);
  const [locating, setLocating] = useState(false);
  const [accuracy, setAccuracy] = useState<number | null>(null);
  const [notify, setNotify] = useState(false);
  const [notificationHint, setNotificationHint] = useState('');
  const [asking, setAsking] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  async function locate() {
    setLocating(true);
    setError('');
    try {
      const position = await captureLocation();
      setLat(position.latitude.toFixed(6));
      setLng(position.longitude.toFixed(6));
      setAccuracy(position.accuracy);
      setManual(false);
    } catch (e) {
      setError(errorMessage(e));
    } finally {
      setLocating(false);
    }
  }
  async function toggleNotify(checked: boolean) {
    setNotificationHint('');
    if (!checked) {
      setNotify(false);
      return;
    }
    setAsking(true);
    try {
      const granted = await requestNotifications();
      setNotify(granted);
      if (!granted)
        setNotificationHint(
          'Notificações indisponíveis ou não permitidas. A confirmação continuará disponível no painel.',
        );
    } catch {
      setNotificationHint(
        'Este dispositivo não permitiu notificações. Você ainda pode salvar a ocorrência.',
      );
    } finally {
      setAsking(false);
    }
  }
  async function submit(e: FormEvent) {
    e.preventDefault();
    setError('');
    if (step === 1) {
      if (title.trim().length < 3 || description.trim().length < 10) {
        setError('Informe um título e descreva o problema com pelo menos 10 caracteres.');
        return;
      }
      if (!photo) {
        setError('Adicione uma fotografia antes de continuar.');
        return;
      }
      setStep(2);
      return;
    }
    const latitude = Number(lat.trim().replace(',', '.'));
    const longitude = Number(lng.trim().replace(',', '.'));
    if (
      !lat.trim() ||
      !lng.trim() ||
      !Number.isFinite(latitude) ||
      !Number.isFinite(longitude) ||
      Math.abs(latitude) > 90 ||
      Math.abs(longitude) > 180
    ) {
      setError(
        'Capture o GPS ou informe uma latitude entre -90 e 90 e longitude entre -180 e 180.',
      );
      return;
    }
    if (address.trim().length < 3) {
      setError('Informe um endereço ou ponto de referência válido.');
      return;
    }
    setBusy(true);
    try {
      await onSave(
        {
          title: title.trim(),
          description: description.trim(),
          category,
          status,
          photo_url: photo,
          address: address.trim(),
          latitude,
          longitude,
        },
        notify,
      );
    } catch (e) {
      setError(errorMessage(e));
    } finally {
      setBusy(false);
    }
  }
  return (
    <Dialog
      title={existing ? 'Editar ocorrência' : 'Nova ocorrência'}
      eyebrow={existing ? protocol(existing) : 'SEU REGISTRO NA CIDADE'}
      onClose={onClose}
      busy={busy}
      className="form-dialog"
    >
      <div className="form-steps">
        <span className="current">
          <i>{step === 2 ? <Check size={12} /> : '1'}</i>Detalhes
        </span>
        <b />
        <span className={step === 2 ? 'current' : ''}>
          <i>2</i>Localização e envio
        </span>
      </div>
      <form onSubmit={submit}>
        <div className="dialog-content form-content" key={step}>
          {step === 1 ? (
            <>
              <PhotoField
                value={photo}
                onChange={(v) => {
                  setPhoto(v);
                  setError('');
                }}
              />
              <label className="field-label">
                Título da ocorrência
                <input
                  required
                  minLength={3}
                  maxLength={90}
                  value={title}
                  onChange={(e) => setTitle(e.target.value)}
                  placeholder="Ex.: Buraco na Rua das Flores"
                />
              </label>
              <div className={existing ? 'two-fields' : ''}>
                <label className="field-label">
                  Categoria
                  <select
                    aria-label="Categoria"
                    value={category}
                    onChange={(e) => setCategory(e.target.value as Category)}
                  >
                    {categories.map((c) => (
                      <option key={c}>{c}</option>
                    ))}
                  </select>
                </label>
                {existing && (
                  <label className="field-label">
                    Situação
                    <select
                      aria-label="Situação"
                      value={status}
                      onChange={(e) => setStatus(e.target.value as ReportStatus)}
                    >
                      {Object.entries(statusLabels).map(([k, v]) => (
                        <option key={k} value={k}>
                          {v}
                        </option>
                      ))}
                    </select>
                  </label>
                )}
              </div>
              <label className="field-label">
                Descrição
                <textarea
                  required
                  minLength={10}
                  maxLength={2000}
                  rows={3}
                  value={description}
                  onChange={(e) => setDescription(e.target.value)}
                  placeholder="Conte o que você observou no local..."
                />
              </label>
            </>
          ) : (
            <>
              <div className="form-summary">
                <img src={photo} alt="Foto do registro" />
                <div>
                  <small>{category}</small>
                  <strong>{title}</strong>
                </div>
                <CheckCheck size={19} />
              </div>
              <div className="location-intro">
                <span className="location-symbol">
                  <Navigation size={23} />
                </span>
                <div>
                  <h3>Onde está o problema?</h3>
                  <p>Adicione um endereço e a posição no mapa.</p>
                </div>
              </div>
              <label className="field-label">
                Endereço ou ponto de referência
                <div className="input-icon">
                  <MapPin size={16} />
                  <input
                    required
                    minLength={3}
                    maxLength={160}
                    value={address}
                    onChange={(e) => setAddress(e.target.value)}
                    placeholder="Rua, número e bairro"
                  />
                </div>
              </label>
              <div className="gps-box">
                <div className="gps-title">
                  <Crosshair size={17} />
                  <strong>Coordenadas de localização</strong>
                </div>
                {lat && lng && !manual && (
                  <div className="coordinates">
                    <span>
                      Latitude<b>{lat}</b>
                    </span>
                    <span>
                      Longitude<b>{lng}</b>
                    </span>
                  </div>
                )}
                {accuracy !== null && !manual && (
                  <small className="gps-accuracy">
                    GPS capturado · precisão de {Math.round(accuracy)} m
                  </small>
                )}
                <button
                  type="button"
                  className="secondary-button gps-button"
                  disabled={locating || busy}
                  onClick={locate}
                >
                  {locating ? <Spinner size={16} /> : <LocateFixed size={16} />}
                  {locating
                    ? 'Obtendo localização...'
                    : lat && lng
                      ? 'Atualizar pelo GPS'
                      : 'Usar meu GPS'}
                </button>
                <button
                  type="button"
                  className="manual-link"
                  onClick={() => {
                    setManual(!manual);
                    setAccuracy(null);
                  }}
                >
                  {manual ? 'Ocultar campos manuais' : 'Informar coordenadas manualmente'}
                </button>
                {manual && (
                  <div className="two-fields coordinate-inputs">
                    <label className="field-label">
                      Latitude
                      <input
                        value={lat}
                        onChange={(e) => setLat(e.target.value)}
                        inputMode="decimal"
                        placeholder="-25.433100"
                        required
                      />
                    </label>
                    <label className="field-label">
                      Longitude
                      <input
                        value={lng}
                        onChange={(e) => setLng(e.target.value)}
                        inputMode="decimal"
                        placeholder="-49.273600"
                        required
                      />
                    </label>
                  </div>
                )}
              </div>
              <label className="notify-choice">
                <Bell size={17} />
                <span>Notificar neste dispositivo ao salvar</span>
                <input
                  type="checkbox"
                  checked={notify}
                  disabled={asking || busy}
                  onChange={(e) => toggleNotify(e.target.checked)}
                />
              </label>
              {notificationHint && (
                <p className="field-help" role="status">
                  {notificationHint}
                </p>
              )}
              <p className="privacy-note">
                {user.mode === 'cloud'
                  ? 'A foto terá um link público. Evite expor rostos, placas e dados pessoais.'
                  : 'Modo local: o registro e a foto serão salvos apenas neste dispositivo.'}
              </p>
            </>
          )}
          <ErrorNotice text={error} />
        </div>
        <div className="dialog-actions">
          <button
            type="button"
            className="text-button muted-button"
            disabled={busy}
            onClick={() => {
              if (step === 1) onClose();
              else {
                setStep(1);
                setError('');
              }
            }}
          >
            {step === 2 && <ArrowLeft size={15} />}
            {step === 1 ? 'Cancelar' : 'Voltar'}
          </button>
          <button className="primary-button" type="submit" disabled={busy || locating || asking}>
            {busy ? (
              <>
                <Spinner />
                Salvando...
              </>
            ) : step === 1 ? (
              <>
                Continuar
                <ArrowRight size={16} />
              </>
            ) : (
              <>
                <Send size={15} />
                {existing ? 'Salvar alterações' : 'Registrar ocorrência'}
              </>
            )}
          </button>
        </div>
      </form>
    </Dialog>
  );
}
