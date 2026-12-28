// Runs supabase/schema.sql on a local Postgres with a stand-in for Supabase's sign-in,
// to check the table rules. It does not test a real Supabase project.
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { test } from "node:test";
import { PGlite } from "@electric-sql/pglite";

const A = "00000000-0000-0000-0000-00000000000a";
const B = "00000000-0000-0000-0000-00000000000b";

test("each visitor sees and changes only their own actions", async () => {
  const db = new PGlite();
  await db.exec(`
    create role authenticated;
    create schema auth;
    create table auth.users (id uuid primary key);
    create function auth.uid() returns uuid language sql stable
      as $$ select nullif(current_setting('test.uid', true), '')::uuid $$;
    grant usage on schema auth to authenticated;
    insert into auth.users values ('${A}'), ('${B}');
  `);
  await db.exec(readFileSync("supabase/schema.sql", "utf8"));
  const as = (user: string) => db.exec(`reset role; set test.uid = '${user}'; set role authenticated;`);
  const add = (id: string, type = "done") => db.query("insert into public.actions (id, item_id, type) values ($1, 'EM-12', $2)", [id, type]);
  const count = async () => (await db.query("select * from public.actions")).rows.length;

  await as(A);
  await add("11111111-1111-1111-1111-111111111111");
  assert.equal(await count(), 1);
  await assert.rejects(add("22222222-2222-2222-2222-222222222222", "delete-everything"), /check constraint/);

  await as(B);
  assert.equal(await count(), 0, "another visitor's row is visible");
  await db.exec("delete from public.actions");
  await assert.rejects(
    db.query(`insert into public.actions (id, user_id, item_id, type) values ('33333333-3333-3333-3333-333333333333', '${A}', 'EM-12', 'done')`),
    /row-level security/,
  );

  await as(A);
  assert.equal(await count(), 1, "another visitor deleted the row");
});
