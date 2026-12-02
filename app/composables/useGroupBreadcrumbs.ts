import type { Database } from '~/types/supabase';

export type GroupBreadcrumb = {
  key: string;
  name: string;
  to: string | null;
};

type BreadcrumbGroup = Pick<Database['public']['Tables']['groups']['Row'],
  'id' | 'name' | 'slug' | 'country_code' | 'parent_group_id'>;

export function useGroupBreadcrumbs() {
  const supabase = useSupabaseClient<Database>();

  async function buildGroupBreadcrumbs(group: BreadcrumbGroup, pages: GroupBreadcrumb[] = []): Promise<GroupBreadcrumb[]> {
    const ancestors: GroupBreadcrumb[] = [];
    let parentId = group.parent_group_id;

    for (let depth = 0; parentId && depth < 8; depth++) {
      const { data, error } = await supabase.from('groups')
        .select('id, name, slug, country_code, parent_group_id')
        .eq('id', parentId).maybeSingle();
      if (error || !data) break;
      ancestors.unshift({ key: data.id, name: data.name, to: `/${data.country_code}/${data.slug}` });
      parentId = data.parent_group_id;
    }

    return [
      { key: 'categories-root', name: 'Categorias', to: '/categories' },
      ...ancestors,
      { key: group.id, name: group.name, to: pages.length ? `/${group.country_code}/${group.slug}` : null },
      ...pages,
    ];
  }

  return { buildGroupBreadcrumbs };
}
