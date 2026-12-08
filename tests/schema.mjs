import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { PGlite } from '@electric-sql/pglite';

// A local PostgreSQL engine exercises the migration without cloud credentials.
// Only Supabase's pre-existing auth/storage schemas are provided as fixtures.
const db = new PGlite();
const a = '00000000-0000-4000-8000-000000000001';
const b = '00000000-0000-4000-8000-000000000002';
try {
  await db.exec(`
    create role anon; create role authenticated;
    create schema auth; create schema storage;
    create table auth.users (id uuid primary key);
    create function auth.uid() returns uuid language sql stable as
      $$ select nullif(current_setting('request.jwt.claim.sub', true), '')::uuid $$;
    create table storage.buckets (id text primary key, name text, public boolean, file_size_limit bigint, allowed_mime_types text[]);
    create table storage.objects (id uuid primary key default gen_random_uuid(), bucket_id text, name text);
    create function storage.foldername(text) returns text[] language sql immutable as
      $$ select (string_to_array($1, '/'))[1:array_length(string_to_array($1, '/'), 1)-1] $$;
    alter table storage.objects enable row level security;
    grant usage on schema auth, storage to authenticated;
    grant select, insert, update, delete on storage.objects to authenticated;
    insert into auth.users values ('${a}'), ('${b}');
  `);
  const schema = await readFile(new URL('../supabase/schema.sql', import.meta.url), 'utf8');
  await db.exec(schema);
  await db.exec(schema);
  assert.equal((await db.query('select public from storage.buckets')).rows[0].public, true);
  await db.exec(`set role authenticated; set request.jwt.claim.sub = '${a}';`);
  const insert = `insert into public.ocorrencias (user_id,title,description,category,status,address,latitude,longitude,photo_url,photo_path)
    values ($1,'Piso danificado','Descrição de teste do registro','Infraestrutura','open','Rua de teste, 10',-25.43,-49.27,'https://example.test/photo.jpg',$2) returning id`;
  const {
    rows: [record],
  } = await db.query(insert, [a, `${a}/foto.jpg`]);
  await db.query('insert into storage.objects (bucket_id,name) values ($1,$2)', [
    'ocorrencias-fotos',
    `${a}/foto.jpg`,
  ]);
  await db.query("update public.ocorrencias set status='resolved' where id=$1", [record.id]);
  assert.equal(
    (await db.query('select status from public.ocorrencias')).rows[0].status,
    'resolved',
  );
  await db.exec(`set request.jwt.claim.sub = '${b}'`);
  assert.equal((await db.query('select * from public.ocorrencias')).rows.length, 0);
  assert.equal((await db.query('select * from storage.objects')).rows.length, 0);
  assert.equal((await db.query('delete from public.ocorrencias returning id')).rows.length, 0);
  assert.equal(
    (await db.query("update public.ocorrencias set title='Alteração' returning id")).rows.length,
    0,
  );
  await assert.rejects(db.query(insert, [a, `${a}/outra.jpg`]), /row-level security/);
  await assert.rejects(
    db.query('insert into storage.objects (bucket_id,name) values ($1,$2)', [
      'ocorrencias-fotos',
      `${a}/outra.jpg`,
    ]),
    /row-level security/,
  );
  await db.exec(`set request.jwt.claim.sub = '${a}';`);
  assert.equal((await db.query('delete from public.ocorrencias returning id')).rows.length, 1);
  assert.equal((await db.query('delete from storage.objects returning id')).rows.length, 1);
  await db.exec('reset role; set role anon;');
  await assert.rejects(db.query('select * from public.ocorrencias'), /permission denied/);
  console.log(
    'SQL validado: migração repetível, CRUD do proprietário, isolamento RLS entre duas contas e bloqueio de acesso anônimo.',
  );
} finally {
  await db.close();
}
