<script lang="ts">
  import { IP_SERVER, ONLINE, THEME, RECENT_IPS, addRecentIp, removeRecentIp, type Theme } from "$lib/stores/config";
  import { get } from "svelte/store";
  import { scale } from "svelte/transition";
  import Icon from "@iconify/svelte";

  interface Props {
    modalSettingsIsVisible: boolean;
    toggleModalSettingsIsVisible: (visible?: boolean) => void;
    setConfig: (key: string, value: string | boolean) => Promise<void>;
    initWS: () => void;
    disconnectWS: () => void;
    loadEruda: () => void;
    erudaLoaded: boolean;
  }

  let { modalSettingsIsVisible, toggleModalSettingsIsVisible, initWS, disconnectWS, setConfig, loadEruda, erudaLoaded }: Props = $props();

  let newIpServer = $state(get(IP_SERVER));
  let currentTheme = $state<Theme>(get(THEME));
  let recentIps = $state(get(RECENT_IPS));

  RECENT_IPS.subscribe(value => { recentIps = value; });

  function closeModal(e: Event) {
    newIpServer = get(IP_SERVER);
    toggleModalSettingsIsVisible();
    e.stopImmediatePropagation();
  }

  let alertsInput = $state({ ip_server: false });

  async function saveChanges() {
    if (newIpServer) {
      await setConfig("IP_SERVER", newIpServer);
      await setConfig("THEME", currentTheme);
      addRecentIp(newIpServer);
    } else {
      alertsInput.ip_server = true;
      setTimeout(() => {
        alertsInput.ip_server = false;
      }, 2000);
    }
  }

  function selectRecentIp(ip: string) {
    newIpServer = ip;
  }

  function toggleTheme() {
    currentTheme = currentTheme === 'dark' ? 'light' : 'dark';
    THEME.set(currentTheme);
  }

  function handleEruda() {
    loadEruda();
  }

  get(ONLINE);
</script>

{#if modalSettingsIsVisible}
  <!-- svelte-ignore a11y_no_static_element_interactions -->
  <div
    transition:scale|global
    class="fixed inset-0 z-50 flex items-center justify-center p-4"
    style="background-color: rgba(0, 0, 0, 0.5); backdrop-filter: blur(8px);"
    onclick={(e) => closeModal(e)}
    onkeydown={(e) => {
      if (e.key === 'Escape') closeModal(e);
    }}
    role="dialog"
    aria-modal="true"
    aria-labelledby="settings-title"
    tabindex="-1"
  >
    <!-- svelte-ignore a11y_no_noninteractive_element_interactions -->
    <div
      class="flex flex-col w-full max-w-md rounded-2xl overflow-hidden"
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
          <Icon icon="lucide:settings" class="w-5 h-5" style="color: var(--accent);" />
          <h3 id="settings-title" class="text-lg font-semibold" style="color: var(--text-primary);">
            Configuración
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
        <!-- Server IP -->
        <div class="flex flex-col gap-2">
          <label for="server-ip" class="text-sm font-medium" style="color: var(--text-secondary);">
            IP del Servidor
          </label>
          <input
            id="server-ip"
            bind:value={newIpServer}
            class="w-full px-3 py-2 rounded-lg text-sm outline-none transition-colors duration-200"
            style="
              background-color: var(--bg-primary);
              border: 1px solid {alertsInput.ip_server ? 'var(--error)' : 'var(--border)'};
              color: var(--text-primary);
            "
            placeholder="Ej: 192.168.1.10 o 192.168.1.10:8080"
            type="text"
          />
          {#if alertsInput.ip_server}
            <span class="text-xs" style="color: var(--error);">
              Ingresa una IP válida
            </span>
          {/if}

          {#if recentIps.length > 0}
            <div class="flex flex-col gap-1.5 mt-1">
              <span class="text-xs" style="color: var(--text-muted);">
                Recientes
              </span>
              <div class="flex flex-wrap gap-1.5">
                {#each recentIps as ip}
                  <div class="flex items-center gap-1 group">
                    <button
                      class="px-2 py-1 rounded-md text-xs font-medium transition-all duration-150 hover:opacity-80"
                      style="
                        background-color: {newIpServer === ip ? 'var(--accent)' : 'var(--bg-tertiary)'};
                        color: {newIpServer === ip ? 'white' : 'var(--text-secondary)'};
                        border: 1px solid {newIpServer === ip ? 'var(--accent)' : 'var(--border)'};
                      "
                      onclick={() => selectRecentIp(ip)}
                    >
                      {ip}
                    </button>
                    <button
                      class="p-0.5 rounded transition-all duration-150 opacity-0 group-hover:opacity-100 hover:opacity-100"
                      style="color: var(--text-muted);"
                      onclick={() => removeRecentIp(ip)}
                    >
                      <Icon icon="lucide:x" class="w-3 h-3" />
                    </button>
                  </div>
                {/each}
              </div>
            </div>
          {/if}
        </div>

        <!-- Theme Toggle -->
        <div class="flex items-center justify-between">
          <div class="flex items-center gap-2">
            <Icon icon={currentTheme === 'dark' ? "lucide:moon" : "lucide:sun"} class="w-4 h-4" style="color: var(--text-secondary);" />
            <span class="text-sm font-medium" style="color: var(--text-secondary);">
              Modo Oscuro
            </span>
          </div>
          <button
            class="relative w-12 h-6 rounded-full transition-colors duration-200"
            style="background-color: {currentTheme === 'dark' ? 'var(--accent)' : 'var(--bg-tertiary)'};"
            onclick={toggleTheme}
            aria-label="Cambiar tema"
          >
            <div
              class="absolute top-1 w-4 h-4 rounded-full transition-transform duration-200"
              style="
                background-color: white;
                transform: translateX({currentTheme === 'dark' ? '24px' : '4px'});
              "
            ></div>
          </button>
        </div>

        <!-- Online Status -->
        {#if !$ONLINE}
          <div
            class="flex items-center gap-2 px-3 py-2 rounded-lg"
            style="background-color: var(--error-light); color: var(--error);"
          >
            <Icon icon="lucide:wifi-off" class="w-4 h-4" />
            <span class="text-sm">Modo Offline</span>
          </div>
        {/if}

        <!-- WebSocket -->
        <div class="flex gap-2">
          <button
            class="flex-1 flex items-center justify-center gap-2 px-3 py-2 rounded-lg text-sm font-medium transition-all duration-200 hover:opacity-80"
            style="background-color: var(--accent); color: white;"
            onclick={initWS}
          >
            <Icon icon="lucide:wifi" class="w-4 h-4" />
            Conectar
          </button>
          <button
            class="flex-1 flex items-center justify-center gap-2 px-3 py-2 rounded-lg text-sm font-medium transition-all duration-200 hover:opacity-80"
            style="background-color: var(--bg-tertiary); color: var(--text-secondary);"
            onclick={disconnectWS}
          >
            <Icon icon="lucide:wifi-off" class="w-4 h-4" />
            Desconectar
          </button>
        </div>

        <!-- Eruda -->
        <button
          class="flex items-center justify-center gap-2 px-3 py-2 rounded-lg text-sm font-medium transition-all duration-200 hover:opacity-80"
          style="background-color: var(--bg-tertiary); color: var(--text-secondary);"
          onclick={handleEruda}
        >
          <Icon icon="lucide:bug" class="w-4 h-4" />
          {erudaLoaded ? 'Abrir/Cerrar Eruda' : 'Cargar Eruda'}
        </button>
      </div>

      <!-- Footer -->
      <div
        class="flex justify-end gap-2 px-6 py-4"
        style="border-top: 1px solid var(--border);"
      >
        <button
          class="px-4 py-2 rounded-lg text-sm font-medium transition-all duration-200 hover:opacity-80"
          style="background-color: var(--bg-tertiary); color: var(--text-secondary);"
          onclick={(e) => closeModal(e)}
        >
          Cerrar
        </button>
        <button
          class="px-4 py-2 rounded-lg text-sm font-medium transition-all duration-200 hover:opacity-80"
          style="background-color: var(--accent); color: white;"
          onclick={saveChanges}
        >
          Guardar
        </button>
      </div>
    </div>
  </div>
{/if}
