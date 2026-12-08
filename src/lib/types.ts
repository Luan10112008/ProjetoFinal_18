export const categories = [
  'Infraestrutura',
  'Iluminação',
  'Limpeza urbana',
  'Arborização',
  'Mobilidade',
  'Outros',
] as const;
export type Category = (typeof categories)[number];
export type ReportStatus = 'open' | 'review' | 'resolved';
export const statusLabels: Record<ReportStatus, string> = {
  open: 'Aberta',
  review: 'Em análise',
  resolved: 'Resolvida',
};

export interface Report {
  id: string;
  user_id: string;
  protocol: number;
  title: string;
  description: string;
  category: Category;
  status: ReportStatus;
  address: string;
  latitude: number;
  longitude: number;
  photo_url: string;
  photo_path: string | null;
  created_at: string;
  updated_at: string;
}

export type ReportInput = Pick<
  Report,
  | 'title'
  | 'description'
  | 'category'
  | 'status'
  | 'address'
  | 'latitude'
  | 'longitude'
  | 'photo_url'
>;
export interface Citizen {
  id: string;
  name: string;
  email: string;
  mode: 'demo' | 'local' | 'cloud';
}
export type Page = 'inicio' | 'ocorrencias' | 'mapa';
export interface Filters {
  search: string;
  category: string;
  order: 'new' | 'old';
}
export const defaultFilters: Filters = { search: '', category: '', order: 'new' };
export const protocol = (r: Report) => `UC-${String(r.protocol).padStart(4, '0')}`;
export const shortDate = (value: string) =>
  new Intl.DateTimeFormat('pt-BR', { day: '2-digit', month: 'short', year: 'numeric' })
    .format(new Date(value))
    .replace(/ de /g, ' ');
export function errorMessage(error: unknown) {
  const message =
    error && typeof error === 'object' && 'message' in error ? String(error.message) : '';
  if (/fetch|network|load failed/i.test(message))
    return 'Não foi possível conectar. Verifique sua conexão e tente novamente.';
  if (/invalid login|invalid_credentials/i.test(message)) return 'E-mail ou senha incorretos.';
  if (/email not confirmed/i.test(message)) return 'Confirme seu e-mail antes de entrar.';
  if (/already registered/i.test(message)) return 'Este e-mail já possui uma conta.';
  if (/rate limit/i.test(message))
    return 'Muitas tentativas. Aguarde um momento e tente novamente.';
  if (/bucket not found|relation .* does not exist|schema cache/i.test(message))
    return 'O banco ainda não foi preparado. Execute supabase/schema.sql no seu projeto Supabase.';
  if (/row-level security|permission denied for/i.test(message))
    return 'Acesso não autorizado. Confira sua sessão e as políticas RLS.';
  if (/quota/i.test(message)) return 'O armazenamento está cheio. Libere espaço e tente novamente.';
  return message || 'Não foi possível concluir. Tente novamente.';
}
