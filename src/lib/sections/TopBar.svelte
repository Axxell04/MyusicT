<script lang="ts">
  import type { Music } from "$lib/interfaces/music.js";
  import Icon from "@iconify/svelte";
  import ArtistFilter from "$lib/components/ArtistFilter.svelte";
  import type { Playlist } from "$lib/interfaces/playlist.js";
  import { onMount } from "svelte";

  interface Props {
    getMusics: (valueToSearch?: string, playlist?: Playlist, artists?: string[]) => void;
    allMusics: Music[];
    selectedArtists: string[];
    onArtistsChange: (artists: string[]) => void;
    playing?: boolean;
    play?: () => void;
    pause?: () => void;
  }

  let {
    getMusics,
    allMusics,
    selectedArtists,
    onArtistsChange,
    playing,
    play,
    pause
  }: Props = $props();

  let valueToSearch = $state("");
  let inputSearch: HTMLInputElement | undefined = $state();
  let inputSearchIsFocused = $state(false);

  function clearValueToSearch() {
    valueToSearch = "";
    getMusics("", undefined, selectedArtists);
    focusInputSearch();
  }

  function handleSearch() {
    getMusics(valueToSearch, undefined, selectedArtists);
  }

  function handleArtistsChange(artists: string[]) {
    onArtistsChange(artists);
    getMusics(valueToSearch, undefined, artists);
  }

  function focusInputSearch() {
    if (!inputSearch) return;
    inputSearch.focus();
  }

  function eventsKeyboard(event: Event) {
    if (inputSearchIsFocused) return;
    const keyboardEvent = event as KeyboardEvent;
    if (keyboardEvent.code.toLowerCase() === "space") {
      if (playing && pause) {
        pause();
      } else if (play) {
        play();
      }
    }
  }

  function handleInputSearchFocus() {
    inputSearchIsFocused = true;
  }

  function handleInputSearchBlur() {
    inputSearchIsFocused = false;
  }

  onMount(() => {
    window.addEventListener("keypress", eventsKeyboard);
    return () => {
      window.removeEventListener("keypress", eventsKeyboard);
    };
  });
</script>

<header
  class="flex items-center gap-4 px-4 py-3 h-16 shrink-0"
  style="background-color: var(--bg-secondary); border-bottom: 1px solid var(--border);"
>
  <!-- Logo -->
  <div class="flex items-center gap-2 shrink-0">
    <Icon icon="lucide:music" class="w-6 h-6" style="color: var(--accent);" />
    <span class="text-lg font-semibold hidden sm:block" style="color: var(--text-primary);">
      MyusicT
    </span>
  </div>

  <!-- Search + Artist Filter -->
  <div class="flex items-center flex-1 max-w-lg gap-2 min-w-0">
    <!-- Search input -->
    <div
      class="flex items-center flex-1 min-w-0 gap-2 px-3 py-2 rounded-xl transition-all duration-200"
      style="
        background-color: var(--bg-tertiary);
        border: 1px solid var(--border);
      "
    >
      <Icon icon="lucide:search" class="w-4 h-4 shrink-0" style="color: var(--text-muted);" />
      <input
        bind:value={valueToSearch}
        bind:this={inputSearch}
        type="text"
        class="flex-1 min-w-0 bg-transparent outline-none text-sm"
        style="color: var(--text-primary);"
        oninput={handleSearch}
        spellcheck="false"
        placeholder="Buscar canción o artista..."
        onfocus={handleInputSearchFocus}
        onblur={handleInputSearchBlur}
      />
      {#if valueToSearch}
        <button
          class="p-1 rounded-full transition-colors duration-200 hover:opacity-80"
          style="color: var(--text-muted);"
          onclick={clearValueToSearch}
        >
          <Icon icon="lucide:x" class="w-4 h-4" />
        </button>
      {/if}
    </div>

    <!-- Artist Filter -->
    <div class="shrink-0">
      <ArtistFilter
        {allMusics}
        {selectedArtists}
        onSelectionChange={handleArtistsChange}
      />
    </div>
  </div>
</header>
