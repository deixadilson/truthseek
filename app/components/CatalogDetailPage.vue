<template>
  <div v-if="detail" class="container catalog-page">
    <article class="catalog-panel hero">
      <CatalogMedia
        class="hero-media"
        :kind="kind"
        :path="detail.item.imagePath"
        :alt="detail.item.title"
        eager
      />
      <div class="hero-text">
        <p class="hero-kind"><Icon :name="labels.icon" aria-hidden="true" /> {{ labels.singular }}</p>
        <h1>{{ detail.item.title }}</h1>
        <p v-if="detail.subtitle" class="subtitle">{{ detail.subtitle }}</p>
        <p v-if="detail.description" class="description">{{ detail.description }}</p>
        <dl v-if="detail.facts.length" class="facts">
          <div v-for="fact in detail.facts" :key="fact.label">
            <dt>{{ fact.label }}</dt>
            <dd>{{ fact.value }}</dd>
          </div>
        </dl>
        <a v-if="detail.purchaseUrl" class="button-secondary" :href="detail.purchaseUrl"
          target="_blank" rel="noopener noreferrer sponsored">
          Ver na Amazon <Icon name="lucide:external-link" aria-hidden="true" />
        </a>
      </div>
    </article>

    <section class="catalog-panel">
      <h2>{{ kind === 'author' ? 'Obras e contribuições' : 'Autoria e créditos' }}</h2>
      <CatalogList v-if="detail.related.length" :items="detail.related" :country="country" show-notes />
      <p v-else>{{ kind === 'author' ? 'Ainda não há obras cadastradas para este autor.' : 'Ainda não há créditos cadastrados para esta obra.' }}</p>
    </section>

    <section v-if="relatedGroups.length" class="catalog-panel">
      <h2>Grupos relacionados</h2>
      <ul class="groups">
        <li v-for="{ group, note, flagUrl } in relatedGroups" :key="group.id" class="related-group">
          <img v-if="flagUrl" :src="flagUrl" alt="" width="40" height="40" loading="lazy" class="related-group-flag" />
          <div class="related-group-text">
            <NuxtLink :to="catalogGroupPath(group)">{{ group.name }}</NuxtLink>
            <p v-if="note">{{ note }}</p>
          </div>
        </li>
      </ul>
    </section>
  </div>
</template>

<script setup lang="ts">
import { catalogGroupPath, catalogLabels, readCatalogRoute, type CatalogKind } from '~/utils/catalog';
import { resolveGroupFlagUrl } from '~/utils/groupFlags';

const props = defineProps<{ kind: CatalogKind }>();
const { country, slug } = readCatalogRoute(useRoute().params);
const { getAuthor, getWork } = useCatalog();
const labels = catalogLabels[props.kind];
const missing = props.kind === 'author' ? 'Autor não encontrado' : 'Obra não encontrada';

const { data: detail, error } = await useAsyncData(`catalog:detail:${props.kind}:${country}:${slug}`, async () => {
  const load = props.kind === 'author' ? getAuthor : getWork;
  const result = country && slug ? await load(country, slug) : null;
  if (!result) throw createError({ statusCode: 404, statusMessage: missing });
  return result;
});

if (error.value) {
  throw createError({
    statusCode: error.value.statusCode === 404 ? 404 : 500,
    statusMessage: error.value.statusCode === 404 ? missing : 'Não foi possível carregar a ficha',
    fatal: true,
  });
}

const relatedGroups = computed(() => (detail.value?.groups ?? []).map(({ group, note }) => ({
  group,
  note,
  flagUrl: resolveGroupFlagUrl(group),
})));

useSeoMeta({
  title: () => `${detail.value?.item.title ?? labels.singular} · TruthSeek Network`,
  description: () => detail.value?.description ?? '',
});
</script>

<style scoped>
.catalog-page { display: grid; gap: 18px; max-width: 980px; margin: 0 auto; padding-block: clamp(20px, 4vw, 48px); }
.catalog-panel { min-width: 0; padding: clamp(16px, 3vw, 30px); border: 1px solid var(--border-color); border-radius: 12px; background: var(--card-bg); }
.hero { display: grid; grid-template-columns: minmax(120px, 190px) minmax(0, 1fr); align-items: start; gap: clamp(16px, 4vw, 32px); }
.hero-text { min-width: 0; overflow-wrap: anywhere; }
.hero-text h1 { margin: 0; font-size: clamp(1.65rem, 4.5vw, 2.5rem); line-height: 1.14; }
.hero-kind { display: inline-flex; gap: 7px; align-items: center; margin: 0 0 8px; color: var(--primary-color-dark); font-weight: 620; }
.subtitle { margin: 7px 0 0; font-size: 1.05rem; }
.description { margin: 14px 0 0; line-height: 1.6; }
.facts { display: flex; flex-wrap: wrap; gap: 10px 26px; margin: 16px 0 0; }
.facts dt { color: var(--primary-color-dark); font-size: 0.82rem; }
.facts dd { margin: 0; font-weight: 620; }
.hero-text .button-secondary { display: inline-flex; align-items: center; gap: 6px; margin-top: 16px; }
.catalog-panel h2 { margin: 0 0 14px; font-size: 1.24rem; }
.groups { padding: 0; margin: 0; list-style: none; }
.groups li + li { margin-top: 12px; padding-top: 12px; border-top: 1px solid var(--border-color); }
.related-group {
  --media-size: 40px;
  display: flex;
  align-items: flex-start;
  gap: 0.55rem;
}
.related-group-flag {
  display: block;
  flex-shrink: 0;
  width: var(--media-size);
  height: var(--media-size);
  object-fit: cover;
  border-radius: 4px;
}
.related-group-text {
  display: flex;
  flex-direction: column;
  justify-content: space-between;
  min-width: 0;
  flex: 1;
  overflow-wrap: anywhere;
}
.related-group-flag + .related-group-text { min-height: var(--media-size); }
.related-group-text a {
  align-self: flex-start;
  color: var(--primary-color-dark);
  font-weight: 650;
  line-height: 1.15;
  text-decoration: none;
  transition: color 0.15s ease;
}
.related-group-text a:hover {
  color: var(--primary-color-hover);
  text-decoration: none;
}
.related-group-text p { margin: 0; font-size: 0.875rem; line-height: 1.3; }

@media (max-width: 540px) {
  .hero { grid-template-columns: minmax(0, 1fr); }
  .hero-media { width: 124px; }
}
</style>
