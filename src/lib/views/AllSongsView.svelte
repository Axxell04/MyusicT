<script lang="ts">
  import type { Music } from "$lib/interfaces/music.js";
  import type { Playlist } from "$lib/interfaces/playlist.js";
  import MusicItem from "$lib/components/MusicItem.svelte";
  import Icon from "@iconify/svelte";

  interface Props {
    musics: Music[];
    musicSelected: Music | undefined;
    isPlaying: boolean;
    selectMusic: (music: Music) => void;
    toggleModalRemoveMusicIsVisible: (visible?: boolean) => void;
  }

  let { musics, musicSelected, isPlaying, selectMusic, toggleModalRemoveMusicIsVisible }: Props = $props();
</script>

<div class="flex flex-col h-full overflow-auto scroll-app p-4 pt-6">
  {#if musics.length === 0}
    <!-- Empty state -->
    <div class="flex flex-col items-center justify-center h-full gap-4">
      <div
        class="flex items-center justify-center w-20 h-20 rounded-full"
        style="background-color: var(--accent-light);"
      >
        <Icon icon="lucide:music" class="w-10 h-10" style="color: var(--accent);" />
      </div>
      <div class="flex flex-col items-center gap-2 text-center">
        <h3 class="text-lg font-semibold" style="color: var(--text-primary);">
          No hay canciones
        </h3>
        <p class="text-sm" style="color: var(--text-secondary);">
          Conecta al servidor para sincronizar tu música
        </p>
      </div>
    </div>
  {:else}
    <!-- Songs list -->
    <section
      class="p-4 rounded-xl"
      style="background-color: var(--bg-card); border: 1px solid var(--border);"
    >
      <div class="flex items-center gap-3 mb-4">
        <div
          class="flex items-center justify-center w-10 h-10 rounded-lg"
          style="background: var(--accent-gradient);"
        >
          <Icon icon="lucide:music" class="w-5 h-5 text-white" />
        </div>
        <div class="flex flex-col flex-1 min-w-0">
          <h3 class="text-lg font-semibold" style="color: var(--text-primary);">
            Todas las Canciones
          </h3>
          <span class="text-sm" style="color: var(--text-secondary);">
            {musics.length} {musics.length === 1 ? 'canción' : 'canciones'}
          </span>
        </div>
        <button
          class="flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-sm font-medium transition-all duration-200 hover:opacity-80 shrink-0"
          style="background-color: var(--error); color: white;"
          onclick={() => toggleModalRemoveMusicIsVisible(true)}
          title="Eliminar canciones del servidor"
        >
          <Icon icon="lucide:trash-2" class="w-4 h-4" />
          <span class="hidden sm:inline">Eliminar</span>
        </button>
      </div>

      <div class="flex flex-col gap-1">
        {#each musics as music}
          <MusicItem
            {music}
            {musicSelected}
            {isPlaying}
            {selectMusic}
          />
        {/each}
      </div>
    </section>
  {/if}
</div>
