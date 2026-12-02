<template>
  <div v-if="status === 'error'" class="catalog-status" :class="{ 'card-style compact': compact }" role="status">
    <span>Não foi possível carregar autores e obras.</span>
    <button type="button" class="button-secondary" @click="refresh()">Tentar novamente</button>
  </div>
  <div v-else-if="sections.length" class="group-catalog" :class="{ compact }">
    <GroupCatalogListSection
      v-for="{ kind, items } in sections"
      :key="kind"
      :kind="kind"
      :items="items"
      :country="group.country_code"
      :to="catalogGroupListPath(group, kind)"
      :link-label="`Ver todos os ${catalogLabels[kind].plural.toLowerCase()} de ${group.name}`"
      :compact="compact"
    />
  </div>
</template>

<script setup lang="ts">
import { catalogGroupListPath, catalogLabels, type CatalogGroup } from '~/utils/catalog';

const props = defineProps<{ group: CatalogGroup; compact?: boolean }>();
const { getGroupAuthors, getGroupWorks } = useCatalog();
const limit = computed(() => props.compact ? 3 : 4);
const key = computed(() => `catalog:group-preview:${props.group.id}:${limit.value}`);
const { data, status, refresh } = useLazyAsyncData(key, async () => {
  const groupId = props.group.id;
  const size = limit.value;
  const [authors, works] = await Promise.all([
    getGroupAuthors(groupId, size),
    getGroupWorks(groupId, size),
  ]);
  return { authors, works };
});

const sections = computed(() => {
  if (!data.value) return [];
  return ([
    { kind: 'author', items: data.value.authors },
    { kind: 'work', items: data.value.works },
  ] as const).filter(section => section.items.length > 0);
});
</script>

<style scoped>
.group-catalog { display: grid; gap: 1rem; }
.catalog-status:not(.compact) {
  padding: 1rem;
  border-radius: 10px;
  border: 1px solid var(--border-color);
  background: var(--card-bg);
}
.catalog-status { display: flex; align-items: center; flex-wrap: wrap; gap: 8px; font-size: 0.85rem; }

.group-catalog.compact { gap: 1.5rem; }
.group-catalog.compact, .catalog-status.compact { margin-bottom: 1.5rem; }
.catalog-status.compact { padding: 1rem 1.1rem; }
</style>
