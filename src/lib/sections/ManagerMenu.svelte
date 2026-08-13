<script lang="ts">
  import { desyncPlaylist, getSyncMusics, syncPlaylist } from "$lib/core/db";
  import { downloadProgress, defaultDownloadProgress } from "$lib/stores/download";
  import type { Music } from "$lib/interfaces/music";
  import type { Playlist } from "$lib/interfaces/playlist.js";
  import Icon from "@iconify/svelte";
  import { scale } from "svelte/transition";

  interface Props {
    managerMenuIsVisible: boolean;
    WS?: WebSocket;
    sendMessage: (command: string, content: object | string) => void;
    toggleModalAddMusicIsVisible: (visible?: boolean) => void;
    toggleModalRemoveMusicIsVisible: (visible?: boolean) => void;
    playlistSelected: Playlist | undefined;
    musics: Music[];
  }

  let {
    managerMenuIsVisible,
    WS,
    sendMessage,
    toggleModalAddMusicIsVisible,
    playlistSelected,
    toggleModalRemoveMusicIsVisible,
    musics,
  }: Props = $props();

  let urlToDownload = $state("");
  let alertsInput = $state({ url: false });
  let plsIsSynchronized = $state(false);
  let loadingSync = $state(false);

  $effect(() => {
    if (urlToDownload) {
      alertsInput.url = false;
    }
  });

  function downloadNew() {
    if (urlToDownload) {
      sendMessage("download", urlToDownload);
      urlToDownload = "";
    } else {
      alertsInput.url = true;
      setTimeout(() => {
        alertsInput.url = false;
      }, 2000);
    }
  }

  async function syncPls() {
    if (!playlistSelected) return;
    if (loadingSync) return;
    const localMusics = await getSyncMusics({ playlistId: playlistSelected.id });
    const localIds = new Set((localMusics ?? []).map((music) => music.id));
    const missingCount = musics.filter((music) => !localIds.has(music.id)).length;
    console.log("Sincronizando...");
    if (missingCount > 0) {
      downloadProgress.set({
        isDownloading: true,
        playlistId: playlistSelected.id,
        playlistName: playlistSelected.name,
        total: missingCount,
        completed: 0,
        currentMusic: "",
        errors: 0,
      });
    }
    toggleLoadingSync();
    await syncPlaylist(playlistSelected, musics, (progress) => {
      downloadProgress.update((state) => ({
        ...state,
        completed: progress.completed,
        total: progress.total,
        currentMusic: progress.currentMusic,
        errors: state.errors + (progress.musicOk ? 0 : 1),
      }));
    });
    toggleLoadingSync();
    await checkPlsSynchronization();
    downloadProgress.set(defaultDownloadProgress);
  }

  async function desyncPls() {
    toggleLoadingSync();
    if (!playlistSelected) return;
    console.log("Desincronizando...");
    await desyncPlaylist(playlistSelected);
    toggleLoadingSync();
    await checkPlsSynchronization();
  }

  function toggleLoadingSync() {
    loadingSync = !loadingSync;
  }

  async function checkPlsSynchronization() {
    if (!playlistSelected) return;
    const localMusics = await getSyncMusics({ playlistId: playlistSelected.id });
    const localIds = new Set((localMusics ?? []).map((music) => music.id));
    const missingCount = musics.filter((music) => !localIds.has(music.id)).length;
    plsIsSynchronized = missingCount === 0;
  }

  $effect(() => {
    checkPlsSynchronization();
  });
</script>

{#if managerMenuIsVisible}
  <div
    class="flex flex-wrap items-center gap-2 px-4 py-2"
    style="background-color: var(--bg-tertiary); border-bottom: 1px solid var(--border);"
  >
    <!-- Download new -->
    <div class="flex items-center gap-2">
      <button
        class="flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-sm font-medium transition-all duration-200 hover:opacity-80"
        style="background-color: var(--accent); color: white;"
        onclick={downloadNew}
      >
        <Icon icon="lucide:download" class="w-4 h-4" />
        Descargar
      </button>
      <input
        bind:value={urlToDownload}
        class="w-32 h-8 px-2 rounded-lg text-sm outline-none transition-colors duration-200"
        style="
          background-color: var(--bg-primary);
          border: 1px solid {alertsInput.url ? 'var(--error)' : 'var(--border)'};
          color: var(--text-primary);
        "
        placeholder="URL..."
        type="text"
      />
    </div>

    <!-- Playlist actions -->
    {#if playlistSelected?.id !== 0}
      <div class="flex items-center gap-2 ml-auto">
        <button
          class="flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-sm font-medium transition-all duration-200 hover:opacity-80"
          style="background-color: var(--accent); color: white;"
          onclick={() => toggleModalAddMusicIsVisible()}
        >
          <Icon icon="lucide:plus" class="w-4 h-4" />
          Agregar
        </button>
        {#if musics.length}
          <button
            class="flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-sm font-medium transition-all duration-200 hover:opacity-80"
            style="background-color: var(--error); color: white;"
            onclick={() => toggleModalRemoveMusicIsVisible()}
          >
            <Icon icon="lucide:minus" class="w-4 h-4" />
            Remover
          </button>
        {/if}
      </div>
    {:else if playlistSelected?.id === 0 && musics.length}
      <div class="flex items-center gap-2 ml-auto">
        <button
          class="flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-sm font-medium transition-all duration-200 hover:opacity-80"
          style="background-color: var(--error); color: white;"
          onclick={() => toggleModalRemoveMusicIsVisible()}
        >
          <Icon icon="lucide:trash-2" class="w-4 h-4" />
          Eliminar
        </button>
      </div>
    {/if}

    <!-- Sync button -->
    {#if playlistSelected && playlistSelected.id}
      <div class="relative flex items-center gap-2">
        {#if loadingSync}
          <div class="absolute inset-0 flex items-center justify-center">
            <div
              class="w-8 h-8 rounded-full border-2 animate-spin"
              style="border-color: var(--accent); border-top-color: transparent;"
            ></div>
          </div>
        {/if}
        <button
          class="p-2 rounded-lg transition-all duration-200 hover:opacity-80"
          style="
            background-color: {plsIsSynchronized ? 'var(--bg-primary)' : 'var(--accent)'};
            color: {plsIsSynchronized ? 'var(--accent)' : 'white'};
            border: 1px solid {plsIsSynchronized ? 'var(--accent)' : 'transparent'};
          "
          onclick={plsIsSynchronized ? desyncPls : syncPls}
          disabled={loadingSync}
        >
          {#if plsIsSynchronized}
            <Icon icon="lucide:check" class="w-4 h-4" />
          {:else}
            <Icon icon="lucide:download" class="w-4 h-4" />
          {/if}
        </button>
      </div>
    {/if}
  </div>
{/if}
