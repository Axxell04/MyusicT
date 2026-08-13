<script lang="ts">
  import Icon from "@iconify/svelte";
  import { slide } from "svelte/transition";
  import { appLogs } from "$lib/stores/logs";

  interface Props {
    activeTab: string;
    onTabChange: (tab: string) => void;
    sendMessage: (command: string, content: object | string) => void;
    toggleModalSettingsIsVisible: (visible?: boolean) => void;
  }

  let { activeTab, onTabChange, sendMessage, toggleModalSettingsIsVisible }: Props = $props();

  let moreMenuOpen = $state(false);
  let downloadSectionVisible = $state(false);
  let urlToDownload = $state("");
  let urlError = $state(false);
  let sending = $state(false);

  const tabs = [
    { id: 'all', label: 'Todas', icon: 'lucide:music' },
    { id: 'playlists', label: 'Playlists', icon: 'lucide:list-music' },
  ];

  function toggleDownloadSection() {
    downloadSectionVisible = !downloadSectionVisible;
    moreMenuOpen = false;
  }

  function openLogs() {
    onTabChange('logs');
    moreMenuOpen = false;
  }

  function openSettings() {
    toggleModalSettingsIsVisible(true);
    moreMenuOpen = false;
  }

  async function downloadNew() {
    if (!urlToDownload.trim()) {
      urlError = true;
      setTimeout(() => { urlError = false; }, 2000);
      return;
    }
    sending = true;
    appLogs.info('Descarga', `Solicitando descarga: ${urlToDownload.trim()}`);
    sendMessage("download", urlToDownload.trim());
    urlToDownload = "";
    setTimeout(() => {
      sending = false;
      downloadSectionVisible = false;
    }, 500);
  }

  function handleKeydown(e: KeyboardEvent) {
    if (e.key === 'Enter') {
      downloadNew();
    }
  }
</script>

<div class="shrink-0" style="background-color: var(--bg-secondary); border-bottom: 1px solid var(--border);">
  <nav class="flex items-center gap-1 px-4 py-2">
    <!-- Tabs -->
    <div class="flex gap-1 flex-1">
      {#each tabs as tab}
        <button
          class="flex items-center gap-2 px-4 py-2 rounded-lg text-sm font-medium transition-all duration-200"
          style="
            background-color: {activeTab === tab.id ? 'var(--accent-light)' : 'transparent'};
            color: {activeTab === tab.id ? 'var(--accent)' : 'var(--text-secondary)'};
          "
          onclick={() => onTabChange(tab.id)}
        >
          <Icon icon={tab.icon} class="w-4 h-4" />
          <span>{tab.label}</span>
        </button>
      {/each}
    </div>

    <!-- More functions button -->
    <div class="relative shrink-0">
      <button
        class="flex items-center gap-1.5 px-3 py-2 rounded-lg text-sm font-medium transition-all duration-200 hover:opacity-80"
        style="
          background-color: {moreMenuOpen ? 'var(--accent)' : 'transparent'};
          color: {moreMenuOpen ? 'white' : 'var(--text-secondary)'};
        "
        onclick={() => moreMenuOpen = !moreMenuOpen}
      >
        <Icon icon="lucide:ellipsis" class="w-4 h-4" />
        <span class="hidden sm:inline">Más</span>
      </button>

      {#if moreMenuOpen}
        <!-- svelte-ignore a11y_no_static_element_interactions -->
        <div
          class="fixed inset-0 z-40"
          onclick={() => moreMenuOpen = false}
          onkeydown={(e) => { if (e.key === 'Escape') moreMenuOpen = false; }}
        ></div>
        <div
          transition:slide={{ duration: 150 }}
          class="absolute top-full right-0 mt-2 rounded-xl overflow-hidden z-50 w-48"
          style="background-color: var(--bg-card); border: 1px solid var(--border); box-shadow: var(--shadow-lg);"
        >
          <button
            class="flex items-center gap-2.5 w-full px-3 py-2.5 text-sm transition-colors duration-150 hover:opacity-80"
            style="color: var(--text-primary);"
            onclick={toggleDownloadSection}
          >
            <Icon icon="lucide:download" class="w-4 h-4" style="color: var(--accent);" />
            <span>Descargar</span>
          </button>
          <button
            class="flex items-center gap-2.5 w-full px-3 py-2.5 text-sm transition-colors duration-150 hover:opacity-80"
            style="color: {activeTab === 'logs' ? 'var(--accent)' : 'var(--text-primary)'};"
            onclick={openLogs}
          >
            <Icon icon="lucide:scroll" class="w-4 h-4" style="color: {activeTab === 'logs' ? 'var(--accent)' : 'var(--text-muted)'};" />
            <span>Registro</span>
          </button>
          <div class="mx-2 my-1 border-t" style="border-color: var(--border);"></div>
          <button
            class="flex items-center gap-2.5 w-full px-3 py-2.5 text-sm transition-colors duration-150 hover:opacity-80"
            style="color: var(--text-primary);"
            onclick={openSettings}
          >
            <Icon icon="lucide:settings" class="w-4 h-4" style="color: var(--text-muted);" />
            <span>Ajustes</span>
          </button>
        </div>
      {/if}
    </div>
  </nav>

  <!-- Download section -->
  {#if downloadSectionVisible}
    <div
      transition:slide={{ duration: 200 }}
      class="flex items-center gap-3 px-4 py-3 border-t"
      style="background-color: var(--bg-tertiary); border-color: var(--border);"
    >
      <Icon icon="lucide:link" class="w-4 h-4 shrink-0" style="color: var(--text-muted);" />
      <input
        bind:value={urlToDownload}
        type="text"
        class="flex-1 h-9 px-3 rounded-lg text-sm outline-none transition-colors duration-200"
        style="
          background-color: var(--bg-primary);
          border: 1px solid {urlError ? 'var(--error)' : 'var(--border)'};
          color: var(--text-primary);
        "
        placeholder="Pega el link de YouTube aquí..."
        onkeydown={handleKeydown}
      />
      <button
        class="flex items-center gap-1.5 px-4 py-2 rounded-lg text-sm font-medium transition-all duration-200 hover:opacity-80 disabled:opacity-50"
        style="background-color: var(--accent); color: white;"
        onclick={downloadNew}
        disabled={sending}
      >
        {#if sending}
          <div
            class="w-4 h-4 rounded-full border-2 animate-spin"
            style="border-color: white; border-top-color: transparent;"
          ></div>
        {:else}
          <Icon icon="lucide:download" class="w-4 h-4" />
        {/if}
        <span class="hidden sm:inline">Descargar</span>
      </button>
    </div>
  {/if}
</div>
