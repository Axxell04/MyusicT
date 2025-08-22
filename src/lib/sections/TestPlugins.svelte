<script lang="ts">
    // import { ask } from "@tauri-apps/plugin-dialog";
    import { exists, BaseDirectory } from "@tauri-apps/plugin-fs"

    let input: HTMLInputElement | undefined = $state();

    let resExists: boolean | undefined = $state();

    async function checkExists () {
        if ( !input ) { return }
        resExists = await exists(input.value, { 
            baseDir: BaseDirectory.Desktop
        })

        console.log(resExists)
    }

</script>

<div class="flex flex-col gap-2">
    <input type="text" bind:this={input}
    class="border border-lime-500 text-lime-400 outline-none px-2"
    oninput={() => { if (input) resExists = undefined; }}
    onsubmit={checkExists}
    >
    <button onclick={checkExists} class="bg-lime-500 cursor-pointer">
        Check
    </button>
    <p>
        {#if typeof resExists !== "undefined"}
            { resExists ? "Encontrado" : "No encontrado" }
        {/if}
    </p>
</div>