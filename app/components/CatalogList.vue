<template>
  <ul class="catalog-list" :class="{ compact }">
    <li v-for="item in items" :key="`${item.slug}:${item.note ?? ''}`">
      <NuxtLink class="entry" :to="catalogItemPath(country, item.kind, item.slug)">
        <CatalogMedia :kind="item.kind" :path="item.imagePath" alt="" />
        <span class="entry-text">
          <strong>{{ item.title }}</strong>
          <span v-if="detailed && item.detail" class="detail">{{ item.detail }}</span>
          <span v-if="item.meta" class="meta">{{ item.meta }}</span>
          <span v-if="showNotes && item.note" class="note">{{ item.note }}</span>
        </span>
      </NuxtLink>
    </li>
  </ul>
</template>

<script setup lang="ts">
import { catalogItemPath, type CatalogItem } from '~/utils/catalog';

defineProps<{
  items: CatalogItem[];
  country: string;
  compact?: boolean;
  detailed?: boolean;
  showNotes?: boolean;
}>();
</script>

<style scoped>
.catalog-list {
  display: grid;
  grid-template-columns: repeat(auto-fit, minmax(min(100%, 250px), 1fr));
  align-items: stretch;
  gap: 12px;
  list-style: none;
  padding: 0;
  margin: 0;
}

.entry {
  display: grid;
  grid-template-columns: 56px minmax(0, 1fr);
  align-items: start;
  gap: 12px;
  height: 100%;
  border-radius: 10px;
  color: var(--text-color);
  text-decoration: none;
}

.catalog-list:not(.compact) .entry:hover { background-color: var(--primary-color-light); }
.entry:hover strong { color: var(--primary-color-dark); }
.entry:focus-visible { outline: 2px solid var(--primary-color-dark); outline-offset: 2px; }
.entry-text { display: grid; gap: 4px; min-width: 0; overflow-wrap: anywhere; }
.entry-text strong { line-height: 1.35; }
.detail { font-size: 0.88rem; line-height: 1.35; }
.meta { color: var(--primary-color-dark); font-size: 0.8rem; line-height: 1.35; }
.note { font-size: 0.88rem; line-height: 1.5; }

.compact { grid-template-columns: minmax(0, 1fr); gap: 0; }
.compact .entry {
  grid-template-columns: 40px minmax(0, 1fr);
  align-items: center;
  padding: 0.45rem 0;
  gap: 0.55rem;
  border: 0;
  border-radius: 0;
  color: var(--link-color);
}
.compact li:not(:last-child) .entry { border-bottom: 1px dotted var(--border-color); }
.compact .entry:hover { color: var(--primary-color-dark); }
.compact .catalog-media { width: 32px; justify-self: center; border-radius: 3px; }
.compact .catalog-media.work { width: 27px; }
.compact .entry strong { font-size: 0.88rem; font-weight: 600; line-height: 1.15; }
.compact .meta { color: #777; font-size: 0.75rem; }
</style>
