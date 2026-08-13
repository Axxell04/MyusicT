<script lang="ts">
  import { downloadProgress } from "$lib/stores/download";
  import Icon from "@iconify/svelte";
</script>

{#if $downloadProgress.isDownloading}
  <div
    class="fixed bottom-24 right-4 z-50 w-72 rounded-xl overflow-hidden"
    style="background-color: var(--bg-card); border: 1px solid var(--border); box-shadow: var(--shadow-lg);"
  >
    <!-- Header -->
    <div
      class="flex items-center gap-3 px-4 py-3"
      style="background-color: var(--accent-light);"
    >
      <Icon icon="lucide:download" class="w-5 h-5 animate-bounce" style="color: var(--accent);" />
      <div class="flex flex-col min-w-0">
        <p class="text-sm font-semibold truncate" style="color: var(--text-primary);">
          Sincronizando
        </p>
        <p class="text-xs truncate" style="color: var(--accent);">
          {$downloadProgress.playlistName}
        </p>
      </div>
    </div>

    <!-- Content -->
    <div class="flex flex-col gap-3 p-4">
      <!-- Progress info -->
      <div class="flex justify-between text-xs" style="color: var(--text-secondary);">
        <span>
          {$downloadProgress.completed} / {$downloadProgress.total}
        </span>
        <span>
          {#if $downloadProgress.total > 0}
            {Math.round(($downloadProgress.completed / $downloadProgress.total) * 100)}%
          {:else}
            0%
          {/if}
        </span>
      </div>

      <!-- Progress bar -->
      <div class="h-2 w-full rounded-full overflow-hidden" style="background-color: var(--bg-tertiary);">
        <div
          class="h-full rounded-full transition-all duration-200"
          style="
            background: var(--accent-gradient);
            width: {$downloadProgress.total > 0 ? Math.round(($downloadProgress.completed / $downloadProgress.total) * 100) : 0}%;
          "
        ></div>
      </div>

      <!-- Current music -->
      <p class="text-xs truncate" style="color: var(--text-muted);">
        {#if $downloadProgress.currentMusic}
          {$downloadProgress.currentMusic}
        {:else}
          Preparando descarga...
        {/if}
      </p>

      <!-- Errors -->
      {#if $downloadProgress.errors > 0}
        <div class="flex items-center gap-1.5">
          <Icon icon="lucide:alert-circle" class="w-3.5 h-3.5" style="color: var(--error);" />
          <span class="text-xs" style="color: var(--error);">
            {$downloadProgress.errors} canción(es) con error
          </span>
        </div>
      {/if}
    </div>
  </div>
{/if}
