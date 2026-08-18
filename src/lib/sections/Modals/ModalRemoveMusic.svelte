<script lang="ts">
  import type { Music } from "$lib/interfaces/music.js";
  import type { Playlist } from "$lib/interfaces/playlist.js";
  import { deleteMusicsLocal, removeMusicsFromPlaylistLocal } from "$lib/core/db";
  import { ONLINE } from "$lib/stores/config";
  import { onMount } from "svelte";
  import { scale } from "svelte/transition";
  import Icon from "@iconify/svelte";

  interface Props {
    modalRemoveMusicIsVisible: boolean;
    toggleModalRemoveMusicIsVisible: (visible?: boolean) => void;
    sendMessage: (command: string, content: object | string) => void;
    getMusics: (valueToSearch?: string, playlist?: Playlist, artists?: string[], returning?: boolean) => Promise<Music[] | undefined>;
    getPlaylists: (returning?: boolean) => Promise<Playlist[] | undefined>;
    musicsOfPls: Music[];
    playlistSelected: Playlist | undefined;
  }

  let { modalRemoveMusicIsVisible, toggleModalRemoveMusicIsVisible, sendMessage, getMusics, getPlaylists, musicsOfPls, playlistSelected }: Props = $props();

  let listMusics: Music[] = $state([]);
  let selectedMusics: Music[] = $state([]);

  function closeModal(e: Event) {
    toggleModalRemoveMusicIsVisible();
    e.stopImmediatePropagation();
  }

  async function removeMusics() {
    if (selectedMusics.length > 0 && playlistSelected) {
      if (playlistSelected.id === 0 && $ONLINE) {
        sendMessage('delete_musics', {
          id_list: selectedMusics.map((m) => m.id),
        });
      } else if (playlistSelected.id === 0 && !$ONLINE) {
        // Modo offline: eliminar de la base de datos y disco local
        await deleteMusicsLocal(selectedMusics.map((m) => m.id));
        selectedMusics = [];
        await getMusics('', playlistSelected);
        await getPlaylists();
        toggleModalRemoveMusicIsVisible(false);
      } else if ($ONLINE) {
        sendMessage('remove_music_of_playlist', {
          playlist_id: playlistSelected.id,
          musics_id: selectedMusics.map((m) => m.id),
        });
      } else {
        // Modo offline: actualizar la base de datos local directamente
        await removeMusicsFromPlaylistLocal(playlistSelected.id, selectedMusics.map((m) => m.id));
        selectedMusics = [];
        await getMusics('', playlistSelected);
        await getPlaylists();
        toggleModalRemoveMusicIsVisible(false);
      }
    }
  }

  async function initFunction() {
    listMusics = musicsOfPls;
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

{#if modalRemoveMusicIsVisible}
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
    aria-labelledby="remove-music-title"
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
          <Icon icon="lucide:minus-circle" class="w-5 h-5" style="color: var(--error);" />
          <h3 id="remove-music-title" class="text-lg font-semibold" style="color: var(--text-primary);">
            {#if playlistSelected?.id === 0}
              Eliminar Canción
            {:else}
              Remover Canción
            {/if}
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
      <div class="flex flex-col gap-2 p-6 overflow-y-auto scroll-app">
        {#if listMusics.length === 0}
          <div class="flex flex-col items-center gap-2 py-8">
            <Icon icon="lucide:music" class="w-8 h-8" style="color: var(--text-muted);" />
            <span class="text-sm" style="color: var(--text-muted);">
              No hay canciones
            </span>
          </div>
        {:else}
          {#each listMusics as music}
            <button
              class="flex items-center gap-3 w-full px-3 py-2 rounded-lg text-left transition-all duration-200"
              style="
                background-color: {thisIsSelected(music) ? 'var(--error-light)' : 'transparent'};
                border: 1px solid {thisIsSelected(music) ? 'var(--error)' : 'transparent'};
              "
              onclick={() => selectThis(music)}
            >
              <Icon
                icon={thisIsSelected(music) ? "lucide:check-circle" : "lucide:circle"}
                class="w-4 h-4 shrink-0"
                style="color: {thisIsSelected(music) ? 'var(--error)' : 'var(--text-muted)'};"
              />
              <div class="flex flex-col min-w-0">
                <span class="text-sm truncate" style="color: {thisIsSelected(music) ? 'var(--error)' : 'var(--text-primary)'};">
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
          onclick={() => toggleModalRemoveMusicIsVisible()}
        >
          Cancelar
        </button>
        <button
          class="px-4 py-2 rounded-lg text-sm font-medium transition-all duration-200 hover:opacity-80"
          style="background-color: var(--error); color: white;"
          onclick={removeMusics}
          disabled={selectedMusics.length === 0}
        >
          {#if playlistSelected?.id === 0}
            Eliminar ({selectedMusics.length})
          {:else}
            Remover ({selectedMusics.length})
          {/if}
        </button>
      </div>
    </div>
  </div>
{/if}
