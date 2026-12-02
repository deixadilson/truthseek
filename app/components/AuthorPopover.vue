<template>
  <Popover class="author-popover-container" v-slot="{ open, close: headlessClose }">
    <PopoverButton
      ref="popoverButtonRef"
      as="div"
      class="author-popover-trigger"
      @mouseenter="handleTriggerHover(true)"
      @mouseleave="handleTriggerHover(false)"
      @focus="handleTriggerFocus"
      @blur="handleTriggerBlur"
      role="button" tabindex="0"
      @keydown.enter.prevent="simulateClickAndFetch(open)"
      @keydown.space.prevent="simulateClickAndFetch(open)"
    >
      <slot></slot>
    </PopoverButton>

    <transition name="ui-fade-slide">
      <PopoverPanel
        static
        v-show="isOpenForUI"
        class="author-popover-panel"
        @mouseenter="handlePanelHover(true)"
        @mouseleave="handlePanelHover(false)"
        ref="popoverPanelRef"
      >
        <div class="popover-content-wrapper">
          <div v-if="isLoading" class="popover-message">
            <LoadingMessage message="Carregando vieses..." :icon-size="16" />
          </div>
          <div v-else-if="error" class="popover-message error">{{ error }}</div>
          <div v-else-if="authorBiases.length === 0" class="popover-message">
            Nenhum viés relevante do autor nesta categoria.
          </div>
          <template v-else>
            <h3 class="popover-section-title">VIESES DO AUTOR NESTA CATEGORIA:</h3>
            <ul class="biases-list">
              <li v-for="bias in authorBiases" :key="`${bias.bias_id}`" class="bias-item">
                <div class="bias-info-container">
                  <NuxtLink :to="`/${bias.country_code}/${bias.group_slug}`" class="bias-flag-link">
                    <img
                      v-if="bias.flag_path"
                      :src="`https://iayfnbhvsqtszwmwwjmk.supabase.co/storage/v1/object/public/flags/${bias.flag_path}`"
                      :alt="`Bandeira ${bias.group_name}`"
                      class="bias-flag"
                    />
                    <div v-else class="bias-flag-placeholder">
                      <span>{{ bias.group_name ? bias.group_name.substring(0, 1).toUpperCase() : '?' }}</span>
                    </div>
                  </NuxtLink>
                  <div class="bias-text-details">
                    <NuxtLink
                      :to="`/${bias.country_code}/${bias.group_slug}`"
                      class="bias-name"
                    >
                      {{ bias.group_name }}
                    </NuxtLink>
                    <div class="bias-influence-row">
                      <InfluenceBadge
                        :level="bias.level"
                        :title="bias.title"
                        :influence-points="bias.influence_points"
                        show-pe
                      />
                      <span class="influence-points">{{ bias.influence_points }} pts</span>
                    </div>
                  </div>
                </div>
                <div v-if="user && authUserId !== authorId && blockStatus === 'none' && canEndorseBias(bias)" class="endorse-actions">
                  <button
                    @click="toggleEndorsement(bias, 1)"
                    class="endorse-btn up"
                    :class="{ 'active': bias.current_user_endorsement === 1 }"
                    :disabled="isHandlingEndorsement === bias.bias_id"
                    title="Endossar"
                    type="button"
                    :aria-pressed="bias.current_user_endorsement === 1"
                  >
                    <svg class="endorse-svg" viewBox="0 0 24 24" aria-hidden="true">
                      <path d="M12 4.2 4.2 13.5h4.4V19.8h6.8v-6.3h4.4L12 4.2z" />
                    </svg>
                  </button>
                  <button
                    @click="toggleEndorsement(bias, -1)"
                    class="endorse-btn down"
                    :class="{ 'active': bias.current_user_endorsement === -1 }"
                    :disabled="isHandlingEndorsement === bias.bias_id"
                    title="Desendossar"
                    type="button"
                    :aria-pressed="bias.current_user_endorsement === -1"
                  >
                    <svg class="endorse-svg" viewBox="0 0 24 24" aria-hidden="true">
                      <path d="M12 19.8 19.8 10.5h-4.4V4.2H8.6v6.3H4.2L12 19.8z" />
                    </svg>
                  </button>
                </div>
              </li>
            </ul>
          </template>
          <hr class="popover-divider" />
          <div class="popover-user-actions">
            <button
              @click="goToPublicProfile"
              class="action-link"
              type="button"
              :disabled="isNavigatingToProfile"
            >
              <Icon name="lucide:user" :size="15" class="action-icon" />
              <span>Ver Perfil</span>
            </button>
            <button
              v-if="user && authUserId !== authorId && blockStatus === 'none'"
              @click="handleToggleFollow"
              class="action-link"
              type="button"
              :disabled="isTogglingFollow || followStatus === null"
            >
              <Icon
                :name="followStatusDisplayIcon"
                :size="15"
                class="action-icon"
              />
              <span>{{ followActionLabel(followStatus) }}</span>
            </button>
            <button
              v-if="user && authUserId !== authorId"
              class="action-link"
              :class="{ danger: blockStatus !== 'blocking' }"
              type="button"
              :disabled="isTogglingBlock || blockStatus === null"
              @click="handleBlockClick"
            >
              <Icon name="lucide:ban" :size="15" class="action-icon" />
              <span>{{ blockStatus === 'blocking' ? 'Desbloquear' : 'Bloquear' }}</span>
            </button>
          </div>
        </div>
      </PopoverPanel>
    </transition>
  </Popover>

  <ConfirmDialog
    :open="showBlockConfirm"
    title="Bloquear usuário"
    message="Você deixa de seguir esta pessoa, não verá as postagens dela e ela não poderá interagir com você. Deseja bloquear?"
    confirm-label="Bloquear"
    busy-label="Bloqueando..."
    :busy="isTogglingBlock"
    @confirm="confirmBlock"
    @update:open="showBlockConfirm = $event"
  />
</template>

<script setup lang="ts">
import { Popover, PopoverButton, PopoverPanel } from '@headlessui/vue';
import type { Database } from '~/types/supabase';
import type { UserBiasForPopover } from '~/types/app';
import type { BlockStatus } from '~/composables/useBlock';
import type { FollowStatus } from '~/composables/useFollow';
import { isMetaGroupBias } from '~/utils/groupFlags';
import { useToast } from 'vue-toastification';

const props = defineProps<{
  authorId: string;
  contextGroupId: string;
  authorUsername?: string | null;
  hideTriggerArrow?: boolean;
}>();

const supabase = useSupabaseClient<Database>();
const user = useSupabaseUser();
const authUserId = useAuthUserId();
const toast = useToast();
const {
  getFollowStatus,
  toggleFollow,
  followActionLabel,
  followToastMessage,
} = useFollow();
const { getBlockStatus, blockUser, unblockUser } = useBlock();

const authorBiases = ref<UserBiasForPopover[]>([]);
const myBiasGroupIds = ref<Set<string>>(new Set());
const isLoading = ref(false);
const isHandlingEndorsement = ref<string | null>(null);
const isNavigatingToProfile = ref(false);
const isTogglingFollow = ref(false);
const followStatus = ref<FollowStatus | null>(null);
const isTogglingBlock = ref(false);
const blockStatus = ref<BlockStatus | null>(null);
const showBlockConfirm = ref(false);
const error = ref<string | null>(null);

const followStatusDisplayIcon = computed(() => {
  if (followStatus.value === 'following') return 'lucide:user-check';
  if (followStatus.value === 'requested') return 'lucide:clock';
  return 'lucide:user-plus';
});

const popoverButtonRef = ref<{ $el: HTMLElement } | null>(null);
const popoverPanelRef = ref<{ $el: HTMLElement } | null>(null);
const isHoveringTrigger = ref(false);
const isHoveringPanel = ref(false);
const isOpenForUI = ref(false);
let openDelayTimeoutId: NodeJS.Timeout | null = null;
let closeDelayTimeoutId: NodeJS.Timeout | null = null;

async function fetchMyBiasGroupIds() {
  myBiasGroupIds.value = new Set();
  if (!authUserId.value) return;
  try {
    const { data, error: fetchError } = await supabase
      .from('biases')
      .select('group_id')
      .eq('user_id', authUserId.value);
    if (fetchError) throw fetchError;
    myBiasGroupIds.value = new Set(
      (data || []).map((row) => row.group_id).filter((id): id is string => !!id)
    );
  } catch (e: any) {
    console.error('Erro ao buscar vieses do usuário logado:', e);
  }
}

/** Endorsement only when the logged-in user also defends the same bias. */
function canEndorseBias(bias: UserBiasForPopover): boolean {
  return !!bias.group_id && myBiasGroupIds.value.has(bias.group_id);
}

async function fetchAuthorBiases() {
  if (!props.authorId || !props.contextGroupId || !authUserId.value) return;
  isLoading.value = true;
  error.value = null;
  try {
    await Promise.all([fetchMyBiasGroupIds(), refreshFollowStatus(), refreshBlockStatus()]);
    const { data, error: rpcError } = await supabase.rpc('get_user_biases_for_category', {
      p_author_id: props.authorId,
      p_context_group_id: props.contextGroupId,
      p_current_user_id: authUserId.value,
    });

    if (rpcError) throw rpcError;
    // MetaGrupo bias is only endorsable / visible inside the TruthSeek group itself.
    authorBiases.value = (data || []).filter(
      (bias) => !isMetaGroupBias(bias) || bias.group_id === props.contextGroupId
    );
  } catch (e: any) {
    console.error("Erro ao buscar vieses do autor:", e);
    error.value = e.message || "Falha ao carregar vieses.";
  } finally {
    isLoading.value = false;
  }
}

async function refreshFollowStatus() {
  followStatus.value = null;
  if (!authUserId.value || !props.authorId || authUserId.value === props.authorId) {
    followStatus.value = 'none';
    return;
  }
  try {
    followStatus.value = await getFollowStatus(props.authorId);
  } catch (e) {
    console.error('Erro ao verificar follow:', e);
    followStatus.value = 'none';
  }
}

async function refreshBlockStatus() {
  blockStatus.value = null;
  if (!authUserId.value || !props.authorId || authUserId.value === props.authorId) {
    blockStatus.value = 'none';
    return;
  }
  try {
    blockStatus.value = await getBlockStatus(props.authorId);
  } catch (e) {
    console.error('Erro ao verificar bloqueio:', e);
    blockStatus.value = 'none';
  }
}

async function handleToggleFollow() {
  if (!authUserId.value || authUserId.value === props.authorId || followStatus.value === null) return;
  if (blockStatus.value && blockStatus.value !== 'none') {
    toast.info('Não é possível seguir um usuário bloqueado.');
    return;
  }
  isTogglingFollow.value = true;
  try {
    const next = await toggleFollow(props.authorId, followStatus.value);
    followStatus.value = next;
    toast.success(followToastMessage(next));
  } catch (e: any) {
    console.error('Erro ao alternar follow:', e);
    toast.error(e.message || 'Não foi possível atualizar o follow.');
  } finally {
    isTogglingFollow.value = false;
  }
}

function handleBlockClick() {
  if (!authUserId.value || authUserId.value === props.authorId || blockStatus.value === null) return;
  if (blockStatus.value === 'blocking') {
    void confirmUnblock();
    return;
  }
  showBlockConfirm.value = true;
}

async function confirmUnblock() {
  isTogglingBlock.value = true;
  try {
    await unblockUser(props.authorId);
    blockStatus.value = await getBlockStatus(props.authorId);
    toast.success('Usuário desbloqueado.');
    isOpenForUI.value = false;
  } catch (e: any) {
    console.error('Erro ao desbloquear:', e);
    toast.error(e.message || 'Não foi possível desbloquear.');
  } finally {
    isTogglingBlock.value = false;
  }
}

async function confirmBlock() {
  isTogglingBlock.value = true;
  try {
    await blockUser(props.authorId);
    blockStatus.value = 'blocking';
    followStatus.value = 'none';
    showBlockConfirm.value = false;
    isOpenForUI.value = false;
    toast.success('Usuário bloqueado.');
  } catch (e: any) {
    console.error('Erro ao bloquear:', e);
    toast.error(e.message || 'Não foi possível bloquear.');
  } finally {
    isTogglingBlock.value = false;
  }
}

function openPopoverAndFetchData() {
  if (!isOpenForUI.value) { // Só busca se não estiver explicitamente aberto pelo nosso estado
    fetchAuthorBiases();
  }
  isOpenForUI.value = true;
}

function attemptClosePopover() {
  // Fecha apenas se o mouse não estiver sobre o trigger ou o painel
  if (!isHoveringTrigger.value && !isHoveringPanel.value) {
    isOpenForUI.value = false;
  }
}

function handleTriggerHover(hovering: boolean) {
  isHoveringTrigger.value = hovering;
  if (hovering) {
    if (closeDelayTimeoutId) clearTimeout(closeDelayTimeoutId);
    if (openDelayTimeoutId) clearTimeout(openDelayTimeoutId); // Evitar múltiplos timeouts
    openDelayTimeoutId = setTimeout(() => {
      if (isHoveringTrigger.value) { // Re-checar se ainda está hover
        openPopoverAndFetchData();
      }
    }, 150);
  } else {
    if (openDelayTimeoutId) clearTimeout(openDelayTimeoutId);
    if (closeDelayTimeoutId) clearTimeout(closeDelayTimeoutId);
    closeDelayTimeoutId = setTimeout(() => {
      attemptClosePopover();
    }, 250);
  }
}

function handlePanelHover(hovering: boolean) {
  isHoveringPanel.value = hovering;
  if (hovering) {
    if (closeDelayTimeoutId) clearTimeout(closeDelayTimeoutId);
  } else {
    if (closeDelayTimeoutId) clearTimeout(closeDelayTimeoutId);
    closeDelayTimeoutId = setTimeout(() => {
      attemptClosePopover();
    }, 250);
  }
}

function handleTriggerFocus() {
  if (closeDelayTimeoutId) clearTimeout(closeDelayTimeoutId);
  if (openDelayTimeoutId) clearTimeout(openDelayTimeoutId);
  openPopoverAndFetchData(); // Abrir e buscar no foco
}

function handleTriggerBlur() {
  // Atrasa o fechamento para permitir cliques dentro do painel se ele estiver aberto
  // e para permitir que o hover no painel seja detectado
  if (closeDelayTimeoutId) clearTimeout(closeDelayTimeoutId);
  closeDelayTimeoutId = setTimeout(() => {
    if (!popoverPanelRef.value?.$el.contains(document.activeElement)) { // Se o foco não foi para dentro do painel
        attemptClosePopover();
    }
  }, 100); // Pequeno delay
}


function simulateClickAndFetch(isCurrentlyOpen: boolean) {
  // O 'open' vindo do v-slot do Popover reflete o estado do Headless UI.
  // Nós usamos nosso próprio isOpenForUI para a lógica de hover/fetch.
  if (isOpenForUI.value) { // Se nosso estado diz que está aberto (ou deveria estar)
    isOpenForUI.value = false; // Fecha pelo nosso controle
  } else {
    openPopoverAndFetchData(); // Abre pelo nosso controle (e busca dados)
  }
}

async function toggleEndorsement(bias: UserBiasForPopover, endorsementType: 1 | -1) {
  if (!authUserId.value || !bias.bias_id) return;
  if (authUserId.value === props.authorId) return;
  if (!canEndorseBias(bias)) {
    toast.info('Você só pode endossar vieses que também defende.');
    return;
  }

  isHandlingEndorsement.value = bias.bias_id;
  try {
    const { data, error: rpcError } = await supabase.rpc('handle_endorsement', {
      p_bias_id: bias.bias_id,
      p_endorsing_user_id: authUserId.value,
      p_endorsement_type: endorsementType,
    });

    if (rpcError) throw rpcError;

    if (data && data[0] && data[0].success) {
      const msg = data[0].message || '';
      if (msg.includes('P.E. atual é 0')) {
        toast.info(msg);
      } else {
        toast.success(msg);
      }
      // Atualizar a UI localmente
      const updatedBiasIndex = authorBiases.value.findIndex(b => b.bias_id === bias.bias_id);
      if (updatedBiasIndex !== -1) {
        // Se o endosso foi removido (clicou no mesmo tipo)
        if (msg.includes('removido')) {
          authorBiases.value[updatedBiasIndex].current_user_endorsement = null;
        } else {
          authorBiases.value[updatedBiasIndex].current_user_endorsement = endorsementType;
        }
        authorBiases.value[updatedBiasIndex].influence_points = data[0].new_influence_points;
      }
    } else if (data && data[0] && !data[0].success) {
      toast.error(data[0].message);
    } else {
      throw new Error("Resposta inesperada da função de endosso.");
    }

  } catch (e: any) {
    console.error("Erro ao processar endosso:", e);
    toast.error(e.message || "Falha ao processar endosso.");
  } finally {
    isHandlingEndorsement.value = null;
  }
}

async function goToPublicProfile() {
  if (!props.authorId || isNavigatingToProfile.value) return;
  isNavigatingToProfile.value = true;
  try {
    let username = props.authorUsername?.trim() || null;
    if (!username) {
      const { data, error: profileError } = await supabase
        .from('profiles')
        .select('username')
        .eq('id', props.authorId)
        .maybeSingle();
      if (profileError) throw profileError;
      username = data?.username ?? null;
    }
    if (!username) {
      toast.error('Perfil não encontrado.');
      return;
    }
    isOpenForUI.value = false;
    await navigateTo(`/user/${username}`);
  } catch (e: any) {
    console.error('Erro ao abrir perfil público:', e);
    toast.error(e.message || 'Não foi possível abrir o perfil.');
  } finally {
    isNavigatingToProfile.value = false;
  }
}

</script>

<style scoped>
.author-popover-container {
  position: relative;
  display: inline-block;
}

.author-popover-trigger {
  display: inline-flex;
  align-items: center;
  background: none;
  border: none;
  padding: 0;
  margin: 0;
  cursor: pointer;
  user-select: none;
}
.trigger-arrow {
  margin-left: 4px;
  font-size: 0.6em;
  color: #777;
  transition: transform 0.15s ease-out;
  line-height: 1;
}
.trigger-arrow.open {
  transform: rotate(180deg);
}
.author-popover-trigger[data-headlessui-state~="open"] .trigger-arrow {
  transform: rotate(180deg);
}

.author-popover-panel {
  position: absolute;
  z-index: 20;
  margin-top: 6px;
  width: 260px;
  background-color: var(--card-bg);
  border-radius: 6px;
  box-shadow: 0 3px 10px rgba(0, 0, 0, 0.15);
  border: 1px solid var(--border-color);
  overflow: hidden;
}

.author-popover-panel[data-popper-placement^="top"] { margin-bottom: 6px; margin-top: 0; }
.author-popover-panel[data-popper-placement^="right"] { margin-left: 6px; }
.author-popover-panel[data-popper-placement^="left"] { margin-right: 6px; }

.popover-content-wrapper {
  padding: 0.75rem;
  display: flex;
  flex-direction: column;
  gap: 0.6rem;
}

.popover-message {
  display: flex;
  justify-content: center;
  padding: 0.5rem 0;
  text-align: center;
  font-size: 0.8rem;
  color: #6b7280;
}
.popover-message.error {
  color: #dc2626;
}

.popover-section-title {
  font-size: 0.75rem;
  font-weight: 600;
  color: var(--text-color);
  margin-bottom: 0.6rem;
  text-transform: uppercase;
  letter-spacing: 0.05em;
}
.biases-list { padding: 0; margin: 0; }
.bias-item {
  display: flex;
  justify-content: space-between;
  align-items: center;
  padding: 0.4rem 0;
  /* border-bottom: 1px solid var(--primary-color-light); // Opcional, se quiser divisores mais fortes */
}
.bias-info-container {
  --media-size: 40px;
  display: flex;
  align-items: center;
  gap: 0.6rem;
  flex-grow: 1;
  min-width: 0;
}
.bias-flag-link {
  flex-shrink: 0;
  width: var(--media-size);
  height: var(--media-size);
}

.bias-flag, .bias-flag-placeholder {
  width: 100%;
  height: 100%;
  border-radius: 4px;
  object-fit: cover;
  background-color: var(--primary-color-light);
  display: flex;
  align-items: center;
  justify-content: center;
  font-size: 1rem;
  font-weight: bold;
  color: var(--primary-color);
}

.bias-text-details {
  display: flex;
  flex-direction: column;
  justify-content: space-between;
  gap: 0;
  height: var(--media-size);
  min-width: 0;
  flex: 1;
}

.bias-name {
  font-size: 0.9rem;
  line-height: 1.15;
  color: var(--primary-color);
  font-weight: 500;
  text-decoration: none;
  white-space: nowrap;
  overflow: hidden;
  text-overflow: ellipsis;
  display: block;
}
.bias-name:hover {
  text-decoration: none;
  color: var(--primary-color-hover);
}

.bias-influence-row {
  display: flex;
  align-items: center;
  flex-wrap: nowrap;
  gap: 0.35rem;
  margin-top: 0;
  line-height: 1.15;
  min-width: 0;
}
.bias-influence-row :deep(.influence-badge) {
  min-width: 0;
  flex: 0 1 auto;
}
.influence-points {
  flex-shrink: 0;
  font-size: 0.75rem;
  color: #555;
  white-space: nowrap;
}

.endorse-actions {
  display: flex;
  flex-shrink: 0;
  gap: 0.25rem;
  margin-left: 0.35rem;
}
.endorse-btn {
  background: none;
  border: none;
  border-radius: 4px;
  padding: 0.2rem;
  display: flex;
  align-items: center;
  justify-content: center;
  cursor: pointer;
  transition: background-color 0.15s, color 0.15s, opacity 0.15s;
}
.endorse-btn.up {
  color: var(--primary-color);
}
.endorse-btn.down {
  color: #db3575;
}
.endorse-btn.up:hover {
  background-color: color-mix(in srgb, var(--primary-color) 12%, transparent);
}
.endorse-btn.down:hover {
  background-color: color-mix(in srgb, #db3575 12%, transparent);
}
.endorse-btn .endorse-svg {
  width: 20px;
  height: 20px;
  fill: none;
  stroke: currentColor;
  stroke-width: 1.75;
  stroke-linejoin: round;
  stroke-linecap: round;
}
.endorse-btn.active .endorse-svg {
  fill: currentColor;
  stroke: currentColor;
}
.endorse-btn:disabled { opacity: 0.5; cursor: not-allowed; }


.popover-divider {
  margin: 0.6rem 0;
  border: none; border-top: 1px solid var(--border-color);
}

.popover-user-actions { display: flex; flex-direction: column; gap: 0.3rem; }
.action-link {
  display: inline-flex;
  align-items: center;
  gap: 0.5rem;
  font-size: 0.85rem;
  color: #444;
  padding: 0.5rem 0.35rem;
  border-radius: 3px;
  text-align: left;
  background: none;
  border: none;
  cursor: pointer;
  width: 100%;
  text-decoration: none;
}
.action-icon {
  flex-shrink: 0;
  opacity: 0.85;
}
.action-link:hover { background-color: #f3f4f6; color: var(--primary-color); }
.action-link.danger:hover { color: #b91c1c; }
.action-link:disabled {
  opacity: 0.55;
  cursor: not-allowed;
}
</style>
