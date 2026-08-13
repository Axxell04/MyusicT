<script lang="ts">
  import type { Music } from "$lib/interfaces/music.js";
  import Icon from "@iconify/svelte";

  interface Props {
    music: Music;
    musicSelected: Music | undefined;
    isPlaying: boolean;
    selectMusic: (music: Music) => void;
  }

  let { music, musicSelected, isPlaying, selectMusic }: Props = $props();

  let isSelected = $derived(music.id === musicSelected?.id);
  let isCurrentlyPlaying = $derived(isSelected && isPlaying);
</script>

<div
  class="group flex items-center gap-3 w-full p-3 rounded-xl transition-all duration-200 cursor-pointer"
  style="
    background-color: {isSelected ? 'var(--accent-light)' : 'transparent'};
    border: 1px solid {isSelected ? 'var(--accent)' : 'transparent'};
  "
  role="button"
  tabindex="0"
  onclick={() => selectMusic(music)}
  onkeydown={(e) => {
    if (e.key === 'Enter' || e.key === ' ') {
      e.preventDefault();
      selectMusic(music);
    }
  }}
>
  <!-- Thumbnail / Playing indicator -->
  <div
    class="flex items-center justify-center w-10 h-10 rounded-lg shrink-0 transition-transform duration-200 group-hover:scale-105"
    style="background: var(--accent-gradient);"
  >
    {#if isCurrentlyPlaying}
      <div class="flex gap-0.5 items-end h-4">
        <div class="w-0.5 bg-white rounded-full animate-pulse" style="height: 60%; animation-delay: 0ms;"></div>
        <div class="w-0.5 bg-white rounded-full animate-pulse" style="height: 100%; animation-delay: 150ms;"></div>
        <div class="w-0.5 bg-white rounded-full animate-pulse" style="height: 40%; animation-delay: 300ms;"></div>
        <div class="w-0.5 bg-white rounded-full animate-pulse" style="height: 80%; animation-delay: 450ms;"></div>
      </div>
    {:else}
      <Icon icon="lucide:music" class="w-5 h-5 text-white/90" />
    {/if}
  </div>

  <!-- Info -->
  <div class="flex flex-col flex-1 min-w-0 gap-0.5">
    <span
      class="text-sm font-medium truncate"
      style="color: {isSelected ? 'var(--accent)' : 'var(--text-primary)'};"
    >
      {music.name}
    </span>
    <span class="text-xs truncate" style="color: var(--text-secondary);">
      {music.author}
    </span>
  </div>

  <!-- Duration -->
  <span class="text-xs shrink-0" style="color: var(--text-muted);">
    {#if music.duration.split(":")[0] === "00"}
    {music.duration.substring(3)}
    {:else}
    {music.duration}
    {/if}
  </span>
</div>
