export type CatalogKind = 'author' | 'work';

export type CatalogItem = {
  title: string;
  slug: string;
  kind: CatalogKind;
  imagePath: string | null;
  meta: string | null;
  detail?: string | null;
  note?: string | null;
};

export type CatalogGroup = {
  id: string;
  name: string;
  slug: string;
  country_code: string;
};

export type CatalogDetail = {
  item: CatalogItem;
  subtitle: string | null;
  description: string | null;
  facts: { label: string; value: string }[];
  related: CatalogItem[];
  groups: { group: CatalogGroup & { flag_path: string | null }; note: string | null }[];
  purchaseUrl?: string | null;
};

export const catalogLabels = {
  author: { segment: 'authors', singular: 'Autor', plural: 'Autores', icon: 'lucide:user-round' },
  work: { segment: 'works', singular: 'Obra', plural: 'Obras', icon: 'lucide:book-open' },
} as const;

const workTypeLabels: Record<string, string> = {
  book: 'Livro',
  essay: 'Ensaio',
  article: 'Artigo',
  treatise: 'Tratado',
  manifesto: 'Manifesto',
  letter: 'Carta',
  speech: 'Discurso',
  video: 'Vídeo',
};

export const catalogCreditLabels: Record<string, string> = {
  author: 'Autoria',
  coauthor: 'Coautoria',
  editor: 'Edição',
  translator: 'Tradução',
};

export function catalogItemPath(country: string, kind: CatalogKind, slug: string) {
  return `/${encodeURIComponent(country)}/${catalogLabels[kind].segment}/${encodeURIComponent(slug)}`;
}

export function catalogGroupPath(group: CatalogGroup) {
  return `/${encodeURIComponent(group.country_code)}/${group.slug.split('/').map(encodeURIComponent).join('/')}`;
}

export function catalogGroupListPath(group: CatalogGroup, kind: CatalogKind) {
  return `${catalogGroupPath(group)}/${catalogLabels[kind].segment}`;
}

export function readCatalogRoute(params: Record<string, string | string[] | undefined>) {
  const country = typeof params.country_code === 'string' ? params.country_code.toLowerCase() : '';
  const slug = Array.isArray(params.slug) ? params.slug.join('/') : params.slug ?? '';
  return { country, slug };
}

export function formatCatalogYear(year: number | null) {
  if (year === null) return null;
  return year < 0 ? `${Math.abs(year)} a.C.` : String(year);
}

export function formatCatalogWorkType(type: string) {
  return workTypeLabels[type] ?? 'Outra obra';
}

export function catalogFact(label: string, value: string | null) {
  return value ? [{ label, value }] : [];
}

export function catalogLanguageName(language: string | null) {
  return language && /^[a-z]{2,3}$/.test(language)
    ? new Intl.DisplayNames('pt-BR', { type: 'language' }).of(language) ?? language
    : language;
}

export function catalogPurchaseUrl(value: string | null) {
  if (!value) return null;
  try {
    const url = new URL(value);
    return url.protocol === 'https:' ? url.href : null;
  } catch {
    return null;
  }
}
