export function formatArticleDate(iso: string): string {
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return '';
  return d.toLocaleDateString('en-US', { year: 'numeric', month: 'long', day: 'numeric' });
}

/** JSON-LD may arrive as one object or a list; always hand back a list of objects. */
export function normalizeJsonLd(value: unknown): object[] {
  if (!value) return [];
  const list = Array.isArray(value) ? value : [value];
  return list.filter((v): v is object => !!v && typeof v === 'object');
}
