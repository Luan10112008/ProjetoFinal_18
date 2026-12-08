import { useState, type FormEvent } from 'react';
import { Camera, Check, Cloud, Database, HardDrive, LocateFixed, MapPin } from 'lucide-react';
import { bucket, table } from '../lib/backend';
import { errorMessage, type Citizen } from '../lib/types';
import { Dialog, ErrorNotice, initials, Spinner } from './UI';
import { DeliveryFiles } from './DeliveryFiles';

export function ProfileDialog({
  user,
  onClose,
  onSave,
}: {
  user: Citizen;
  onClose: () => void;
  onSave: (name: string) => Promise<void>;
}) {
  const [name, setName] = useState(user.name);
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);
  async function submit(e: FormEvent) {
    e.preventDefault();
    if (name.trim().length < 2) {
      setError('Informe um nome com pelo menos duas letras.');
      return;
    }
    setBusy(true);
    try {
      await onSave(name.trim());
    } catch (e) {
      setError(errorMessage(e));
    } finally {
      setBusy(false);
    }
  }
  return (
    <Dialog
      title="Meu perfil"
      eyebrow="CONTA DO CIDADÃO"
      onClose={onClose}
      busy={busy}
      className="small-dialog"
    >
      <form onSubmit={submit}>
        <div className="dialog-content form-content">
          <div className="profile-summary">
            <span className="avatar large">{initials(user.name)}</span>
            <div>
              <strong>{user.name}</strong>
              <small>
                {user.mode === 'cloud'
                  ? 'Conta conectada ao Supabase'
                  : user.mode === 'demo'
                    ? 'Perfil de demonstração'
                    : 'Conta local neste dispositivo'}
              </small>
            </div>
          </div>
          <label className="field-label">
            Nome completo
            <input
              required
              minLength={2}
              maxLength={60}
              value={name}
              onChange={(e) => setName(e.target.value)}
            />
          </label>
          <label className="field-label">
            E-mail
            <input value={user.email} readOnly className="readonly" />
          </label>
          <ErrorNotice text={error} />
        </div>
        <div className="dialog-actions">
          <button className="text-button muted-button" type="button" onClick={onClose}>
            Cancelar
          </button>
          <button className="primary-button" disabled={busy}>
            {busy ? <Spinner /> : <Check size={16} />}Salvar perfil
          </button>
        </div>
      </form>
    </Dialog>
  );
}

export function HelpDialog({ user, onClose }: { user: Citizen; onClose: () => void }) {
  return (
    <Dialog title="Ajuda e conexão" eyebrow="URBANCHECK" onClose={onClose} className="small-dialog">
      <div className="dialog-content help-content">
        <div className="connection-state">
          {user.mode === 'cloud' ? <Cloud size={22} /> : <HardDrive size={22} />}
          <div>
            <strong>
              {user.mode === 'cloud' ? 'Conectado ao Supabase' : 'Armazenamento local'}
            </strong>
            <p>
              {user.mode === 'cloud'
                ? 'Os registros são protegidos pela sua conta e pelas políticas RLS.'
                : 'Os dados ficam somente neste navegador. Nenhum registro é enviado à prefeitura ou à nuvem.'}
            </p>
          </div>
        </div>
        <h3>Como registrar</h3>
        <div className="help-row">
          <Camera size={18} />
          <p>
            <strong>Fotografe o problema.</strong> Use a câmera ou escolha uma imagem do
            dispositivo.
          </p>
        </div>
        <div className="help-row">
          <LocateFixed size={18} />
          <p>
            <strong>Adicione a localização.</strong> Permita o GPS ou informe as coordenadas
            manualmente.
          </p>
        </div>
        <div className="help-row">
          <MapPin size={18} />
          <p>
            <strong>Acompanhe seu registro.</strong> Abra uma ocorrência para ver os detalhes,
            editar ou excluir.
          </p>
        </div>
        <details className="help-details">
          <summary>
            <Database size={15} />
            Configuração do projeto
          </summary>
          <p>
            Execute <code>supabase/schema.sql</code> no SQL Editor. Copie <code>.env.example</code>{' '}
            para <code>.env.local</code>, preencha a URL e a chave pública e reinicie o Vite.
          </p>
          <p>
            Tabela: <code>{table}</code>
            <br />
            Bucket: <code>{bucket}</code>
          </p>
          <p>
            No VS Code, execute <code>npm ci</code> e <code>npm run dev</code> no terminal. Abra o
            endereço Local informado. Não use Live Server para abrir o código-fonte React.
          </p>
          <p>
            O passo a passo para o APK está em <code>README.md</code>.
          </p>
        </details>
        <DeliveryFiles />
      </div>
      <div className="dialog-actions justify-end">
        <button className="primary-button" onClick={onClose}>
          Entendi
          <Check size={16} />
        </button>
      </div>
    </Dialog>
  );
}
