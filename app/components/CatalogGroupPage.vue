<template>
  <div v-if="data" class="catalog-group-page">
    <GroupPageHeader :group="data.group" :breadcrumbs="data.breadcrumbs" :has-shortcuts="!!authUserId" />
    <div class="container catalog-body">
      <GroupCatalogListSection
        :kind="kind"
        :title="listTitle"
        :items="data.items"
        :country="data.group.country_code"
      />
    </div>
  </div>
</template>

<script setup lang="ts">
import {
  catalogGroupPath, catalogLabels, readCatalogRoute, type CatalogKind,
} from '~/utils/catalog';

const props = defineProps<{ kind: CatalogKind }>();
const route = useRoute();
const { country, slug } = readCatalogRoute(route.params);
const { getGroup, getGroupAuthors, getGroupWorks } = useCatalog();
const { buildGroupBreadcrumbs } = useGroupBreadcrumbs();
const authUserId = useAuthUserId();
const labels = catalogLabels[props.kind];

const { data, error } = await useAsyncData(`catalog:group:${props.kind}:${country}:${slug}`, async () => {
  const group = country && slug ? await getGroup(country, slug) : null;
  if (!group) throw createError({ statusCode: 404, statusMessage: 'Grupo não encontrado' });
  const [items, breadcrumbs] = await Promise.all([
    props.kind === 'author' ? getGroupAuthors(group.id) : getGroupWorks(group.id),
    buildGroupBreadcrumbs(group, [
      { key: 'details', name: 'Detalhes', to: `${catalogGroupPath(group)}/details` },
      { key: 'current-page', name: labels.plural, to: null },
    ]),
  ]);
  return { group, items, breadcrumbs };
});

if (error.value) {
  throw createError({
    statusCode: error.value.statusCode === 404 ? 404 : 500,
    statusMessage: error.value.statusCode === 404 ? 'Grupo não encontrado' : 'Não foi possível carregar a lista do grupo',
    fatal: true,
  });
}

const listTitle = computed(() => data.value ? `${labels.plural} de ${data.value.group.name}` : labels.plural);
useSeoMeta({ title: () => `${listTitle.value} · TruthSeek Network` });
</script>

<style scoped>
.catalog-group-page { min-width: 0; overflow-x: clip; }
.catalog-body.container { max-width: 830px; padding-bottom: 2rem; }
</style>
