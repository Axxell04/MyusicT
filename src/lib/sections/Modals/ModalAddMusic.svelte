<script lang="ts">
  import type { Music } from "$lib/interfaces/music.js";
  import type { Playlist } from "$lib/interfaces/playlist.js";
  import { onMount } from "svelte";
  import { scale } from "svelte/transition";
  import Icon from "@iconify/svelte";

  interface Props {
    modalAddMusicIsVisible: boolean;
    toggleModalAddMusicIsVisible: (visible?: boolean) => void;
    sendMessage: (command: string, content: object | string) => void;
    getMusics: (valueToSearch?: string, playlist?: Playlist, artists?: string[], returning?: boolean) => Promise<Music[] | undefined>;
    musicsOfPls: Music[];
    playlistSelected: Playlist | undefined;
  }

  let { modalAddMusicIsVisible, toggleModalAddMusicIsVisible, sendMessage, getMusics, musicsOfPls, playlistSelected }: Props = $props();

  let listMusics: Music[] = $state([]);
  let selectedMusics: Music[] = $state([]);

  function closeModal(e: Event) {
    toggleModalAddMusicIsVisible();
    e.stopImmediatePropagation();
  }

  function addMusics() {
    if (selectedMusics.length > 0) {
      sendMessage('add_musics_to_playlist', {
        playlist_id: playlistSelected?.id,
        musics_id: selectedMusics.map((m) => m.id),
      });
    }
  }

  async function initFunction() {
    const data = await getMusics('', undefined, undefined, true);
    if (typeof data !== "undefined") {
      listMusics = data.filter((music) => {
        return !musicsOfPls.find((mp) => mp.id === music.id);
      });
    }
  }

  function selectThis(music: Music) {
    if (selectedMusics.find((m) => m.id === music.id)) {
      selectedMusics = selectedMusics.filter((m) => m.id !== music.id);
    } else {
      selectedMusics = [...selectedMusics, music];
    }
  }

  function thisIsSelected(music: Music) {
    return !!selectedMusics.find((m) => m.id === music.id);
  }

  onMount(() => {
    initFunction();
  });
</script>

{#if modalAddMusicIsVisible}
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
    aria-labelledby="add-music-title"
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
          <Icon icon="lucide:plus-circle" class="w-5 h-5" style="color: var(--accent);" />
          <h3 id="add-music-title" class="text-lg font-semibold" style="color: var(--text-primary);">
            Agregar Canción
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
      <div class="flex flex-col gap-2 p-6 overflow-y-auto">
        {#if listMusics.length === 0}
          <div class="flex flex-col items-center gap-2 py-8">
            <Icon icon="lucide:music" class="w-8 h-8" style="color: var(--text-muted);" />
            <span class="text-sm" style="color: var(--text-muted);">
              No hay canciones disponibles
            </span>
          </div>
        {:else}
          {#each listMusics as music}
            <button
              class="flex items-center gap-3 w-full px-3 py-2 rounded-lg text-left transition-all duration-200"
              style="
                background-color: {thisIsSelected(music) ? 'var(--accent-light)' : 'transparent'};
                border: 1px solid {thisIsSelected(music) ? 'var(--accent)' : 'transparent'};
              "
              onclick={() => selectThis(music)}
            >
              <Icon
                icon={thisIsSelected(music) ? "lucide:check-circle" : "lucide:circle"}
                class="w-4 h-4 shrink-0"
                style="color: {thisIsSelected(music) ? 'var(--accent)' : 'var(--text-muted)'};"
              />
              <div class="flex flex-col min-w-0">
                <span class="text-sm truncate" style="color: {thisIsSelected(music) ? 'var(--accent)' : 'var(--text-primary)'};">
                  {music.name}
                </span>
                <span class="text-xs truncate" style="color: var(--text-secondary);">
                  {music.author}
                </span>
              </div>
            </button>
          {/each}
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
          onclick={() => toggleModalAddMusicIsVisible()}
        >
          Cancelar
        </button>
        <button
          class="px-4 py-2 rounded-lg text-sm font-medium transition-all duration-200 hover:opacity-80"
          style="background-color: var(--accent); color: white;"
          onclick={addMusics}
          disabled={selectedMusics.length === 0}
        >
          Agregar ({selectedMusics.length})
        </button>
      </div>
    </div>
  </div>
{/if}
