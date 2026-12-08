import { createClient, type SupabaseClient } from '@supabase/supabase-js';
import { get, set, update } from 'idb-keyval';
import { seedReports } from './seed';
import type { Citizen, Report, ReportInput } from './types';

const url = String(import.meta.env.VITE_SUPABASE_URL || '').trim();
const key = String(
  import.meta.env.VITE_SUPABASE_PUBLISHABLE_KEY || import.meta.env.VITE_SUPABASE_ANON_KEY || '',
).trim();
export const table = import.meta.env.VITE_SUPABASE_TABLE || 'ocorrencias';
export const bucket = import.meta.env.VITE_SUPABASE_BUCKET || 'ocorrencias-fotos';
export let supabase: SupabaseClient | null = null;
export let configError = '';
if (url || key) {
  try {
    if (!url || !key || !/^https?:\/\//.test(url) || key.startsWith('sb_secret_'))
      throw new Error();
    if (key.split('.').length === 3 && JSON.parse(atob(key.split('.')[1])).role === 'service_role')
      throw new Error();
    supabase = createClient(url, key);
  } catch {
    configError =
      'Configuração do Supabase inválida. Confira a URL e a chave pública no .env.local e reinicie o Vite.';
  }
}

const localKey = (id: string) => `urbancheck:reports:${id}`;

export async function listReports(user: Citizen): Promise<Report[]> {
  if (user.mode === 'cloud') {
    if (!supabase) throw new Error('Conexão com o Supabase indisponível.');
    const reports: Report[] = [];
    for (let offset = 0; ; offset += 500) {
      const { data, error } = await supabase
        .from(table)
        .select('*')
        .eq('user_id', user.id)
        .order('created_at', { ascending: false })
        .order('id')
        .range(offset, offset + 499);
      if (error) throw error;
      reports.push(...(data as Report[]));
      if (data.length < 500) return reports;
    }
  }
  const saved = await get<Report[]>(localKey(user.id));
  if (saved) return saved;
  const initial = user.mode === 'demo' ? seedReports() : [];
  await set(localKey(user.id), initial);
  return initial;
}

export async function saveReport(
  user: Citizen,
  input: ReportInput,
  existing?: Report,
): Promise<{ report: Report; warning: string }> {
  if (existing && existing.user_id !== user.id)
    throw new Error('Esta ocorrência não pertence à sua conta.');
  const now = new Date().toISOString();
  if (user.mode !== 'cloud') {
    let saved!: Report;
    await update<Report[]>(localKey(user.id), (records = []) => {
      if (existing && !records.some((r) => r.id === existing.id))
        throw new Error('Esta ocorrência já foi excluída.');
      saved = {
        ...input,
        id: existing?.id || crypto.randomUUID(),
        user_id: user.id,
        protocol: existing?.protocol ?? Math.max(0, ...records.map((r) => r.protocol)) + 1,
        photo_path: null,
        created_at: existing?.created_at || now,
        updated_at: now,
      };
      return [saved, ...records.filter((r) => r.id !== saved.id)];
    });
    return { report: saved, warning: '' };
  }

  const db = supabase;
  if (!db) throw new Error('Conexão com o Supabase indisponível.');
  let photoPath = existing?.photo_path ?? null;
  let photoUrl = existing?.photo_url ?? '';
  let newUpload: string | null = null;
  if (input.photo_url !== existing?.photo_url) {
    if (!input.photo_url.startsWith('data:image/jpeg;'))
      throw new Error('Selecione uma fotografia válida.');
    const image = await (await fetch(input.photo_url)).blob();
    photoPath = `${user.id}/${crypto.randomUUID()}.jpg`;
    const { error } = await db.storage
      .from(bucket)
      .upload(photoPath, image, { contentType: 'image/jpeg', upsert: false });
    if (error) throw error;
    newUpload = photoPath;
    photoUrl = db.storage.from(bucket).getPublicUrl(photoPath).data.publicUrl;
  }
  const values = { ...input, photo_url: photoUrl, photo_path: photoPath, user_id: user.id };
  const write = existing
    ? db.from(table).update(values).eq('id', existing.id).eq('user_id', user.id)
    : db.from(table).insert(values);
  const { data, error } = await write.select('*').single();
  if (error) {
    // Compensate for an upload if the database rejects the new record.
    if (newUpload) await db.storage.from(bucket).remove([newUpload]);
    throw error;
  }
  let warning = '';
  if (newUpload && existing?.photo_path) {
    const result = await db.storage.from(bucket).remove([existing.photo_path]);
    if (result.error)
      warning = 'Registro salvo. A foto anterior ainda precisa ser removida do Storage.';
  }
  return { report: data as Report, warning };
}

export async function removeReport(user: Citizen, report: Report): Promise<string> {
  if (report.user_id !== user.id) throw new Error('Esta ocorrência não pertence à sua conta.');
  if (user.mode !== 'cloud') {
    await update<Report[]>(localKey(user.id), (records = []) =>
      records.filter((r) => r.id !== report.id),
    );
    return '';
  }
  if (!supabase) throw new Error('Conexão com o Supabase indisponível.');
  const { error } = await supabase
    .from(table)
    .delete()
    .eq('id', report.id)
    .eq('user_id', user.id)
    .select('id')
    .single();
  if (error) throw error;
  if (report.photo_path) {
    const removed = await supabase.storage.from(bucket).remove([report.photo_path]);
    if (removed.error)
      return 'Registro excluído. Não foi possível remover a fotografia do Storage.';
  }
  return '';
}
