<script lang="ts">
  import { scale } from "svelte/transition";
  import Icon from "@iconify/svelte";

  interface Props {
    modalNewPlsIsVisible: boolean;
    toggleModalNewPlsIsVisible: (visible?: boolean) => void;
    sendMessage: (command: string, content: object | string) => void;
  }

  let { modalNewPlsIsVisible, toggleModalNewPlsIsVisible, sendMessage }: Props = $props();

  let nameNewPls = $state("");
  let alertsInput = $state({ name: false });

  function closeModal(e: Event) {
    toggleModalNewPlsIsVisible();
    e.stopImmediatePropagation();
  }

  function createNewPls() {
    if (nameNewPls) {
      sendMessage("create_playlist", { name: nameNewPls });
      nameNewPls = "";
    } else {
      alertsInput.name = true;
      setTimeout(() => {
        alertsInput.name = false;
      }, 2000);
    }
  }
</script>

{#if modalNewPlsIsVisible}
  <!-- svelte-ignore a11y_no_static_element_interactions -->
  <div
    transition:scale
    class="fixed inset-0 z-50 flex items-center justify-center p-4"
    style="background-color: rgba(0, 0, 0, 0.5); backdrop-filter: blur(8px);"
    onclick={(e) => closeModal(e)}
    onkeydown={(e) => {
      if (e.key === 'Escape') closeModal(e);
    }}
    role="dialog"
    aria-modal="true"
    aria-labelledby="new-playlist-title"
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
          <Icon icon="lucide:list-plus" class="w-5 h-5" style="color: var(--accent);" />
          <h3 id="new-playlist-title" class="text-lg font-semibold" style="color: var(--text-primary);">
            Nueva Playlist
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
        <div class="flex flex-col gap-2">
          <label for="playlist-name" class="text-sm font-medium" style="color: var(--text-secondary);">
            Nombre
          </label>
          <input
            id="playlist-name"
            bind:value={nameNewPls}
            class="w-full px-3 py-2 rounded-lg text-sm outline-none transition-colors duration-200"
            style="
              background-color: var(--bg-primary);
              border: 1px solid {alertsInput.name ? 'var(--error)' : 'var(--border)'};
              color: var(--text-primary);
            "
            placeholder="Nombre de la playlist"
            type="text"
          />
          {#if alertsInput.name}
            <span class="text-xs" style="color: var(--error);">
              Ingresa un nombre
            </span>
          {/if}
        </div>
      </div>

      <!-- Footer -->
      <div
        class="flex justify-end gap-2 px-6 py-4"
        style="border-top: 1px solid var(--border);"
      >
        <button
          class="px-4 py-2 rounded-lg text-sm font-medium transition-all duration-200 hover:opacity-80"
          style="background-color: var(--bg-tertiary); color: var(--text-secondary);"
          onclick={() => toggleModalNewPlsIsVisible()}
        >
          Cancelar
        </button>
        <button
          class="px-4 py-2 rounded-lg text-sm font-medium transition-all duration-200 hover:opacity-80"
          style="background-color: var(--accent); color: white;"
          onclick={createNewPls}
        >
          Crear
        </button>
      </div>
    </div>
  </div>
{/if}
