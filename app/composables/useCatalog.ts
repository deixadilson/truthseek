import type { Database } from '~/types/supabase';
import {
  catalogCreditLabels, catalogFact, catalogLanguageName, catalogPurchaseUrl,
  formatCatalogWorkType, formatCatalogYear,
  type CatalogDetail, type CatalogItem,
} from '~/utils/catalog';

const authorFields = 'slug, name, portrait_path, nationality';
const authorYearFields = 'birth_year, death_year';
const workFields = 'slug, title, cover_image_path, work_type, publication_year';
const groupFields = 'id, name, slug, country_code';
const relatedGroupFields = `${groupFields}, flag_path`;

type AuthorPreview = Pick<Database['public']['Tables']['authors']['Row'],
  'slug' | 'name' | 'portrait_path' | 'nationality'>;
type AuthorYears = Pick<Database['public']['Tables']['authors']['Row'], 'birth_year' | 'death_year'>;
type WorkPreview = Pick<Database['public']['Tables']['works']['Row'],
  'slug' | 'title' | 'cover_image_path' | 'work_type' | 'publication_year'>;

function authorItem(author: AuthorPreview, note?: string | null): CatalogItem {
  return {
    kind: 'author', slug: author.slug, title: author.name,
    imagePath: author.portrait_path, meta: author.nationality, note,
  };
}

function formatAuthorYears(author: AuthorYears) {
  const birth = formatCatalogYear(author.birth_year);
  const death = formatCatalogYear(author.death_year);
  if (birth && death) return `${birth}–${death}`;
  if (birth) return `Nascimento em ${birth}`;
  return death ? `Falecimento em ${death}` : null;
}

function workItem(work: WorkPreview, note?: string | null): CatalogItem {
  return {
    kind: 'work', slug: work.slug, title: work.title, imagePath: work.cover_image_path,
    meta: [formatCatalogWorkType(work.work_type), formatCatalogYear(work.publication_year)]
      .filter(Boolean).join(' · '),
    note,
  };
}

export function useCatalog() {
  const supabase = useSupabaseClient<Database>();

  async function getGroup(country: string, slug: string) {
    const { data, error } = await supabase.from('groups')
      .select(`${relatedGroupFields}, cover_image_path, is_open, parent_group_id`)
      .eq('country_code', country).eq('slug', slug).eq('hidden', false).maybeSingle();
    if (error) throw error;
    return data;
  }

  async function getGroupAuthors(groupId: string, limit?: number): Promise<CatalogItem[]> {
    let query = supabase.from('author_groups')
      .select(`note, author:authors!inner(${authorFields}, ${authorYearFields}), group:groups!inner(hidden)`)
      .eq('group_id', groupId).eq('group.hidden', false)
      .order('sort_order').order('author_id');
    if (limit !== undefined) query = query.limit(limit);
    const { data, error } = await query;
    if (error) throw error;
    return data.map(({ author, note }) => ({
      ...authorItem(author, note),
      detail: formatAuthorYears(author),
    }));
  }

  async function getGroupWorks(groupId: string, limit?: number): Promise<CatalogItem[]> {
    let query = supabase.from('work_groups')
      .select(`note, work:works!inner(${workFields}, credits:work_authors(author_id, author:authors!inner(name))), group:groups!inner(hidden)`)
      .eq('group_id', groupId).eq('group.hidden', false)
      .in('work.credits.role', ['author', 'coauthor'])
      .order('sort_order').order('work_id')
      .order('sort_order', { referencedTable: 'work.credits' })
      .order('author_id', { referencedTable: 'work.credits' });
    if (limit !== undefined) query = query.limit(limit);
    const { data, error } = await query;
    if (error) throw error;
    return data.map(({ work, note }) => {
      const authors = new Map(work.credits.map(({ author_id, author }) => [author_id, author.name]));
      return { ...workItem(work, note), detail: [...authors.values()].join(', ') || null };
    });
  }

  async function countryExists(country: string) {
    const { data, error } = await supabase.from('countries').select('code')
      .eq('code', country).maybeSingle();
    if (error) throw error;
    return !!data;
  }

  async function getAuthor(country: string, slug: string): Promise<CatalogDetail | null> {
    const [countryFound, author] = await Promise.all([
      countryExists(country),
      supabase.from('authors')
        .select(`id, ${authorFields}, full_name, bio, ${authorYearFields}`)
        .eq('slug', slug).maybeSingle(),
    ]);
    if (author.error) throw author.error;
    const row = author.data;
    if (!countryFound || !row) return null;

    const [credits, groups] = await Promise.all([
      supabase.from('work_authors').select(`role, work:works!inner(${workFields})`)
        .eq('author_id', row.id).order('work_id').order('role'),
      supabase.from('author_groups').select(`note, group:groups!inner(${relatedGroupFields})`)
        .eq('author_id', row.id).eq('group.country_code', country).eq('group.hidden', false)
        .order('group_id'),
    ]);
    if (credits.error) throw credits.error;
    if (groups.error) throw groups.error;

    const works = new Map<string, { work: WorkPreview; roles: Set<string> }>();
    for (const { work, role } of credits.data) {
      const entry = works.get(work.slug) ?? { work, roles: new Set() };
      entry.roles.add(catalogCreditLabels[role] ?? role);
      works.set(work.slug, entry);
    }
    const related = [...works.values()].map(({ work, roles }) =>
      workItem(work, [...roles].join(' · ')),
    ).sort((a, b) => a.title.localeCompare(b.title, 'pt-BR'));

    return {
      item: authorItem(row),
      subtitle: row.full_name !== row.name ? row.full_name : null,
      description: row.bio,
      facts: [
        ...catalogFact('Nascimento', formatCatalogYear(row.birth_year)),
        ...catalogFact('Falecimento', formatCatalogYear(row.death_year)),
        ...catalogFact('Origem', row.nationality),
      ],
      related,
      groups: groups.data.sort((a, b) => a.group.name.localeCompare(b.group.name, 'pt-BR')),
    };
  }

  async function getWork(country: string, slug: string): Promise<CatalogDetail | null> {
    const [countryFound, work] = await Promise.all([
      countryExists(country),
      supabase.from('works')
        .select(`id, ${workFields}, original_title, original_language, summary, isbn, amazon_url`)
        .eq('slug', slug).maybeSingle(),
    ]);
    if (work.error) throw work.error;
    const row = work.data;
    if (!countryFound || !row) return null;

    const [credits, groups] = await Promise.all([
      supabase.from('work_authors').select(`role, author:authors!inner(${authorFields})`)
        .eq('work_id', row.id).order('sort_order').order('author_id').order('role'),
      supabase.from('work_groups').select(`note, group:groups!inner(${relatedGroupFields})`)
        .eq('work_id', row.id).eq('group.country_code', country).eq('group.hidden', false)
        .order('group_id'),
    ]);
    if (credits.error) throw credits.error;
    if (groups.error) throw groups.error;

    return {
      item: workItem(row),
      subtitle: row.original_title !== row.title ? row.original_title : null,
      description: row.summary,
      facts: [
        ...catalogFact('Tipo', formatCatalogWorkType(row.work_type)),
        ...catalogFact('Publicação', formatCatalogYear(row.publication_year)),
        ...catalogFact('Idioma original', catalogLanguageName(row.original_language)),
        ...catalogFact('ISBN', row.isbn),
      ],
      related: credits.data.map(({ author, role }) =>
        authorItem(author, catalogCreditLabels[role] ?? role),
      ),
      groups: groups.data.sort((a, b) => a.group.name.localeCompare(b.group.name, 'pt-BR')),
      purchaseUrl: catalogPurchaseUrl(row.amazon_url),
    };
  }

  return { getGroup, getGroupAuthors, getGroupWorks, getAuthor, getWork };
}
