<script lang="ts">
  import type { Music } from "$lib/interfaces/music.js";
  import type { Playlist } from "$lib/interfaces/playlist.js";
  import { addMusicsToPlaylistLocal } from "$lib/core/db";
  import { ONLINE } from "$lib/stores/config";
  import { onMount } from "svelte";
  import { scale, slide } from "svelte/transition";
  import Icon from "@iconify/svelte";

  interface Props {
    modalAddMusicIsVisible: boolean;
    toggleModalAddMusicIsVisible: (visible?: boolean) => void;
    sendMessage: (command: string, content: object | string) => void;
    getMusics: (valueToSearch?: string, playlist?: Playlist, artists?: string[], returning?: boolean) => Promise<Music[] | undefined>;
    getPlaylists: (returning?: boolean) => Promise<Playlist[] | undefined>;
    musicsOfPls: Music[];
    playlistSelected: Playlist | undefined;
  }

  let { modalAddMusicIsVisible, toggleModalAddMusicIsVisible, sendMessage, getMusics, getPlaylists, musicsOfPls, playlistSelected }: Props = $props();

  let allMusics: Music[] = $state([]);
  let selectedMusics: Music[] = $state([]);
  let searchFilter = $state("");
  let selectedArtists: string[] = $state([]);
  let showArtistPanel = $state(false);
  let artistSearchFilter = $state("");

  const artists = $derived(() => {
    const artistSet = new Set(allMusics.map(m => m.author));
    const sorted = Array.from(artistSet).sort();
    if (!artistSearchFilter) return sorted;
    return sorted.filter(a => a.toLowerCase().includes(artistSearchFilter.toLowerCase()));
  });

  const filteredMusics = $derived(() => {
    let result = allMusics;
    if (searchFilter) {
      const pattern = searchFilter.toLowerCase();
      result = result.filter(m => 
        m.name.toLowerCase().includes(pattern) || 
        m.author.toLowerCase().includes(pattern)
      );
    }
    if (selectedArtists.length > 0) {
      result = result.filter(m => selectedArtists.includes(m.author));
    }
    return result;
  });

  const selectedCount = $derived(selectedMusics.length);

  function closeModal(e: Event) {
    toggleModalAddMusicIsVisible();
    e.stopImmediatePropagation();
  }

  async function addMusics() {
    if (selectedMusics.length > 0 && playlistSelected) {
      const musicsIds = selectedMusics.map((m) => m.id);
      if ($ONLINE) {
        sendMessage('add_musics_to_playlist', {
          playlist_id: playlistSelected.id,
          musics_id: musicsIds,
        });
      } else {
        // Modo offline: actualizar la base de datos local directamente
        await addMusicsToPlaylistLocal(playlistSelected.id, musicsIds);
        selectedMusics = [];
        await getMusics('', playlistSelected);
        await getPlaylists();
        toggleModalAddMusicIsVisible(false);
      }
    }
  }

  async function initFunction() {
    const data = await getMusics('', undefined, undefined, true);
    if (typeof data !== "undefined") {
      allMusics = data.filter((music) => {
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

  function toggleArtist(artist: string) {
    if (selectedArtists.includes(artist)) {
      selectedArtists = selectedArtists.filter(a => a !== artist);
    } else {
      selectedArtists = [...selectedArtists, artist];
    }
  }

  function selectAllArtists() {
    selectedArtists = artists();
  }

  function clearArtistSelection() {
    selectedArtists = [];
  }

  function toggleArtistPanel() {
    showArtistPanel = !showArtistPanel;
    if (showArtistPanel) {
      artistSearchFilter = "";
    }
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

      <!-- Search + Artist Toggle -->
      <div class="flex items-center gap-2 px-6 pt-4 shrink-0">
        <!-- Search input -->
        <div
          class="flex items-center flex-1 min-w-0 gap-2 px-3 py-2 rounded-xl transition-all duration-200"
          style="background-color: var(--bg-tertiary); border: 1px solid var(--border);"
        >
          <Icon icon="lucide:search" class="w-4 h-4 shrink-0" style="color: var(--text-muted);" />
          <input
            bind:value={searchFilter}
            type="text"
            class="flex-1 min-w-0 bg-transparent outline-none text-sm"
            style="color: var(--text-primary);"
            spellcheck="false"
            placeholder="Buscar por nombre..."
          />
          {#if searchFilter}
            <button
              class="p-1 rounded-full transition-colors duration-200 hover:opacity-80"
              style="color: var(--text-muted);"
              onclick={() => searchFilter = ""}
            >
              <Icon icon="lucide:x" class="w-4 h-4" />
            </button>
          {/if}
        </div>

        <!-- Artist Toggle Button -->
        <button
          class="flex items-center gap-1.5 px-3 py-2 rounded-xl text-sm font-medium transition-all duration-200 hover:opacity-80 shrink-0"
          style="
            background-color: {showArtistPanel ? 'var(--accent)' : selectedArtists.length > 0 ? 'var(--accent)' : 'var(--bg-tertiary)'};
            color: {showArtistPanel || selectedArtists.length > 0 ? 'white' : 'var(--text-secondary)'};
            border: 1px solid {showArtistPanel || selectedArtists.length > 0 ? 'var(--accent)' : 'var(--border)'};
          "
          onclick={toggleArtistPanel}
        >
          <Icon icon="lucide:users" class="w-4 h-4" />
          {#if selectedArtists.length > 0 && !showArtistPanel}
            <span
              class="text-[10px] px-1.5 py-0.5 rounded-full"
              style="background-color: white; color: var(--accent);"
            >
              {selectedArtists.length}
            </span>
          {/if}
        </button>
      </div>

      <!-- Selected count -->
      {#if selectedCount > 0 && !showArtistPanel}
        <div class="px-6 pt-2 shrink-0">
          <span class="text-xs font-medium" style="color: var(--accent);">
            {selectedCount} seleccionada{selectedCount > 1 ? 's' : ''}
          </span>
        </div>
      {/if}

      <!-- Content: Artist Panel or Music List -->
      <div class="flex-1 overflow-y-auto scroll-app min-h-0 p-4">
        {#if showArtistPanel}
          <!-- Artist Panel -->
          <div transition:slide={{ duration: 200 }} class="flex flex-col gap-3">
            <!-- Artist search -->
            <div
              class="flex items-center gap-2 px-3 py-2 rounded-lg"
              style="background-color: var(--bg-tertiary);"
            >
              <Icon icon="lucide:search" class="w-4 h-4" style="color: var(--text-muted);" />
              <input
                bind:value={artistSearchFilter}
                type="text"
                class="flex-1 bg-transparent outline-none text-sm"
                style="color: var(--text-primary);"
                placeholder="Buscar artista..."
              />
            </div>

            <!-- Actions -->
            <div class="flex items-center gap-2">
              <button
                class="text-xs font-medium px-3 py-1.5 rounded-lg transition-colors duration-200"
                style="background-color: var(--accent-light); color: var(--accent);"
                onclick={selectAllArtists}
              >
                Todos
              </button>
              <button
                class="text-xs font-medium px-3 py-1.5 rounded-lg transition-colors duration-200"
                style="background-color: var(--bg-tertiary); color: var(--text-muted);"
                onclick={clearArtistSelection}
              >
                Limpiar
              </button>
              <span class="text-xs ml-auto" style="color: var(--text-muted);">
                {selectedArtists.length} de {artists().length}
              </span>
            </div>

            <!-- Artist list -->
            <div class="flex flex-col gap-1">
              {#each artists() as artist}
                {@const isSelected = selectedArtists.includes(artist)}
                <button
                  class="flex items-center gap-3 w-full px-3 py-2.5 rounded-lg text-left transition-all duration-150 hover:opacity-80"
                  style="background-color: {isSelected ? 'var(--accent-light)' : 'var(--bg-tertiary)'};"
                  onclick={() => toggleArtist(artist)}
                >
                  <div
                    class="w-5 h-5 rounded flex items-center justify-center shrink-0"
                    style="
                      background-color: {isSelected ? 'var(--accent)' : 'transparent'};
                      border: 1px solid {isSelected ? 'var(--accent)' : 'var(--border)'};
                    "
                  >
                    {#if isSelected}
                      <Icon icon="lucide:check" class="w-3 h-3 text-white" />
                    {/if}
                  </div>
                  <span
                    class="text-sm truncate"
                    style="color: {isSelected ? 'var(--accent)' : 'var(--text-primary)'};"
                  >
                    {artist}
                  </span>
                </button>
              {/each}

              {#if artists().length === 0}
                <div class="flex flex-col items-center gap-2 py-8">
                  <Icon icon="lucide:users" class="w-8 h-8" style="color: var(--text-muted);" />
                  <span class="text-sm" style="color: var(--text-muted);">No se encontraron artistas</span>
                </div>
              {/if}
            </div>
          </div>
        {:else}
          <!-- Music List -->
          {#if filteredMusics().length === 0}
            <div class="flex flex-col items-center gap-2 py-8">
              <Icon icon="lucide:music" class="w-8 h-8" style="color: var(--text-muted);" />
              <span class="text-sm" style="color: var(--text-muted);">
                {allMusics.length === 0 ? 'No hay canciones disponibles' : 'No se encontraron resultados'}
              </span>
            </div>
          {:else}
            <div class="flex flex-col gap-1">
              {#each filteredMusics() as music}
                {@const isSelected = thisIsSelected(music)}
                <button
                  class="flex items-center gap-3 w-full px-3 py-2 rounded-lg text-left transition-all duration-200"
                  style="
                    background-color: {isSelected ? 'var(--accent-light)' : 'transparent'};
                    border: 1px solid {isSelected ? 'var(--accent)' : 'transparent'};
                  "
                  onclick={() => selectThis(music)}
                >
                  <Icon
                    icon={isSelected ? "lucide:check-circle" : "lucide:circle"}
                    class="w-4 h-4 shrink-0"
                    style="color: {isSelected ? 'var(--accent)' : 'var(--text-muted)'};"
                  />
                  <div class="flex flex-col min-w-0">
                    <span class="text-sm truncate" style="color: {isSelected ? 'var(--accent)' : 'var(--text-primary)'};">
                      {music.name}
                    </span>
                    <span class="text-xs truncate" style="color: var(--text-secondary);">
                      {music.author}
                    </span>
                  </div>
                </button>
              {/each}
            </div>
          {/if}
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
          disabled={selectedCount === 0}
        >
          Agregar ({selectedCount})
        </button>
      </div>
    </div>
  </div>
{/if}