<script lang="ts">
  import type { Music } from "$lib/interfaces/music.js";
  import Icon from "@iconify/svelte";
  import { slide } from "svelte/transition";

  interface Props {
    allMusics: Music[];
    selectedArtists: string[];
    onSelectionChange: (artists: string[]) => void;
  }

  let { allMusics, selectedArtists, onSelectionChange }: Props = $props();

  let isOpen = $state(false);
  let searchFilter = $state("");

  const artists = $derived(() => {
    const artistSet = new Set(allMusics.map(m => m.author));
    const sorted = Array.from(artistSet).sort();
    if (!searchFilter) return sorted;
    return sorted.filter(a => a.toLowerCase().includes(searchFilter.toLowerCase()));
  });

  const selectedCount = $derived(selectedArtists.length);

  function toggleArtist(artist: string) {
    if (selectedArtists.includes(artist)) {
      onSelectionChange(selectedArtists.filter(a => a !== artist));
    } else {
      onSelectionChange([...selectedArtists, artist]);
    }
  }

  function selectAll() {
    onSelectionChange(artists());
  }

  function clearSelection() {
    onSelectionChange([]);
  }

  function toggleOpen() {
    isOpen = !isOpen;
    if (!isOpen) {
      searchFilter = "";
    }
  }
</script>

<div class="relative">
  <!-- Trigger button -->
  <button
    class="flex items-center gap-1.5 px-3 py-2 rounded-xl text-sm font-medium transition-all duration-200 hover:opacity-80"
    style="
      background-color: {selectedCount > 0 ? 'var(--accent)' : 'var(--bg-tertiary)'};
      color: {selectedCount > 0 ? 'white' : 'var(--text-secondary)'};
      border: 1px solid {selectedCount > 0 ? 'var(--accent)' : 'var(--border)'};
    "
    onclick={toggleOpen}
  >
    <Icon icon="lucide:users" class="w-4 h-4" />
    <span class="hidden sm:inline">Artistas</span>
    {#if selectedCount > 0}
      <span
        class="text-[10px] px-1.5 py-0.5 rounded-full"
        style="background-color: {selectedCount > 0 ? 'white' : 'var(--accent)'}; color: {selectedCount > 0 ? 'var(--accent)' : 'white'};"
      >
        {selectedCount}
      </span>
    {/if}
  </button>

  <!-- Dropdown -->
  {#if isOpen}
    <div
      transition:slide={{ duration: 200 }}
      class="absolute top-full mt-2 rounded-xl overflow-hidden z-50 right-0 w-72 max-w-[calc(100vw-2rem)]"
      style="background-color: var(--bg-card); border: 1px solid var(--border); box-shadow: var(--shadow-lg);"
    >
      <!-- Search input -->
      <div class="p-2 border-b" style="border-color: var(--border);">
        <div
          class="flex items-center gap-2 px-2 py-1.5 rounded-lg"
          style="background-color: var(--bg-tertiary);"
        >
          <Icon icon="lucide:search" class="w-3 h-3" style="color: var(--text-muted);" />
          <input
            bind:value={searchFilter}
            type="text"
            class="flex-1 bg-transparent outline-none text-xs"
            style="color: var(--text-primary);"
            placeholder="Buscar artista..."
          />
        </div>
      </div>

      <!-- Actions -->
      <div class="flex items-center gap-2 px-3 py-2 border-b" style="border-color: var(--border);">
        <button
          class="text-[10px] font-medium px-2 py-1 rounded transition-colors duration-200"
          style="color: var(--accent);"
          onclick={selectAll}
        >
          Todos
        </button>
        <button
          class="text-[10px] font-medium px-2 py-1 rounded transition-colors duration-200"
          style="color: var(--text-muted);"
          onclick={clearSelection}
        >
          Limpiar
        </button>
        <span class="text-[10px] ml-auto" style="color: var(--text-muted);">
          {selectedCount} de {artists().length}
        </span>
      </div>

      <!-- Artist list -->
      <div class="max-h-48 overflow-y-auto scroll-app">
        {#each artists() as artist}
          {@const isSelected = selectedArtists.includes(artist)}
          <button
            class="flex items-center gap-2 w-full px-3 py-2 text-left transition-colors duration-150 hover:opacity-80"
            style="background-color: {isSelected ? 'var(--accent-light)' : 'transparent'};"
            onclick={() => toggleArtist(artist)}
          >
            <div
              class="w-4 h-4 rounded flex items-center justify-center shrink-0"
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
          <div class="px-3 py-4 text-center">
            <span class="text-xs" style="color: var(--text-muted);">No se encontraron artistas</span>
          </div>
        {/if}
      </div>
    </div>
  {/if}
</div>

<!-- Backdrop to close dropdown -->
{#if isOpen}
  <!-- svelte-ignore a11y_no_static_element_interactions -->
  <div
    class="fixed inset-0 z-40"
    onclick={toggleOpen}
    onkeydown={(e) => { if (e.key === 'Escape') toggleOpen(); }}
  ></div>
{/if}
