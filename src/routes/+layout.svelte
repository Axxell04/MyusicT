<script lang="ts">
  import { onMount } from 'svelte';
	import '../app.css';
  import { isTauri } from '@tauri-apps/api/core';
  import { initDB } from '$lib/core/db';
	let { children } = $props();

	onMount(() => {
		(async () => {
			if (isTauri()) {
				try {
					await initDB();
				} catch (e) {
					console.log("Error al inicializar la base de datos: " + e);
				}
			}
		})()
	})
</script>

{@render children()}
