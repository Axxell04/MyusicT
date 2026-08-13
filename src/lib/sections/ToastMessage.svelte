<script lang="ts">
  import { scale } from "svelte/transition";
  import Icon from "@iconify/svelte";

  interface Props {
    message: string;
  }

  let { message }: Props = $props();
</script>

{#if message}
  <section
    transition:scale
    class="fixed bottom-24 right-4 z-50"
  >
    <div
      class="flex items-center gap-2 px-4 py-3 rounded-xl"
      style="background-color: var(--bg-card); border: 1px solid var(--border); box-shadow: var(--shadow-lg);"
    >
      <Icon icon="lucide:check-circle" class="w-4 h-4 shrink-0" style="color: var(--accent);" />
      <span class="text-sm" style="color: var(--text-primary);">
        {message}
      </span>
    </div>
  </section>
{/if}
