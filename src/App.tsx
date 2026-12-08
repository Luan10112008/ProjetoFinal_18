import { useEffect, useState } from 'react';
import { CheckCircle2, CircleHelp, Info, MapPinCheck, X } from 'lucide-react';
import { useSession } from './lib/auth';
import { listReports, removeReport, saveReport } from './lib/backend';
import { notifySaved } from './lib/device';
import {
  errorMessage,
  protocol,
  type Citizen,
  type Page,
  type Report,
  type ReportInput,
} from './lib/types';
import { Header } from './components/Header';
import { Hero, ReportCollection } from './components/Dashboard';
import { AuthScreen } from './components/AuthScreen';
import { Brand, ErrorNotice, Spinner } from './components/UI';
import { ReportForm } from './components/ReportForm';
import { ReportDetails } from './components/ReportDetails';
import { MapPage } from './components/MapPage';
import { HelpDialog, ProfileDialog } from './components/AccountDialogs';

function currentPage(): Page {
  const hash = window.location.hash.replace(/^#\/?/, '');
  return hash === 'mapa' || hash === 'ocorrencias' ? hash : 'inicio';
}

function Workspace({
  user,
  signOut,
  updateName,
}: {
  user: Citizen;
  signOut: () => Promise<void>;
  updateName: (name: string) => Promise<void>;
}) {
  const [page, setPage] = useState<Page>(currentPage);
  const [reports, setReports] = useState<Report[]>([]);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState('');
  const [reload, setReload] = useState(0);
  const [selected, setSelected] = useState<Report | null>(null);
  const [editor, setEditor] = useState<{ existing?: Report } | null>(null);
  const [dialog, setDialog] = useState<'help' | 'profile' | null>(null);
  const [mapFocus, setMapFocus] = useState<string>();
  const [collectionKey, setCollectionKey] = useState(0);
  const [toast, setToast] = useState<{ text: string; warning?: boolean } | null>(null);
  useEffect(() => {
    let active = true;
    setLoading(true);
    setLoadError('');
    listReports(user)
      .then((rows) => {
        if (active) setReports(rows);
      })
      .catch((e) => {
        if (active) setLoadError(errorMessage(e));
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, [user.id, user.mode, reload]);
  useEffect(() => {
    const onHash = () => {
      setPage(currentPage());
      setSelected(null);
      setEditor(null);
      setDialog(null);
    };
    window.addEventListener('hashchange', onHash);
    if (location.hash === '#/entrar') history.replaceState(null, '', '#/inicio');
    return () => window.removeEventListener('hashchange', onHash);
  }, []);
  useEffect(() => {
    document.title = `UrbanCheck | ${{ inicio: 'Visão geral', ocorrencias: 'Minhas ocorrências', mapa: 'Mapa de ocorrências' }[page]}`;
  }, [page]);
  useEffect(() => {
    if (!toast) return;
    const timer = setTimeout(() => setToast(null), toast.warning ? 8500 : 4500);
    return () => clearTimeout(timer);
  }, [toast]);
  function navigate(next: Page) {
    setPage(next);
    setSelected(null);
    setEditor(null);
    window.location.hash = `/${next}`;
    window.scrollTo({ top: 0, behavior: 'instant' });
  }
  const create = () => {
    setSelected(null);
    setEditor({});
  };
  async function save(input: ReportInput, notify: boolean) {
    const editing = editor?.existing;
    const { report, warning } = await saveReport(user, input, editing);
    setReports((previous) => [report, ...previous.filter((r) => r.id !== report.id)]);
    setEditor(null);
    setCollectionKey((x) => x + 1);
    setToast({
      text:
        warning ||
        `${protocol(report)}: ocorrência ${editing ? 'atualizada' : 'registrada'} com sucesso.`,
      warning: !!warning,
    });
    if (notify) {
      const delivered = await notifySaved(
        'UrbanCheck',
        `${protocol(report)}: ${report.title}. Registro ${editing ? 'atualizado' : 'salvo'}.`,
      ).catch(() => false);
      if (!delivered)
        setToast({
          text: 'Ocorrência salva. A notificação do dispositivo não pôde ser exibida.',
          warning: true,
        });
    }
  }
  async function remove() {
    if (!selected) return;
    const warning = await removeReport(user, selected);
    setReports((previous) => previous.filter((r) => r.id !== selected.id));
    setSelected(null);
    setToast({ text: warning || 'Ocorrência e fotografia excluídas.', warning: !!warning });
  }
  return (
    <div className="app-shell">
      <a
        href="#conteudo"
        className="skip-link"
        onClick={(e) => {
          e.preventDefault();
          document.getElementById('conteudo')?.focus();
        }}
      >
        Pular para o conteúdo
      </a>
      <Header
        user={user}
        page={page}
        reports={reports}
        navigate={(next) => {
          setMapFocus(undefined);
          navigate(next);
        }}
        onProfile={() => setDialog('profile')}
        onHelp={() => setDialog('help')}
        onLogout={async () => {
          try {
            await signOut();
            window.location.hash = '/entrar';
          } catch (e) {
            setToast({ text: errorMessage(e), warning: true });
          }
        }}
        onSelect={setSelected}
      />
      <main id="conteudo" tabIndex={-1} className="shell main-content">
        {page === 'inicio' && <Hero onCreate={create} />}
        {page !== 'mapa' ? (
          <ReportCollection
            key={`${page}-${collectionKey}`}
            all={page === 'ocorrencias'}
            reports={reports}
            loading={loading}
            error={loadError}
            onRetry={() => setReload((v) => v + 1)}
            onCreate={create}
            onViewAll={() => navigate('ocorrencias')}
            onSelect={setSelected}
          />
        ) : loading ? (
          <div className="loading-state">
            <Spinner />
            Carregando mapa...
          </div>
        ) : loadError ? (
          <div className="empty-state">
            <ErrorNotice text={loadError} />
            <button className="secondary-button" onClick={() => setReload((v) => v + 1)}>
              Tentar novamente
            </button>
          </div>
        ) : (
          <MapPage reports={reports} focus={mapFocus} onSelect={setSelected} onCreate={create} />
        )}
      </main>
      <footer className="site-footer">
        <div className="shell footer-inner">
          <div className="footer-brand">
            <MapPinCheck size={17} />
            <strong>UrbanCheck</strong>
            <span className="footer-separator">/</span>
            <span>Cidadania em ação</span>
          </div>
          <div className="footer-right">
            <span className="mode-label">
              <i />
              {user.mode === 'demo'
                ? 'Modo demonstração'
                : user.mode === 'local'
                  ? 'Armazenamento local'
                  : 'Dados na nuvem'}
            </span>
            <button onClick={() => setDialog('help')}>
              <CircleHelp size={14} />
              Ajuda
            </button>
          </div>
        </div>
      </footer>
      {editor && (
        <ReportForm
          user={user}
          existing={editor.existing}
          onClose={() => setEditor(null)}
          onSave={save}
        />
      )}
      {selected && (
        <ReportDetails
          report={selected}
          onClose={() => setSelected(null)}
          onEdit={() => {
            setEditor({ existing: selected });
            setSelected(null);
          }}
          onDelete={remove}
          onMap={() => {
            setMapFocus(selected.id);
            navigate('mapa');
          }}
        />
      )}
      {dialog === 'profile' && (
        <ProfileDialog
          user={user}
          onClose={() => setDialog(null)}
          onSave={async (name) => {
            await updateName(name);
            setDialog(null);
            setToast({ text: 'Seu perfil foi atualizado.' });
          }}
        />
      )}
      {dialog === 'help' && <HelpDialog user={user} onClose={() => setDialog(null)} />}
      {toast && (
        <div className={`toast ${toast.warning ? 'toast-warning' : ''}`} role="status">
          {toast.warning ? <Info size={19} /> : <CheckCircle2 size={19} />}
          <span>{toast.text}</span>
          <button aria-label="Fechar mensagem" onClick={() => setToast(null)}>
            <X size={15} />
          </button>
        </div>
      )}
    </div>
  );
}

export default function App() {
  const session = useSession();
  if (session.loading)
    return (
      <main className="app-loading">
        <Brand />
        <Spinner />
      </main>
    );
  if (!session.user)
    return (
      <AuthScreen
        onAuthenticate={session.authenticate}
        onDemo={session.enterDemo}
        initialError={session.sessionError}
      />
    );
  return (
    <Workspace
      key={session.user.id}
      user={session.user}
      signOut={session.signOut}
      updateName={session.updateName}
    />
  );
}
