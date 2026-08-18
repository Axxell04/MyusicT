<script lang="ts">
  import type { Music } from "$lib/interfaces/music.js";
  import type { Playlist } from "$lib/interfaces/playlist.js";
  import { desyncPlaylist, getSyncMusics, syncPlaylist } from "$lib/core/db";
  import { downloadProgress, defaultDownloadProgress } from "$lib/stores/download";
  import { scale } from "svelte/transition";
  import Icon from "@iconify/svelte";

  interface Props {
    modalSyncIsVisible: boolean;
    toggleModalSyncIsVisible: () => void;
    playlistSelected: Playlist | undefined;
    musics: Music[];
    onSyncComplete: () => void;
  }

  let {
    modalSyncIsVisible,
    toggleModalSyncIsVisible,
    playlistSelected,
    musics,
    onSyncComplete,
  }: Props = $props();

  let syncedCount = $state(0);
  let pendingCount = $state(0);
  let loadingSync = $state(false);
  let isSyncing = $state(false);
  let abortController: AbortController | null = null;

  async function updateSyncStatus() {
    if (!playlistSelected || playlistSelected.id === 0 || !musics || musics.length === 0) {
      syncedCount = 0;
      pendingCount = 0;
      return;
    }
    try {
      const localMusics = await getSyncMusics({ playlistId: playlistSelected.id });
      const localIds = new Set((localMusics ?? []).map((m) => m.id));
      syncedCount = musics.filter((m) => localIds.has(m.id)).length;
      pendingCount = musics.length - syncedCount;
    } catch (e) {
      console.log("Error al verificar sincronización:", e);
      syncedCount = 0;
      pendingCount = 0;
    }
  }

  async function handleSync() {
    if (!playlistSelected || playlistSelected.id === 0 || !musics || musics.length === 0) return;
    if (loadingSync) return;

    try {
      isSyncing = true;
      loadingSync = true;
      abortController = new AbortController();

      downloadProgress.set({
        isDownloading: true,
        playlistId: playlistSelected.id,
        playlistName: playlistSelected.name,
        total: pendingCount,
        completed: 0,
        currentMusic: "",
        errors: 0,
      });

      await syncPlaylist(playlistSelected, musics, (progress) => {
        downloadProgress.update((state) => ({
          ...state,
          completed: progress.completed,
          total: progress.total,
          currentMusic: progress.currentMusic,
          errors: state.errors + (progress.musicOk ? 0 : 1),
        }));
      }, abortController.signal);

      await updateSyncStatus();
    } catch (e) {
      console.log("Error al sincronizar playlist:", e);
    } finally {
      loadingSync = false;
      isSyncing = false;
      abortController = null;
      downloadProgress.set(defaultDownloadProgress);
    }
  }

  async function handleDesync() {
    if (!playlistSelected || playlistSelected.id === 0) return;
    if (loadingSync) return;

    try {
      loadingSync = true;
      await desyncPlaylist(playlistSelected);
      await updateSyncStatus();
      onSyncComplete();
    } catch (e) {
      console.log("Error al desincronizar playlist:", e);
    } finally {
      loadingSync = false;
    }
  }

  function handleStop() {
    if (abortController) {
      abortController.abort();
      abortController = null;
    }
    downloadProgress.set(defaultDownloadProgress);
    isSyncing = false;
    loadingSync = false;
  }

  function closeModal(e: Event) {
    toggleModalSyncIsVisible();
    e.stopImmediatePropagation();
  }

  $effect(() => {
    if (modalSyncIsVisible && playlistSelected) {
      updateSyncStatus();
    }
  });

  $effect(() => {
    if (!$downloadProgress.isDownloading && isSyncing) {
      isSyncing = false;
      loadingSync = false;
      updateSyncStatus();
    }
  });
</script>

{#if modalSyncIsVisible}
  <!-- svelte-ignore a11y_no_static_element_interactions -->
  <div
    transition:scale|global
    class="fixed inset-0 z-50 flex items-center justify-center p-4"
    style="background-color: rgba(0, 0, 0, 0.5); backdrop-filter: blur(8px);"
    onclick={(e) => closeModal(e)}
    onkeydown={(e) => { if (e.key === 'Escape') closeModal(e); }}
    role="dialog"
    aria-modal="true"
    aria-labelledby="sync-title"
    tabindex="-1"
  >
    <!-- svelte-ignore a11y_no_noninteractive_element_interactions -->
    <div
      class="flex flex-col w-full max-w-sm rounded-2xl overflow-hidden"
      style="background-color: var(--bg-card); border: 1px solid var(--border); box-shadow: var(--shadow-lg);"
      onclick={(e) => e.stopPropagation()}
      onkeydown={(e) => e.stopPropagation()}
    >
      <!-- Header -->
      <div
        class="flex items-center justify-between px-6 py-4"
        style="border-bottom: 1px solid var(--border);"
      >
        <div class="flex items-center gap-3">
          <Icon icon="lucide:refresh-cw" class="w-5 h-5" style="color: var(--accent);" />
          <h3 id="sync-title" class="text-lg font-semibold" style="color: var(--text-primary);">
            Sincronización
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
      <div class="flex flex-col gap-4 p-6">
        <!-- Playlist name -->
        <div class="text-center">
          <span class="text-sm" style="color: var(--text-secondary);">{playlistSelected?.name || ''}</span>
        </div>

        <!-- Stats -->
        <div class="flex items-center justify-center gap-6">
          <div class="flex flex-col items-center">
            <span class="text-2xl font-bold" style="color: var(--accent);">{syncedCount}</span>
            <span class="text-xs" style="color: var(--text-muted);">Sincronizadas</span>
          </div>
          <div class="w-px h-8" style="background-color: var(--border);"></div>
          <div class="flex flex-col items-center">
            <span class="text-2xl font-bold" style="color: {pendingCount > 0 ? 'var(--warning)' : 'var(--text-muted)'};">{pendingCount}</span>
            <span class="text-xs" style="color: var(--text-muted);">Pendientes</span>
          </div>
          <div class="w-px h-8" style="background-color: var(--border);"></div>
          <div class="flex flex-col items-center">
            <span class="text-2xl font-bold" style="color: var(--text-secondary);">{musics.length}</span>
            <span class="text-xs" style="color: var(--text-muted);">Total</span>
          </div>
        </div>

        <!-- Progress bar when syncing -->
        {#if isSyncing && $downloadProgress.isDownloading}
          <div class="flex flex-col gap-2">
            <div class="w-full h-2 rounded-full overflow-hidden" style="background-color: var(--bg-tertiary);">
              <div
                class="h-full rounded-full transition-all duration-300"
                style="width: {$downloadProgress.total > 0 ? ($downloadProgress.completed / $downloadProgress.total) * 100 : 0}%; background-color: var(--accent);"
              ></div>
            </div>
            <div class="flex items-center justify-between">
              <span class="text-xs truncate" style="color: var(--text-muted);">{$downloadProgress.currentMusic}</span>
              <span class="text-xs shrink-0" style="color: var(--text-muted);">{$downloadProgress.completed}/{$downloadProgress.total}</span>
            </div>
            {#if $downloadProgress.errors > 0}
              <span class="text-xs" style="color: var(--error);">{$downloadProgress.errors} errores</span>
            {/if}
          </div>
        {/if}

        <!-- Actions -->
        <div class="flex flex-col gap-2">
          {#if pendingCount > 0 && !isSyncing}
            <!-- First sync / Sync pending -->
            <button
              class="flex items-center justify-center gap-2 px-4 py-3 rounded-xl text-sm font-medium transition-all duration-200 hover:opacity-80"
              style="background-color: var(--accent); color: white;"
              onclick={handleSync}
              disabled={loadingSync}
            >
              {#if loadingSync}
                <div class="w-4 h-4 rounded-full border-2 animate-spin" style="border-color: white; border-top-color: transparent;"></div>
              {:else}
                <Icon icon="lucide:download" class="w-4 h-4" />
              {/if}
              {syncedCount === 0 ? 'Sincronizar por primera vez' : 'Completar sincronización'}
            </button>
          {/if}

          {#if isSyncing}
            <!-- Stop sync -->
            <button
              class="flex items-center justify-center gap-2 px-4 py-3 rounded-xl text-sm font-medium transition-all duration-200 hover:opacity-80"
              style="background-color: var(--warning); color: white;"
              onclick={handleStop}
            >
              <Icon icon="lucide:pause" class="w-4 h-4" />
              Detener sincronización
            </button>
          {/if}

          {#if syncedCount > 0 && !isSyncing}
            <!-- Desync -->
            <button
              class="flex items-center justify-center gap-2 px-4 py-3 rounded-xl text-sm font-medium transition-all duration-200 hover:opacity-80"
              style="background-color: var(--error); color: white;"
              onclick={handleDesync}
              disabled={loadingSync}
            >
              {#if loadingSync}
                <div class="w-4 h-4 rounded-full border-2 animate-spin" style="border-color: white; border-top-color: transparent;"></div>
              {:else}
                <Icon icon="lucide:trash-2" class="w-4 h-4" />
              {/if}
              Desincronizar
            </button>
          {/if}
        </div>
      </div>

      <!-- Footer -->
      <div
        class="flex justify-end px-6 py-4"
        style="border-top: 1px solid var(--border);"
      >
        <button
          class="px-4 py-2 rounded-lg text-sm font-medium transition-all duration-200 hover:opacity-80"
          style="background-color: var(--bg-tertiary); color: var(--text-secondary);"
          onclick={(e) => closeModal(e)}
        >
          Cerrar
        </button>
      </div>
    </div>
  </div>
{/if}