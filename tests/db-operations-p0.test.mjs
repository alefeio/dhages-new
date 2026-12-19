import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { setPrivateNoStore, setPublicContentCache } from "../src/lib/publicCache.ts";

const read = name => readFileSync(new URL("../" + name, import.meta.url), "utf8");

test("admin guard checks signed session and ADMIN role, fails closed, never caches", () => {
  const helper = read("src/lib/adminApi.ts");
  assert.match(helper, /getServerSession\(req, res, authOptions\)/);
  assert.match(helper, /session\.user\?\.role !== "ADMIN"/);
  assert.match(helper, /res\.status\(401\)/);
  assert.match(helper, /res\.status\(403\)/);
  assert.match(helper, /private, no-store/);
  assert.match(helper, /catch \(error\)[\s\S]*return false/);
});

test("export, dashboard, upload and admin-only CRUD fail closed before database/upload work", () => {
  for (const p of ["export-subscribers.ts", "dashboard/pacotes-stats.ts", "crud/pacotes.ts", "crud/faqs.ts", "upload.ts"]) {
    const s = read("src/pages/api/" + p);
    const handler = s.slice(s.indexOf("export default async function"));
    assert.match(handler, /^export default async function[^\n]*\n\s*if \(!\(await requireAdminApi\(req, res\)\)\) return;/, p);
  }
});

test("public GETs keep access but mutations require admin before handler work", () => {
  for (const p of ["crud/destinos.ts", "crud/banner.ts", "crud/gallery.ts"]) {
    const s = read("src/pages/api/" + p);
    const handler = s.slice(s.indexOf("export default async function"));
    assert.match(handler, /req\.method !== 'GET' && !\(await requireAdminApi\(req, res\)\)/, p);
    assert.ok(handler.indexOf("requireAdminApi(req, res)") < handler.indexOf("prisma."), p);
  }
});

test("legacy view and like perform one atomic increment rather than read-modify-write", () => {
  for (const field of ["view", "like"]) {
    const s = read("src/pages/api/stats/item-" + field + ".ts");
    assert.doesNotMatch(s, /findUnique|new PrismaClient|\$disconnect/);
    assert.match(s, new RegExp(field + ": \\{ increment: 1 \\}"));
    assert.match(s, /P2025/);
  }
});

test("shared links query a targeted record without self-HTTP/full catalog", () => {
  const dest = read("src/pages/share/[destinoSlug]/index.tsx");
  const pkg = read("src/pages/share/[destinoSlug]/[pacoteSlug].tsx");
  assert.match(dest, /prisma\.destino\.findUnique/);
  assert.match(dest, /where: \{ slug: destinoSlug \}/);
  assert.match(pkg, /prisma\.pacote\.findFirst/);
  assert.match(pkg, /slug: pacoteSlug, destino: \{ slug: destinoSlug \}/);
  for (const s of [dest,pkg]) assert.doesNotMatch(s, /fetch\(API_URL\)|prisma\.destino\.findMany/);
});

test("home/catalog cache valid props briefly; live availability stays uncached", () => {
  const res = { setHeader: (_,v) => res.header = v };
  setPrivateNoStore(res); assert.match(res.header,/no-store/);
  setPublicContentCache(res); assert.match(res.header,/max-age=0, s-maxage=30/);
  for (const p of ["src/pages/index.tsx","src/pages/catalogo/index.tsx"]) {
    const s = read(p);
    assert.match(s,/setPrivateNoStore\(res\)/);
    assert.match(s,/setPublicContentCache\(res\)/);
    assert.doesNotMatch(s,/new PrismaClient|\$disconnect/);
  }
  assert.doesNotMatch(read("src/pages/api/search/availability.ts"),/setPublicContentCache|s-maxage/);
});

test("package detail keeps 60s ISR but avoids full pre-build and 404 on database error", () => {
  const s = read("src/pages/pacotes/[destinoId]/[pacoteSlug].tsx");
  assert.match(s,/paths: \[\], fallback: 'blocking'/);
  assert.match(s,/revalidate: 60/);
  assert.doesNotMatch(s,/prisma\.pacote\.findMany/);
  assert.match(s,/console\.error\('Erro em getStaticProps:', error\);\s*throw error/);
});
