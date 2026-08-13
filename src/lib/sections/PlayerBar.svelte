<script lang="ts">
  import type { Music } from "$lib/interfaces/music.js";
  import type { PlayerTime } from "$lib/interfaces/playerTime.js";
  import Icon from "@iconify/svelte";
  import { scale, slide } from "svelte/transition";

  interface Props {
    playerCurrentTime: PlayerTime;
    playerTotalTime: PlayerTime;
    playerVolume: number;
    playing: boolean;
    randomMode: boolean;
    musicSelected: Music | undefined;
    updatePlayerCurrentTime: (e: Event) => void;
    updatePlayerVolume: (e: Event) => void;
    play: () => void;
    pause: () => void;
    playNextMusic: () => void;
    playPreviusMusic: () => void;
    toggleRandomMode: () => void;
  }

  let {
    playerCurrentTime,
    playerTotalTime,
    playerVolume,
    playing,
    updatePlayerCurrentTime,
    updatePlayerVolume,
    play,
    pause,
    playNextMusic,
    playPreviusMusic,
    musicSelected,
    randomMode,
    toggleRandomMode,
  }: Props = $props();

  let volumeIsVisible = $state(false);

  function toggleVolume() {
    volumeIsVisible = !volumeIsVisible;
  }

  function getVolumeIcon() {
    if (playerVolume >= 0.9) return "lucide:volume-2";
    if (playerVolume >= 0.5) return "lucide:volume-1";
    if (playerVolume > 0) return "lucide:volume";
    return "lucide:volume-x";
  }
</script>

<footer
  class="flex flex-col sm:flex-row items-center gap-2 sm:gap-4 px-3 sm:px-4 py-2 sm:py-3 shrink-0"
  style="background-color: var(--bg-secondary); border-top: 1px solid var(--border);"
>
  <!-- Mobile: Compact song info -->
  <div class="flex sm:hidden items-center gap-2 w-full">
    <div
      class="flex items-center justify-center w-10 h-10 rounded-lg shrink-0"
      style="background: var(--accent-gradient);"
    >
      <Icon icon="lucide:music" class="w-5 h-5 text-white/90" />
    </div>
    <div class="flex flex-col min-w-0 flex-1 gap-0.5">
      {#if musicSelected}
        <span class="text-xs font-medium truncate" style="color: var(--text-primary);">
          {musicSelected.name}
        </span>
        <span class="text-[10px] truncate" style="color: var(--text-secondary);">
          {musicSelected.author}
        </span>
      {:else}
        <span class="text-xs font-medium truncate" style="color: var(--text-muted);">
          Sin canción
        </span>
      {/if}
    </div>
  </div>

  <!-- Mobile: Controls + Progress -->
  <div class="flex sm:hidden flex-col gap-1.5 w-full">
    <!-- Progress bar -->
    <div class="flex items-center gap-1.5 w-full px-1">
      <span class="text-[10px] w-8 text-right" style="color: var(--text-muted);">
        {playerCurrentTime.asString || '00:00'}
      </span>
      <input
        type="range"
        class="flex-1 h-1"
        max={playerTotalTime.asNumber}
        min={0}
        value={playerCurrentTime.asNumber}
        oninput={(e) => updatePlayerCurrentTime(e)}
      />
      <span class="text-[10px] w-8" style="color: var(--text-muted);">
        {playerTotalTime.asString || '00:00'}
      </span>
    </div>

    <!-- Controls row -->
    <div class="flex items-center justify-between gap-2">
      <!-- Left: Random -->
      <button
        class="p-1.5 rounded-full transition-all duration-200 active:scale-95"
        style="color: {randomMode ? 'var(--accent)' : 'var(--text-secondary)'};"
        onclick={toggleRandomMode}
      >
        <Icon icon="lucide:shuffle" class="w-4 h-4" />
      </button>

      <!-- Center: Prev / Play / Next -->
      <div class="flex items-center gap-1">
        <button
          class="p-1.5 rounded-full transition-all duration-200 active:scale-95"
          style="color: var(--text-secondary);"
          onclick={playPreviusMusic}
        >
          <Icon icon="lucide:skip-back" class="w-4 h-4" />
        </button>

        <button
          class="p-2.5 rounded-full transition-all duration-200 active:scale-95"
          style="background-color: var(--accent); color: white;"
          onclick={playing ? pause : play}
        >
          {#if playing}
            <Icon icon="lucide:pause" class="w-5 h-5" />
          {:else}
            <Icon icon="lucide:play" class="w-5 h-5" />
          {/if}
        </button>

        <button
          class="p-1.5 rounded-full transition-all duration-200 active:scale-95"
          style="color: var(--text-secondary);"
          onclick={playNextMusic}
        >
          <Icon icon="lucide:skip-forward" class="w-4 h-4" />
        </button>
      </div>

      <!-- Right: Volume -->
      <div class="relative">
        <button
          class="p-1.5 rounded-full transition-all duration-200 active:scale-95"
          style="color: var(--text-secondary);"
          onclick={toggleVolume}
        >
          <Icon icon={getVolumeIcon()} class="w-4 h-4" />
        </button>

        {#if volumeIsVisible}
          <div
            transition:slide={{ axis: 'y' }}
            class="absolute bottom-full left-1/2 -translate-x-1/2 mb-2 p-2 rounded-xl w-10"
            style="background-color: var(--bg-card); border: 1px solid var(--border); box-shadow: var(--shadow-lg);"
          >
            <div class="flex flex-col items-center gap-1">
              <span class="text-[10px]" style="color: var(--text-muted);">
                {Math.round(playerVolume * 100)}
              </span>
              <input
                type="range"
                class="h-20 w-1.5"
                style="writing-mode: vertical-lr; direction: rtl;"
                max={1}
                min={0}
                step={0.01}
                value={playerVolume}
                oninput={(e) => updatePlayerVolume(e)}
              />
            </div>
          </div>
        {/if}
      </div>
    </div>
  </div>

  <!-- Desktop: Song Info -->
  <div class="hidden sm:flex items-center gap-3 min-w-0 w-48 lg:w-64 shrink-0">
    <div
      class="flex items-center justify-center w-10 h-10 lg:w-12 lg:h-12 rounded-lg shrink-0"
      style="background: var(--accent-gradient);"
    >
      <Icon icon="lucide:music" class="w-5 h-5 lg:w-6 lg:h-6 text-white/90" />
    </div>
    <div class="flex flex-col min-w-0 gap-0.5">
      {#if musicSelected}
        <span class="text-sm font-medium truncate" style="color: var(--text-primary);">
          {musicSelected.name}
        </span>
        <span class="text-xs truncate" style="color: var(--text-secondary);">
          {musicSelected.author}
        </span>
      {:else}
        <span class="text-sm font-medium truncate" style="color: var(--text-muted);">
          Sin canción
        </span>
        <span class="text-xs truncate" style="color: var(--text-muted);">
          --
        </span>
      {/if}
    </div>
  </div>

  <!-- Desktop: Controls + Progress -->
  <div class="hidden sm:flex flex-col flex-1 items-center gap-2">
    <div class="flex items-center gap-2">
      <button
        class="p-2 rounded-full transition-all duration-200 hover:scale-110 active:scale-95"
        style="color: var(--text-secondary);"
        onclick={playPreviusMusic}
      >
        <Icon icon="lucide:skip-back" class="w-5 h-5" />
      </button>

      <button
        class="p-3 rounded-full transition-all duration-200 hover:scale-105 active:scale-95"
        style="background-color: var(--accent); color: white;"
        onclick={playing ? pause : play}
      >
        {#if playing}
          <Icon icon="lucide:pause" class="w-5 h-5" />
        {:else}
          <Icon icon="lucide:play" class="w-5 h-5" />
        {/if}
      </button>

      <button
        class="p-2 rounded-full transition-all duration-200 hover:scale-110 active:scale-95"
        style="color: var(--text-secondary);"
        onclick={playNextMusic}
      >
        <Icon icon="lucide:skip-forward" class="w-5 h-5" />
      </button>
    </div>

    <div class="flex items-center gap-2 w-full max-w-md">
      <span class="text-xs w-10 text-right" style="color: var(--text-muted);">
        {playerCurrentTime.asString || '00:00'}
      </span>
      <input
        type="range"
        class="flex-1"
        max={playerTotalTime.asNumber}
        min={0}
        value={playerCurrentTime.asNumber}
        oninput={(e) => updatePlayerCurrentTime(e)}
      />
      <span class="text-xs w-10" style="color: var(--text-muted);">
        {playerTotalTime.asString || '00:00'}
      </span>
    </div>
  </div>

  <!-- Desktop: Volume + Random -->
  <div class="hidden sm:flex items-center gap-2 shrink-0">
    <button
      class="p-2 rounded-full transition-all duration-200 hover:scale-110 active:scale-95"
      style="color: {randomMode ? 'var(--accent)' : 'var(--text-secondary)'};"
      onclick={toggleRandomMode}
    >
      <Icon icon="lucide:shuffle" class="w-5 h-5" />
    </button>

    <div class="relative">
      <button
        class="p-2 rounded-full transition-all duration-200 hover:scale-110 active:scale-95"
        style="color: var(--text-secondary);"
        onclick={toggleVolume}
      >
        <Icon icon={getVolumeIcon()} class="w-5 h-5" />
      </button>

      {#if volumeIsVisible}
        <div
          transition:slide={{ axis: 'y' }}
          class="absolute bottom-full left-1/2 -translate-x-1/2 mb-2 p-3 rounded-xl"
          style="background-color: var(--bg-card); border: 1px solid var(--border); box-shadow: var(--shadow-lg);"
        >
          <div class="flex flex-col items-center gap-2">
            <span class="text-xs" style="color: var(--text-muted);">
              {Math.round(playerVolume * 100)}%
            </span>
            <input
              type="range"
              class="h-24 w-2"
              style="writing-mode: vertical-lr; direction: rtl;"
              max={1}
              min={0}
              step={0.01}
              value={playerVolume}
              oninput={(e) => updatePlayerVolume(e)}
            />
          </div>
        </div>
      {/if}
    </div>
  </div>
</footer>
