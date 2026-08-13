<script lang="ts">
  import type { Music } from "$lib/interfaces/music";
  import type { Playlist } from "$lib/interfaces/playlist.js";
  import Icon from "@iconify/svelte";

  interface Props {
    playlist: Playlist;
    musicCount: number;
    isSelected: boolean;
    onSelect: (playlist: Playlist) => void;
    onDelete?: (playlist: Playlist) => void;
  }

  let { playlist, musicCount, isSelected, onSelect, onDelete }: Props = $props();
</script>

<!-- svelte-ignore a11y_no_noninteractive_element_interactions -->
<div
  class="group flex flex-col p-2 rounded-xl transition-all duration-200 cursor-pointer w-24 shrink-0 relative"
  style="
    background-color: {isSelected ? 'var(--accent-light)' : 'var(--bg-card)'};
    border: 1px solid {isSelected ? 'var(--accent)' : 'var(--border)'};
    box-shadow: {isSelected ? 'var(--shadow-md)' : 'var(--shadow-sm)'};
  "
  onclick={() => onSelect(playlist)}
  onkeydown={(e) => { if (e.key === 'Enter' || e.key === ' ') onSelect(playlist); }}
  role="button"
  tabindex="0"
>
  <!-- Thumbnail -->
  <div class="relative">
    <div
      class="flex items-center justify-center w-full aspect-square rounded-lg mb-2 transition-transform duration-200 group-hover:scale-105"
      style="background: var(--accent-gradient);"
    >
      <Icon icon="lucide:list-music" class="w-7 h-7 text-white/90" />
    </div>

    <!-- Delete button -->
    {#if onDelete && playlist.id !== 0 && isSelected}
      <!-- svelte-ignore a11y_no_noninteractive_element_interactions -->
      <div
        class="absolute top-0.5 right-0.5 p-1 rounded-full transition-all duration-200 hover:scale-110 cursor-pointer"
        style="background-color: var(--error); color: white;"
        onclick={(e) => { e.stopPropagation(); onDelete(playlist); }}
        onkeydown={(e) => { if (e.key === 'Enter' || e.key === ' ') { e.stopPropagation(); onDelete(playlist); } }}
        role="button"
        tabindex="0"
        title="Eliminar playlist"
      >
        <Icon icon="lucide:trash-2" class="w-2.5 h-2.5" />
      </div>
    {/if}
  </div>

  <!-- Info -->
  <div class="flex flex-col gap-0.5 text-left min-w-0">
    <span
      class="text-xs font-medium truncate leading-tight"
      style="color: {isSelected ? 'var(--accent)' : 'var(--text-primary)'};"
    >
      {playlist.name}
    </span>
    <span class="text-[10px] leading-tight" style="color: var(--text-muted);">
      {musicCount} {musicCount === 1 ? 'canción' : 'canciones'}
    </span>
  </div>
</div>
