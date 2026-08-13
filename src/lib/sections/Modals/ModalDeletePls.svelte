<script lang="ts">
  import type { Playlist } from "$lib/interfaces/playlist.js";
  import { onMount } from "svelte";
  import { scale } from "svelte/transition";
  import Icon from "@iconify/svelte";

  interface Props {
    modalDeletePlsIsVisible: boolean;
    toggleModalDeletePlsIsVisible: (visible?: boolean) => void;
    sendMessage: (command: string, content: object | string) => void;
    getPlaylists: (returning?: boolean) => Promise<Playlist[] | undefined>;
    playlistToDelete?: Playlist | undefined;
  }

  let { modalDeletePlsIsVisible, toggleModalDeletePlsIsVisible, sendMessage, getPlaylists, playlistToDelete }: Props = $props();

  let listPls: Playlist[] = $state([]);
  let selectedPls: Playlist | undefined = $state();

  function closeModal(e: Event) {
    toggleModalDeletePlsIsVisible();
    e.stopImmediatePropagation();
  }

  function deletePls() {
    if (selectedPls) {
      sendMessage("delete_playlist", { id: selectedPls.id });
      selectedPls = undefined;
    }
  }

  async function initFunction() {
    const data = await getPlaylists(true);
    if (typeof data !== "undefined") {
      listPls = data;
    }
    // Pre-seleccionar playlist si se pasó como parámetro
    if (playlistToDelete) {
      selectedPls = playlistToDelete;
    }
  }

  function selectThis(pls: Playlist) {
    selectedPls = pls;
  }

  onMount(() => {
    initFunction();
  });
</script>

{#if modalDeletePlsIsVisible}
  <!-- svelte-ignore a11y_no_static_element_interactions -->
  <div
    transition:scale|global
    class="fixed inset-0 z-50 flex items-center justify-center p-4"
    style="background-color: rgba(0, 0, 0, 0.5); backdrop-filter: blur(8px);"
    onclick={(e) => closeModal(e)}
    onkeydown={(e) => {
      if (e.key === 'Escape') closeModal(e);
    }}
    role="dialog"
    aria-modal="true"
    aria-labelledby="delete-playlist-title"
    tabindex="-1"
  >
    <!-- svelte-ignore a11y_no_noninteractive_element_interactions -->
    <div
      class="flex flex-col w-full max-w-md max-h-[80vh] rounded-2xl overflow-hidden"
      style="background-color: var(--bg-card); border: 1px solid var(--border); box-shadow: var(--shadow-lg);"
      onclick={(e) => e.stopPropagation()}
      onkeydown={(e) => e.stopPropagation()}
    >
      <!-- Header -->
      <div
        class="flex items-center justify-between px-6 py-4 shrink-0"
        style="border-bottom: 1px solid var(--border);"
      >
        <div class="flex items-center gap-3">
          <Icon icon="lucide:list-x" class="w-5 h-5" style="color: var(--error);" />
          <h3 id="delete-playlist-title" class="text-lg font-semibold" style="color: var(--text-primary);">
            Eliminar Playlist
          </h3>
        </div>
        <button
          class="p-2 rounded-lg transition-all duration-200 hover:opacity-80"
          style="color: var(--text-secondary);"
          onclick={(e) => closeModal(e)}
        >
          <Icon icon="lucide:x" class="w-5 h-5" />
        </button>
      </div>

      <!-- Content -->
      <div class="flex flex-col gap-4 p-6 overflow-y-auto">
        {#if playlistToDelete}
          <!-- Mostrar confirmación directa -->
          <div class="flex flex-col items-center gap-3 py-4">
            <Icon icon="lucide:alert-triangle" class="w-12 h-12" style="color: var(--error);" />
            <p class="text-center" style="color: var(--text-primary);">
              ¿Estás seguro de eliminar la playlist?
            </p>
            <p class="text-lg font-semibold text-center" style="color: var(--accent);">
              {playlistToDelete.name}
            </p>
            <p class="text-sm text-center" style="color: var(--text-muted);">
              Esta acción no se puede deshacer
            </p>
          </div>
        {:else}
          <!-- Lista de playlists para seleccionar -->
          <div class="flex flex-col gap-1">
            {#each listPls as pls}
              <button
                class="flex items-center gap-3 w-full px-3 py-2 rounded-lg text-left transition-all duration-200"
                style="
                  background-color: {selectedPls?.id === pls.id ? 'var(--accent-light)' : 'transparent'};
                  border: 1px solid {selectedPls?.id === pls.id ? 'var(--accent)' : 'transparent'};
                "
                onclick={() => selectThis(pls)}
              >
                <Icon icon="lucide:list-music" class="w-4 h-4 shrink-0" style="color: {selectedPls?.id === pls.id ? 'var(--accent)' : 'var(--text-muted)'};" />
                <span class="text-sm" style="color: {selectedPls?.id === pls.id ? 'var(--accent)' : 'var(--text-primary)'};">
                  {pls.name}
                </span>
              </button>
            {/each}
          </div>
        {/if}
      </div>

      <!-- Footer -->
      <div
        class="flex justify-end gap-2 px-6 py-4 shrink-0"
        style="border-top: 1px solid var(--border);"
      >
        <button
          class="px-4 py-2 rounded-lg text-sm font-medium transition-all duration-200 hover:opacity-80"
          style="background-color: var(--bg-tertiary); color: var(--text-secondary);"
          onclick={() => toggleModalDeletePlsIsVisible()}
        >
          Cancelar
        </button>
        <button
          class="px-4 py-2 rounded-lg text-sm font-medium transition-all duration-200 hover:opacity-80"
          style="background-color: var(--error); color: white;"
          onclick={deletePls}
          disabled={!selectedPls}
        >
          Eliminar
        </button>
      </div>
    </div>
  </div>
{/if}
