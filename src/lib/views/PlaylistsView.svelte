<script lang="ts">
  import type { Music } from "$lib/interfaces/music.js";
  import type { Playlist } from "$lib/interfaces/playlist.js";
  import { desyncPlaylist, getSyncMusics, syncPlaylist } from "$lib/core/db";
  import { downloadProgress, defaultDownloadProgress } from "$lib/stores/download";
  import PlaylistCard from "$lib/components/PlaylistCard.svelte";
  import MusicItem from "$lib/components/MusicItem.svelte";
  import PlaylistManagerView from "$lib/views/PlaylistManagerView.svelte";
  import Icon from "@iconify/svelte";
  import { slide } from "svelte/transition";
  import ModalSync from "$lib/sections/Modals/ModalSync.svelte";

  interface Props {
    playlists: Playlist[];
    playlistSelected: Playlist | undefined;
    musics: Music[];
    musicSelected: Music | undefined;
    isPlaying: boolean;
    getMusics: (valueToSearch?: string, playlist?: Playlist) => void;
    selectMusic: (music: Music) => void;
    toggleModalNewPlsIsVisible: () => void;
    toggleModalDeletePlsIsVisible: (playlist?: Playlist) => void;
    toggleModalAddMusicIsVisible: () => void;
    toggleModalRemoveMusicIsVisible: () => void;
    onReorderPlaylists: (playlists: Playlist[]) => void;
  }

  let {
    playlists,
    playlistSelected,
    musics,
    musicSelected,
    isPlaying,
    getMusics,
    selectMusic,
    toggleModalNewPlsIsVisible,
    toggleModalDeletePlsIsVisible,
    toggleModalAddMusicIsVisible,
    toggleModalRemoveMusicIsVisible,
    onReorderPlaylists,
  }: Props = $props();

  let playlistsExpanded = $state(true);
  let plsIsSynchronized = $state(false);
  let loadingSync = $state(false);
  let modalSyncIsVisible = $state(false);
  let managerIsVisible = $state(false);

  function selectPlaylist(playlist: Playlist) {
    getMusics('', playlist);
  }

  function togglePlaylists() {
    playlistsExpanded = !playlistsExpanded;
  }

  function handleDeletePlaylist(playlist: Playlist) {
    toggleModalDeletePlsIsVisible(playlist);
  }

  function toggleModalSyncIsVisible() {
    modalSyncIsVisible = !modalSyncIsVisible;
  }

  function toggleManagerIsVisible() {
    managerIsVisible = !managerIsVisible;
  }

  async function checkPlsSynchronization() {
    try {
      if (!playlistSelected || playlistSelected.id === 0 || !musics || musics.length === 0) {
        plsIsSynchronized = false;
        return;
      }
      const localMusics = await getSyncMusics({ playlistId: playlistSelected.id });
      const localIds = new Set((localMusics ?? []).map((music) => music.id));
      const missingCount = musics.filter((music) => !localIds.has(music.id)).length;
      plsIsSynchronized = missingCount === 0 && musics.length > 0;
    } catch (e) {
      console.log("Error al verificar sincronización:", e);
      plsIsSynchronized = false;
    }
  }

  async function syncPls() {
    if (!playlistSelected || playlistSelected.id === 0) return;
    if (loadingSync) return;
    if (!musics || musics.length === 0) return;

    try {
      const localMusics = await getSyncMusics({ playlistId: playlistSelected.id });
      const localIds = new Set((localMusics ?? []).map((music) => music.id));
      const missingCount = musics.filter((music) => !localIds.has(music.id)).length;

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

      loadingSync = true;
      await syncPlaylist(playlistSelected, musics, (progress) => {
        downloadProgress.update((state) => ({
          ...state,
          completed: progress.completed,
          total: progress.total,
          currentMusic: progress.currentMusic,
          errors: state.errors + (progress.musicOk ? 0 : 1),
        }));
      });
      loadingSync = false;
      await checkPlsSynchronization();
    } catch (e) {
      console.log("Error al sincronizar playlist:", e);
      loadingSync = false;
    } finally {
      downloadProgress.set(defaultDownloadProgress);
    }
  }

  async function desyncPls() {
    if (!playlistSelected || playlistSelected.id === 0) return;
    try {
      loadingSync = true;
      await desyncPlaylist(playlistSelected);
      loadingSync = false;
      await checkPlsSynchronization();
    } catch (e) {
      console.log("Error al desincronizar playlist:", e);
      loadingSync = false;
    }
  }

  $effect(() => {
    const _musics = musics;
    const _playlistSelected = playlistSelected;
    checkPlsSynchronization();
  });
</script>

<div class="flex flex-col h-full">
  <!-- Playlists Section (collapsible) -->
  <div class="shrink-0">
    <!-- Toggle button -->
    <div class="flex items-center" style="background-color: var(--bg-tertiary);">
      <button
        class="flex items-center flex-1 gap-2 px-4 py-2 transition-colors duration-200 hover:opacity-80"
        onclick={togglePlaylists}
      >
        <Icon icon="lucide:list-music" class="w-4 h-4" style="color: var(--accent);" />
        <span class="text-sm font-medium" style="color: var(--text-primary);">
          Mis Playlists
        </span>
        {#if playlistSelected && playlistSelected.id !== 0}
          <span
            class="text-xs px-2 py-0.5 rounded-full"
            style="background-color: var(--accent-light); color: var(--accent);"
          >
            {playlistSelected.name}
          </span>
        {/if}
      </button>
      <div class="flex items-center gap-1 pr-2 shrink-0">
        <!-- Manage button -->
        <button
          class="flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-sm font-medium transition-all duration-200 hover:opacity-80"
          style="background-color: var(--bg-card); color: var(--text-secondary); border: 1px solid var(--border);"
          onclick={toggleManagerIsVisible}
          title="Gestionar playlists"
        >
          <Icon icon="lucide:layout-grid" class="w-4 h-4" />
          <span class="hidden sm:inline">Gestionar</span>
        </button>
        <button
          class="p-1.5 rounded-lg transition-all duration-200 hover:opacity-80"
          onclick={togglePlaylists}
        >
          <Icon
            icon="lucide:chevron-down"
            class="w-4 h-4 transition-transform duration-200"
            style="color: var(--text-secondary); transform: {playlistsExpanded ? 'rotate(0deg)' : 'rotate(-90deg)'};"
          />
        </button>
      </div>
    </div>

    <!-- Collapsible content -->
    {#if playlistsExpanded}
      <section
        transition:slide={{ duration: 200 }}
        class="overflow-x-auto overflow-y-hidden py-4 scroll-app"
        style="background-color: var(--bg-primary);"
      >
        <div class="flex items-start gap-4 px-4">
          <!-- Add new playlist button -->
          <button
            class="flex flex-col items-center justify-center p-2 rounded-xl transition-all duration-200 cursor-pointer w-24 shrink-0 hover:opacity-80"
            style="
              background-color: var(--bg-tertiary);
              border: 2px dashed var(--border);
            "
            onclick={toggleModalNewPlsIsVisible}
          >
            <div
              class="flex items-center justify-center w-full aspect-square rounded-lg mb-1"
              style="background-color: var(--accent-light);"
            >
              <Icon icon="lucide:plus" class="w-10 h-10" style="color: var(--accent);" />
            </div>
            <span class="text-xs font-medium" style="color: var(--text-secondary);">
              Nueva Playlist
            </span>
          </button>

          <!-- Playlist cards -->
          {#each playlists.filter(p => p.id !== 0) as playlist}
            <PlaylistCard
              {playlist}
              musicCount={playlist.musicCount || 0}
              isSelected={playlistSelected?.id === playlist.id}
              onSelect={selectPlaylist}
              onDelete={handleDeletePlaylist}
            />
          {/each}
        </div>
      </section>
    {/if}
  </div>

  <!-- Divider (only when expanded) -->
  {#if playlistsExpanded}
    <div class="shrink-0 h-px mx-4" style="background-color: var(--border);"></div>
  {/if}

  <!-- Songs Section (flex-1, vertical scroll) -->
  {#if playlistSelected && playlistSelected.id !== 0}
    <section class="flex flex-col flex-1 min-h-0 overflow-hidden">
      <!-- Playlist actions header -->
      <div
        class="shrink-0 flex items-center justify-between gap-2 p-4"
        style="background-color: var(--bg-card);"
      >
        <div class="flex items-center gap-3 min-w-0">
          <div
            class="flex items-center justify-center w-8 h-8 rounded-lg shrink-0"
            style="background: var(--accent-gradient);"
          >
            <Icon icon="lucide:list-music" class="w-4 h-4 text-white" />
          </div>
          <h3 class="text-lg font-semibold truncate" style="color: var(--text-primary);">
            {playlistSelected.name}
          </h3>
        </div>

        <div class="flex items-center gap-2 shrink-0">
          <!-- Sync button -->
          <button
            class="flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-sm font-medium transition-all duration-200 hover:opacity-80"
            style="
              background-color: {plsIsSynchronized ? 'var(--bg-primary)' : 'var(--accent)'};
              color: {plsIsSynchronized ? 'var(--accent)' : 'white'};
              border: 1px solid {plsIsSynchronized ? 'var(--accent)' : 'transparent'};
            "
            onclick={toggleModalSyncIsVisible}
          >
            {#if plsIsSynchronized}
              <Icon icon="lucide:check" class="w-4 h-4" />
              <span class="hidden sm:inline">Sincronizado</span>
            {:else}
              <Icon icon="lucide:refresh-cw" class="w-4 h-4" />
              <span class="hidden sm:inline">Sincronizar</span>
            {/if}
          </button>

          <!-- Add button -->
          <button
            class="flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-sm font-medium transition-all duration-200 hover:opacity-80"
            style="background-color: var(--accent); color: white;"
            onclick={toggleModalAddMusicIsVisible}
          >
            <Icon icon="lucide:plus" class="w-4 h-4" />
            <span class="hidden sm:inline">Agregar</span>
          </button>

          <!-- Remove button -->
          <button
            class="flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-sm font-medium transition-all duration-200 hover:opacity-80"
            style="background-color: var(--error); color: white;"
            onclick={toggleModalRemoveMusicIsVisible}
          >
            <Icon icon="lucide:minus" class="w-4 h-4" />
            <span class="hidden sm:inline">Remover</span>
          </button>
        </div>
      </div>

      <!-- Songs list (scrollable) -->
      <div class="flex-1 overflow-y-auto scroll-app p-4 pt-6">
        <div class="flex flex-col gap-1">
          {#each musics as music}
            <MusicItem
              {music}
              {musicSelected}
              {isPlaying}
              {selectMusic}
            />
          {/each}

          {#if musics.length === 0}
            <div
              class="flex flex-col items-center justify-center py-12"
              style="color: var(--text-muted);"
            >
              <Icon icon="lucide:music" class="w-12 h-12 mb-3 opacity-50" />
              <p class="text-sm">No hay canciones en esta playlist</p>
            </div>
          {/if}
        </div>
      </div>
    </section>
  {:else}
    <!-- Empty state when no playlist selected -->
    <div
      class="flex-1 flex flex-col items-center justify-center"
      style="color: var(--text-muted);"
    >
      <Icon icon="lucide:list-music" class="w-16 h-16 mb-4 opacity-50" />
      <p class="text-lg font-medium">Selecciona una playlist</p>
      <p class="text-sm">Elige una playlist de arriba para ver sus canciones</p>
    </div>
  {/if}
</div>

<ModalSync
  {modalSyncIsVisible}
  {toggleModalSyncIsVisible}
  {playlistSelected}
  {musics}
  onSyncComplete={checkPlsSynchronization}
/>

<PlaylistManagerView
  playlists={playlists.filter(p => p.id !== 0)}
  isVisible={managerIsVisible}
  onClose={toggleManagerIsVisible}
  onReorder={onReorderPlaylists}
  onDelete={handleDeletePlaylist}
  onSelect={(playlist) => {
    selectPlaylist(playlist);
    managerIsVisible = false;
  }}
  {toggleModalNewPlsIsVisible}
/>
