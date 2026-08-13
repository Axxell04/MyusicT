<script lang="ts">
  interface Props {
    size?: 'sm' | 'md' | 'lg';
    text?: string;
  }

  let { size = 'md', text }: Props = $props();

  const sizeClasses = {
    sm: 'w-4 h-4',
    md: 'w-8 h-8',
    lg: 'w-12 h-12',
  };
</script>

<div class="flex flex-col items-center justify-center gap-3">
  <div
    class="{sizeClasses[size]} rounded-full border-2 animate-spin"
    style="border-color: var(--accent); border-top-color: transparent;"
  ></div>
  {#if text}
    <span class="text-sm" style="color: var(--text-secondary);">
      {text}
    </span>
  {/if}
</div>
