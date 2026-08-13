<script lang="ts">
  import Icon from "@iconify/svelte";
  import { type Snippet } from "svelte";

  interface Props {
    title: string;
    showViewAll?: boolean;
    onViewAll?: () => void;
    children: Snippet;
  }

  let { title, showViewAll = false, onViewAll, children }: Props = $props();

  let scrollContainer: HTMLDivElement | undefined = $state();

  function scrollLeft() {
    if (scrollContainer) {
      scrollContainer.scrollBy({ left: -200, behavior: 'smooth' });
    }
  }

  function scrollRight() {
    if (scrollContainer) {
      scrollContainer.scrollBy({ left: 200, behavior: 'smooth' });
    }
  }
</script>

<div class="flex flex-col gap-3">
  <!-- Header -->
  <div class="flex items-center justify-between px-4">
    <h2 class="text-lg font-semibold" style="color: var(--text-primary);">
      {title}
    </h2>
    <div class="flex items-center gap-2">
      {#if showViewAll && onViewAll}
        <button
          class="text-sm font-medium transition-opacity duration-200 hover:opacity-80"
          style="color: var(--accent);"
          onclick={onViewAll}
        >
          Ver todas
        </button>
      {/if}
      <div class="flex gap-1">
        <button
          class="p-1 rounded-lg transition-all duration-200 hover:opacity-80"
          style="background-color: var(--bg-tertiary); color: var(--text-secondary);"
          onclick={scrollLeft}
        >
          <Icon icon="lucide:chevron-left" class="w-4 h-4" />
        </button>
        <button
          class="p-1 rounded-lg transition-all duration-200 hover:opacity-80"
          style="background-color: var(--bg-tertiary); color: var(--text-secondary);"
          onclick={scrollRight}
        >
          <Icon icon="lucide:chevron-right" class="w-4 h-4" />
        </button>
      </div>
    </div>
  </div>

  <!-- Scrollable content -->
  <div
    bind:this={scrollContainer}
    class="flex gap-4 px-4 overflow-x-auto scroll-smooth"
    style="scroll-snap-type: x mandatory; scrollbar-width: none; -ms-overflow-style: none;"
  >
    {@render children()}
  </div>
</div>

<style>
  div::-webkit-scrollbar {
    display: none;
  }
</style>
