<template>
  <header class="group-header">
    <div class="header-background-image" :style="headerBackgroundStyle"></div>
    <div class="group-shell container" :class="{ 'has-shortcuts': hasShortcuts }">
      <div class="header-top">
        <nav v-if="breadcrumbs.length > 0" aria-label="breadcrumb" class="breadcrumb-nav">
          <ol>
            <li v-for="(crumb, index) in breadcrumbs" :key="crumb.key">
              <span v-if="index === breadcrumbs.length - 1" class="active">{{ crumb.name }}</span>
              <NuxtLink v-else-if="crumb.to" :to="crumb.to">{{ crumb.name }}</NuxtLink>
              <span v-else>{{ crumb.name }}</span>
            </li>
          </ol>
        </nav>
        <span v-else class="header-top-spacer" aria-hidden="true" />
        <FavoriteGroupButton
          class="header-favorite"
          target-type="group"
          :target-id="group.id"
        />
      </div>
      <div class="header-content">
        <div class="group-flag-container">
          <img
            v-if="groupFlagUrl"
            :src="groupFlagUrl"
            :alt="`Bandeira de ${group.name}`"
            class="group-flag"
            :class="{ logo: isMetaGroupPage }"
          />
          <div v-else class="group-flag-placeholder">
            <span>{{ group.name.substring(0, 1) }}</span>
          </div>
        </div>
        <div class="group-title-info">
          <h1>{{ group.name }}</h1>
          <p class="group-meta">
            <span class="country-with-flag">
              <img
                v-if="groupCountryFlag"
                :src="groupCountryFlag"
                :alt="`Bandeira de ${formatCountryName(group.country_code)}`"
                class="country-flag"
                width="24"
                height="18"
                loading="lazy"
              />
              {{ formatCountryName(group.country_code) }}
            </span>
            <span class="group-access-status" :class="group.is_open ? 'open' : 'closed'">
              |
              <Icon
                :name="group.is_open ? 'lucide:unlock' : 'lucide:lock'"
                :size="14"
                class="group-status-icon"
              />
              Grupo {{ group.is_open ? 'Aberto' : 'Restrito' }}
            </span>
          </p>
        </div>
      </div>
    </div>
  </header>
</template>

<script setup lang="ts">
import type { Group } from '~/types/app';
import type { GroupBreadcrumb } from '~/composables/useGroupBreadcrumbs';
import { countryFlagUrl, formatCountryName } from '~/utils/formatters';
import { isMetaGroup, resolveGroupFlagUrl } from '~/utils/groupFlags';

const props = defineProps<{
  group: Pick<Group, 'id' | 'name' | 'slug' | 'country_code' | 'flag_path' | 'is_open' | 'cover_image_path'>;
  breadcrumbs: GroupBreadcrumb[];
  hasShortcuts?: boolean;
}>();

const isMetaGroupPage = computed(() => isMetaGroup(props.group));
const groupFlagUrl = computed(() => resolveGroupFlagUrl(props.group));
const groupCountryFlag = computed(() => countryFlagUrl(props.group.country_code));
const { fallbackColor } = useFlagTheme(() => props.group.cover_image_path ? null : groupFlagUrl.value);

const headerBackgroundStyle = computed(() => {
  if (props.group.cover_image_path) {
    const coverUrl = `https://iayfnbhvsqtszwmwwjmk.supabase.co/storage/v1/object/public/covers/${props.group.cover_image_path}`;
    return { backgroundImage: `url('${coverUrl}')` };
  }
  return { backgroundColor: fallbackColor.value };
});
</script>

<style scoped>
.breadcrumb-nav {
  position: relative;
  z-index: 2;
  margin: 0;
  padding: 0;
  font-size: 0.9rem;
  background: none;
  box-shadow: none;
  border-radius: 0;
  min-width: 0;
  flex: 1 1 auto;
}
.breadcrumb-nav ol {
  list-style: none;
  padding: 0;
  margin: 0;
  display: flex;
  flex-wrap: wrap;
  gap: 0.25rem 0.5rem;
  align-items: center;
}
.breadcrumb-nav li:not(:last-child)::after {
  content: '›';
  margin-left: 0.5rem;
  color: var(--header-text);
  opacity: 0.85;
  text-shadow: 1px 1px 2px rgba(0,0,0,0.5);
  display: inline-block;
}
.breadcrumb-nav a,
.breadcrumb-nav li span {
  color: var(--header-text);
  text-decoration: none;
  text-shadow: 1px 1px 2px rgba(0,0,0,0.5);
}
.breadcrumb-nav a:hover {
  opacity: 0.85;
  text-decoration: none;
}
.breadcrumb-nav li span.active {
  font-weight: 500;
  opacity: 0.95;
}

.header-top {
  position: relative;
  z-index: 3;
  display: flex;
  align-items: flex-start;
  justify-content: space-between;
  gap: 0.75rem;
  padding-top: 0.85rem;
  padding-bottom: 0;
}
.header-top-spacer {
  flex: 1 1 auto;
  min-width: 0;
}
.header-favorite {
  margin-top: 0.05rem;
}

.group-header {
  color: var(--header-text); /* Assumindo texto claro no header do grupo */
  position: relative;
  margin-bottom: 2rem;
}

.group-shell {
  position: relative;
  z-index: 2;
}

.group-header > .group-shell {
  min-height: 250px;
  display: flex;
  flex-direction: column;
}

.header-background-image {
  position: absolute;
  top: 0;
  left: 0;
  width: 100%;
  height: 250px; /* Altura da imagem de capa */
  background-size: cover;
  background-position: center;
  background-color: var(--primary-color-light); /* Fallback */
  z-index: 1;
}
.header-background-image::after { /* Overlay sutil para melhor contraste do texto */
  content: '';
  position: absolute;
  top: 0; left: 0; right: 0; bottom: 0;
  background-color: rgba(0,0,0,0.3); /* Ajuste a opacidade */
}

.header-content {
  position: relative;
  z-index: 2;
  padding-top: 1.25rem;
  padding-bottom: 1.5rem;
  display: flex;
  align-items: flex-end; /* Alinha flag e título na base */
  gap: 1.5rem;
  flex: 1 1 auto;
  min-height: 0;
  min-width: 0;
}

.group-flag-container {
  width: 120px; /* Tamanho da flag/avatar do grupo */
  height: 120px;
  border-radius: 8px; /* Ou 50% para redondo */
  overflow: hidden;
  border: 3px solid var(--card-bg); /* Borda para destacar da capa */
  box-shadow: 0 2px 5px rgba(0,0,0,0.2);
  background-color: var(--primary-color); /* Fundo do placeholder */
  flex-shrink: 0; /* Não encolher */
}
.group-flag-placeholder {
  width: 100%; height: 100%;
  display: flex; align-items: center; justify-content: center;
  font-size: 3rem; font-weight: bold; color: var(--header-text);
}
.group-flag {
  width: 100%; height: 100%; object-fit: cover;
}
.group-flag.logo {
  object-fit: contain;
  padding: 0.7rem;
  box-sizing: border-box;
}

.group-title-info {
  flex-grow: 1;
  min-width: 0;
}
.group-title-info h1 {
  font-size: 2.2rem;
  margin-bottom: 0.25rem;
  color: var(--header-text); /* Garante cor do texto no header */
  text-shadow: 1px 1px 2px rgba(0,0,0,0.5); /* Sombra para legibilidade */
  overflow-wrap: anywhere;
  word-break: break-word;
}
.group-meta {
  font-size: 0.9rem;
  color: var(--header-text);
  opacity: 0.9;
  text-shadow: 1px 1px 1px rgba(0,0,0,0.4);
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: 0.35rem;
}
.country-with-flag {
  display: inline-flex;
  align-items: center;
  gap: 0.4rem;
}
.country-flag {
  display: inline-block;
  width: 24px;
  height: 18px;
  object-fit: cover;
  border-radius: 2px;
  box-shadow: 0 0 0 1px rgba(0, 0, 0, 0.2);
  flex-shrink: 0;
}
.group-access-status {
  display: inline-flex;
  align-items: center;
  gap: 0.3rem;
}
.group-status-icon {
  flex-shrink: 0;
}

@media (min-width: 992px) {
  .group-shell.container {
    max-width: calc(
      var(--group-main-max, 800px) + var(--group-side-right, 18rem) + var(--group-gap, 1.5rem) + 30px
    );
  }
  .group-shell.container.has-shortcuts {
    max-width: calc(
      var(--group-side-left, 14rem) + var(--group-main-max, 800px) + var(--group-side-right, 18rem)
      + (var(--group-gap, 1.5rem) * 2) + 30px
    );
  }
}

@media (max-width: 560px) {
  .header-content {
    flex-wrap: wrap;
    gap: 1rem;
    align-items: flex-end;
  }
  .group-flag-container {
    width: 88px;
    height: 88px;
  }
  .group-title-info h1 {
    font-size: 1.55rem;
  }
}
</style>
