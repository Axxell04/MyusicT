<script lang="ts">
  import { appLogs, type LogEntry, type LogLevel } from "$lib/stores/logs";
  import Icon from "@iconify/svelte";

  let logs = $state<LogEntry[]>([]);
  let filterLevel = $state<LogLevel | 'all'>('all');
  let expandedIds = $state<number[]>([]);

  const unsubscribe = appLogs.subscribe((value) => {
    logs = value;
  });

  $effect(() => {
    return () => unsubscribe();
  });

  const filteredLogs = $derived(
    filterLevel === 'all' ? logs : logs.filter((log) => log.level === filterLevel)
  );

  interface DateGroup {
    label: string;
    dateKey: string;
    logs: LogEntry[];
  }

  const groupedLogs = $derived.by(() => {
    const groups: DateGroup[] = [];
    const groupMap = new Map<string, DateGroup>();
    for (const log of filteredLogs) {
      const dateKey = new Date(log.timestamp).toDateString();
      let group = groupMap.get(dateKey);
      if (!group) {
        group = { label: formatDateLabel(log.timestamp), dateKey, logs: [] };
        groupMap.set(dateKey, group);
        groups.push(group);
      }
      group.logs.push(log);
    }
    return groups;
  });

  function formatDateLabel(isoString: string): string {
    const date = new Date(isoString);
    const today = new Date();
    const yesterday = new Date();
    yesterday.setDate(today.getDate() - 1);

    const isToday = date.toDateString() === today.toDateString();
    const isYesterday = date.toDateString() === yesterday.toDateString();

    if (isToday) return 'Hoy';
    if (isYesterday) return 'Ayer';

    return date.toLocaleDateString('es-ES', { day: 'numeric', month: 'long', year: 'numeric' });
  }

  function formatTime(isoString: string): string {
    const date = new Date(isoString);
    return date.toLocaleTimeString('es-ES', { hour: '2-digit', minute: '2-digit', second: '2-digit' });
  }

  function getLevelColor(level: LogLevel): string {
    switch (level) {
      case 'info': return 'var(--text-secondary)';
      case 'success': return '#22c55e';
      case 'warning': return '#f59e0b';
      case 'error': return 'var(--error)';
      case 'ws': return 'var(--accent)';
      default: return 'var(--text-muted)';
    }
  }

  function getLevelIcon(level: LogLevel): string {
    switch (level) {
      case 'info': return 'lucide:info';
      case 'success': return 'lucide:check-circle';
      case 'warning': return 'lucide:alert-triangle';
      case 'error': return 'lucide:x-circle';
      case 'ws': return 'lucide:radio';
      default: return 'lucide:circle';
    }
  }

  function toggleExpanded(id: number) {
    if (expandedIds.includes(id)) {
      expandedIds = expandedIds.filter(i => i !== id);
    } else {
      expandedIds = [...expandedIds, id];
    }
  }

  function isExpandable(log: LogEntry): boolean {
    return !!log.data || log.message.length > 100;
  }

  function getPreview(log: LogEntry): string {
    if (log.message.length > 100) {
      return log.message.substring(0, 100) + '...';
    }
    return log.message;
  }

  function formatData(data: unknown): string {
    if (typeof data === 'string') return data;
    return JSON.stringify(data, null, 2);
  }

  function clearLogs() {
    appLogs.clear();
  }
</script>

<div class="flex flex-col h-full">
  <!-- Header -->
  <div
    class="flex flex-col gap-2 px-4 py-3 shrink-0"
    style="background-color: var(--bg-card);"
  >
    <div class="flex items-center justify-between gap-3">
      <div class="flex items-center gap-3 min-w-0">
        <div
          class="flex items-center justify-center w-8 h-8 rounded-lg shrink-0"
          style="background: var(--accent-gradient);"
        >
          <Icon icon="lucide:scroll" class="w-4 h-4 text-white" />
        </div>
        <h3 class="text-lg font-semibold truncate min-w-0" style="color: var(--text-primary);">
          Registro de Eventos
        </h3>
        <span class="text-xs px-2 py-0.5 rounded-full shrink-0" style="background-color: var(--bg-tertiary); color: var(--text-muted);">
          {filteredLogs.length}
        </span>
      </div>
    </div>

    <div class="flex items-center gap-2">
      <!-- Filter -->
      <select
        bind:value={filterLevel}
        class="h-8 px-2 rounded-lg text-xs outline-none cursor-pointer"
        style="background-color: var(--bg-tertiary); color: var(--text-secondary); border: 1px solid var(--border);"
      >
        <option value="all">Todos</option>
        <option value="ws">WebSocket</option>
        <option value="info">Info</option>
        <option value="success">Éxito</option>
        <option value="warning">Advertencia</option>
        <option value="error">Error</option>
      </select>

      <!-- Clear -->
      <button
        class="flex items-center gap-1.5 h-8 px-3 rounded-lg text-xs font-medium transition-all duration-200 hover:opacity-80"
        style="background-color: var(--bg-tertiary); color: var(--text-secondary); border: 1px solid var(--border);"
        onclick={clearLogs}
        title="Limpiar registros"
      >
        <Icon icon="lucide:trash-2" class="w-3.5 h-3.5" />
        <span class="hidden sm:inline">Limpiar</span>
      </button>
    </div>
  </div>

  <!-- Logs list -->
  <div class="flex-1 overflow-y-auto scroll-app p-4 pt-0">
    {#if filteredLogs.length === 0}
      <div
        class="flex flex-col items-center justify-center py-12"
        style="color: var(--text-muted);"
      >
        <Icon icon="lucide:scroll" class="w-12 h-12 mb-3 opacity-50" />
        <p class="text-sm">No hay eventos registrados</p>
      </div>
    {:else}
      <div class="flex flex-col gap-6">
        {#each groupedLogs as group}
          <div class="flex flex-col gap-1">
            <!-- Date header -->
            <div class="flex items-center gap-3 mb-0 sticky top-0 z-10 -mx-4 px-4 py-1.5 border-b" style="background-color: var(--bg-primary); border-color: var(--border);">
              <div class="flex items-center gap-2">
                <Icon icon="lucide:calendar" class="w-4 h-4" style="color: var(--accent);" />
                <span class="text-sm font-semibold" style="color: var(--text-primary);">
                  {group.label}
                </span>
              </div>
              <span class="text-xs px-2 py-0.5 rounded-full" style="background-color: var(--bg-tertiary); color: var(--text-muted);">
                {group.logs.length} {group.logs.length === 1 ? 'evento' : 'eventos'}
              </span>
              <div class="flex-1 h-px" style="background-color: var(--border);"></div>
            </div>

            {#each group.logs as log (log.id)}
              {@const expandable = isExpandable(log)}
              {@const isExpanded = expandedIds.includes(log.id)}
              <div
                class="flex flex-col p-3 rounded-lg transition-colors duration-150"
                style="background-color: var(--bg-card); border: 1px solid var(--border);"
              >
                {#if expandable}
                  <button
                    class="flex items-start gap-3 w-full text-left cursor-pointer"
                    onclick={() => toggleExpanded(log.id)}
                  >
                    <Icon
                      icon={getLevelIcon(log.level)}
                      class="w-4 h-4 mt-0.5 shrink-0"
                      style="color: {getLevelColor(log.level)};"
                    />
                    <div class="flex flex-col flex-1 min-w-0 gap-1">
                      <div class="flex items-center gap-2 flex-wrap">
                        <span
                          class="text-[10px] font-medium px-1.5 py-0.5 rounded"
                          style="background-color: {getLevelColor(log.level)}20; color: {getLevelColor(log.level)};"
                        >
                          {log.category}
                        </span>
                        <span class="text-[10px]" style="color: var(--text-muted);">
                          {formatTime(log.timestamp)}
                        </span>
                        <Icon
                          icon={isExpanded ? "lucide:chevron-up" : "lucide:chevron-down"}
                          class="w-3 h-3"
                          style="color: var(--text-muted);"
                        />
                      </div>
                      <p class="text-sm break-words" style="color: var(--text-primary);">
                        {isExpanded ? log.message : getPreview(log)}
                      </p>
                    </div>
                  </button>
                {:else}
                  <div class="flex items-start gap-3">
                    <Icon
                      icon={getLevelIcon(log.level)}
                      class="w-4 h-4 mt-0.5 shrink-0"
                      style="color: {getLevelColor(log.level)};"
                    />
                    <div class="flex flex-col flex-1 min-w-0 gap-1">
                      <div class="flex items-center gap-2 flex-wrap">
                        <span
                          class="text-[10px] font-medium px-1.5 py-0.5 rounded"
                          style="background-color: {getLevelColor(log.level)}20; color: {getLevelColor(log.level)};"
                        >
                          {log.category}
                        </span>
                        <span class="text-[10px]" style="color: var(--text-muted);">
                          {formatTime(log.timestamp)}
                        </span>
                      </div>
                      <p class="text-sm break-words" style="color: var(--text-primary);">
                        {log.message}
                      </p>
                    </div>
                  </div>
                {/if}

                {#if isExpanded && log.data}
                  <div class="mt-2 ml-7">
                    <pre class="text-xs p-2 rounded overflow-x-auto max-h-48 overflow-y-auto scroll-app" style="background-color: var(--bg-tertiary); color: var(--text-muted);">{formatData(log.data)}</pre>
                  </div>
                {/if}
              </div>
            {/each}
          </div>
        {/each}
      </div>
    {/if}
  </div>
</div>
