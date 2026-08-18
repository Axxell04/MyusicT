<script lang="ts">
  import type { Playlist } from "$lib/interfaces/playlist.js";
  import Icon from "@iconify/svelte";
  import { scale } from "svelte/transition";

  interface Props {
    playlists: Playlist[];
    isVisible: boolean;
    onClose: () => void;
    onReorder: (playlists: Playlist[]) => void;
    onDelete: (playlist: Playlist) => void;
    onSelect: (playlist: Playlist) => void;
    toggleModalNewPlsIsVisible: () => void;
  }

  let {
    playlists,
    isVisible,
    onClose,
    onReorder,
    onDelete,
    onSelect,
    toggleModalNewPlsIsVisible,
  }: Props = $props();

  let draggedIndex = $state<number | null>(null);
  let dragOverIndex = $state<number | null>(null);
  let dragging = $state(false);
  let suppressClick = $state(false);
  let scrollContainer: HTMLElement | undefined = $state();

  const EDGE_ZONE = 80;
  let autoScrollTimer: ReturnType<typeof setInterval> | null = null;
  let autoScrollDirection = 0;

  function handlePointerDown(e: PointerEvent, index: number) {
    if (e.button !== 0) return;
    draggedIndex = index;
    dragOverIndex = index;
    dragging = false;
    suppressClick = false;
  }

  function handlePointerMove(e: PointerEvent) {
    if (draggedIndex === null) return;
    if (!dragging) {
      if (e.buttons === 0) return;
      dragging = true;
    }
    // Auto-scroll cuando el puntero se acerca a los bordes superior/inferior
    const rect = scrollContainer?.getBoundingClientRect();
    if (!rect) return;
    if (e.clientY < rect.top + EDGE_ZONE) {
      startAutoScroll(-1);
    } else if (e.clientY > rect.bottom - EDGE_ZONE) {
      startAutoScroll(1);
    } else {
      stopAutoScroll();
    }
  }

  function handlePointerEnter(e: PointerEvent, index: number) {
    if (draggedIndex === null) return;
    if (e.buttons === 0) return;
    if (!dragging) {
      dragging = true;
    }
    if (draggedIndex === index) return;
    suppressClick = true;
    dragOverIndex = index;

    const reordered = [...playlists];
    const [moved] = reordered.splice(draggedIndex, 1);
    reordered.splice(index, 0, moved);
    onReorder(reordered);
    draggedIndex = index;
  }

  function handlePointerUp() {
    stopAutoScroll();
    if (!dragging && draggedIndex !== null) {
      // No hubo arrastre real; tratarlo como click.
      draggedIndex = null;
      dragOverIndex = null;
      return;
    }
    draggedIndex = null;
    dragOverIndex = null;
    dragging = false;
    setTimeout(() => { suppressClick = false; }, 0);
  }

  function startAutoScroll(direction: number) {
    if (autoScrollTimer !== null && autoScrollDirection === direction) return;
    stopAutoScroll();
    autoScrollDirection = direction;
    autoScrollTimer = setInterval(() => {
      if (!scrollContainer || draggedIndex === null) {
        stopAutoScroll();
        return;
      }
      const maxScroll = scrollContainer.scrollHeight - scrollContainer.clientHeight;
      if (
        (direction > 0 && scrollContainer.scrollTop >= maxScroll) ||
        (direction < 0 && scrollContainer.scrollTop <= 0)
      ) {
        stopAutoScroll();
        return;
      }
      scrollContainer.scrollTop += direction * 10;
    }, 20);
  }

  function stopAutoScroll() {
    if (autoScrollTimer !== null) {
      clearInterval(autoScrollTimer);
      autoScrollTimer = null;
    }
    autoScrollDirection = 0;
  }

  function handleClick(e: MouseEvent, playlist: Playlist) {
    if (suppressClick) {
      suppressClick = false;
      return;
    }
    onSelect(playlist);
  }
</script>

{#if isVisible}
  <!-- svelte-ignore a11y_no_static_element_interactions -->
  <div
    transition:scale|global
    class="fixed inset-0 z-50 flex items-center justify-center p-4"
    style="background-color: rgba(0, 0, 0, 0.5); backdrop-filter: blur(8px);"
    onclick={(e) => { if (e.target === e.currentTarget) onClose(); }}
    onkeydown={(e) => { if (e.key === 'Escape') onClose(); }}
    role="dialog"
    aria-modal="true"
    aria-labelledby="manager-title"
    tabindex="-1"
  >
    <!-- svelte-ignore a11y_no_noninteractive_element_interactions -->
    <div
      class="flex flex-col w-full max-w-3xl max-h-[85vh] rounded-2xl overflow-hidden"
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
          <Icon icon="lucide:layout-grid" class="w-5 h-5" style="color: var(--accent);" />
          <h3 id="manager-title" class="text-lg font-semibold" style="color: var(--text-primary);">
            Gestionar Playlists
          </h3>
        </div>
        <div class="flex items-center gap-2">
          <button
            class="flex items-center gap-1.5 px-3 py-2 rounded-lg text-sm font-medium transition-all duration-200 hover:opacity-80"
            style="background-color: var(--accent); color: white;"
            onclick={toggleModalNewPlsIsVisible}
          >
            <Icon icon="lucide:plus" class="w-4 h-4" />
            <span class="hidden sm:inline">Nueva</span>
          </button>
          <button
            class="p-2 rounded-lg transition-all duration-200 hover:opacity-80"
            style="color: var(--text-secondary);"
            onclick={onClose}
          >
            <Icon icon="lucide:x" class="w-5 h-5" />
          </button>
        </div>
      </div>

      <!-- Instructions -->
      <div
        class="flex items-center gap-2 px-6 py-2.5 shrink-0 text-xs"
        style="background-color: var(--bg-tertiary); color: var(--text-muted); border-bottom: 1px solid var(--border);"
      >
        <Icon icon="lucide:move" class="w-3.5 h-3.5" />
        Arrastra las playlists para reordenarlas
      </div>

      <!-- List -->
      <div
        class="flex-1 overflow-y-auto scroll-app p-4"
        bind:this={scrollContainer}
        onpointerup={handlePointerUp}
        onpointermove={handlePointerMove}
      >
        {#if playlists.length === 0}
          <div class="flex flex-col items-center justify-center py-12" style="color: var(--text-muted);">
            <Icon icon="lucide:list-music" class="w-12 h-12 mb-3 opacity-50" />
            <p class="text-sm">No hay playlists</p>
          </div>
        {:else}
          <div class="flex flex-col gap-2">
            {#each playlists as playlist, index}
              <div
                class="flex items-center gap-3 p-3 rounded-xl transition-all duration-200 select-none"
                style="
                  background-color: var(--bg-primary);
                  border: 2px solid {dragOverIndex === index && draggedIndex !== null && draggedIndex !== index ? 'var(--accent)' : 'var(--border)'};
                  opacity: {draggedIndex === index ? '0.5' : '1'};
                  box-shadow: {dragOverIndex === index && draggedIndex !== null && draggedIndex !== index ? 'var(--shadow-md)' : 'var(--shadow-sm)'};
                  cursor: {draggedIndex === null ? 'grab' : 'grabbing'};
                  touch-action: none;
                "
                onpointerdown={(e) => handlePointerDown(e, index)}
                onpointerenter={(e) => handlePointerEnter(e, index)}
                onclick={(e) => handleClick(e, playlist)}
                onkeydown={(e) => { if (e.key === 'Enter' || e.key === ' ') onSelect(playlist); }}
                role="button"
                tabindex="0"
              >
                <!-- Thumbnail -->
                <div class="relative shrink-0">
                  <div
                    class="flex items-center justify-center w-14 h-14 rounded-lg transition-transform duration-200"
                    style="background: var(--accent-gradient);"
                  >
                    <Icon icon="lucide:list-music" class="w-6 h-6 text-white/90" />
                  </div>

                  <!-- Drag handle -->
                  <div
                    class="absolute -top-1.5 -left-1.5 p-1 rounded-lg"
                    style="background-color: rgba(0,0,0,0.35); color: white;"
                  >
                    <Icon icon="lucide:grip-vertical" class="w-3 h-3" />
                  </div>
                </div>

                <!-- Info -->
                <div class="flex flex-col flex-1 min-w-0 gap-0.5">
                  <span class="text-sm font-medium truncate" style="color: var(--text-primary);">
                    {playlist.name}
                  </span>
                  <span class="text-xs" style="color: var(--text-muted);">
                    {playlist.musicCount ?? 0} {playlist.musicCount === 1 ? 'canción' : 'canciones'}
                  </span>
                </div>

                <!-- Delete button (end of row) -->
                <div
                  class="p-2 rounded-lg transition-all duration-200 hover:scale-110 hover:opacity-80 shrink-0 cursor-pointer"
                  style="color: var(--text-muted);"
                  onclick={(e) => { e.stopPropagation(); onDelete(playlist); }}
                  onkeydown={(e) => { if (e.key === 'Enter' || e.key === ' ') { e.stopPropagation(); onDelete(playlist); } }}
                  role="button"
                  tabindex="0"
                  title="Eliminar playlist"
                >
                  <Icon icon="lucide:trash-2" class="w-4 h-4" />
                </div>
              </div>
            {/each}
          </div>
        {/if}
      </div>

      <!-- Footer -->
      <div
        class="flex justify-end gap-2 px-6 py-4 shrink-0"
        style="border-top: 1px solid var(--border);"
      >
        <span class="text-xs self-center mr-auto" style="color: var(--text-muted);">
          {playlists.length} {playlists.length === 1 ? 'playlist' : 'playlists'}
        </span>
        <button
          class="px-4 py-2 rounded-lg text-sm font-medium transition-all duration-200 hover:opacity-80"
          style="background-color: var(--accent); color: white;"
          onclick={onClose}
        >
          Listo
        </button>
      </div>
    </div>
  </div>
{/if}