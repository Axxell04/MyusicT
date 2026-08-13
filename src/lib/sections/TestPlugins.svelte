<script lang="ts">
    // import { ask } from "@tauri-apps/plugin-dialog";
    import { exists, BaseDirectory, create, mkdir } from "@tauri-apps/plugin-fs";

    let input: HTMLInputElement | undefined = $state();
    let input2: HTMLInputElement | undefined = $state();

    let resExists: boolean | undefined = $state();
    let resExists2 = $state("");

    async function checkExists(path: string) {
        resExists = await exists(path, {
            baseDir: BaseDirectory.Desktop
        });

        return resExists;
    }

    async function checkDir (dir: string) {
        if (await checkExists(dir)) { return };
        await mkdir(dir, { 
            baseDir: BaseDirectory.AppLocalData,
            recursive: true
        });
    }

    async function createFile() {
        if (!input2) { return };
        await checkDir("music");
        const file = await create(`music/${input2.value}.txt`, {
            baseDir: BaseDirectory.AppLocalData
        });
        await file.write(new TextEncoder().encode("Hola XD"));
        await file.close();
        resExists2 = "Creado";
        console.log(resExists2);
    }
</script>

<div class="flex flex-col gap-2">
    <input
        type="text"
        bind:this={input2}
        class="border border-lime-500 text-lime-400 outline-none px-2"
        oninput={() => {
            if (input2) resExists2 = "";
        }}
        onsubmit={createFile}
    />
    <button onclick={createFile} class="bg-lime-500 cursor-pointer">
        Create
    </button>
    <p>
        {#if typeof resExists2 !== "undefined"}
            {resExists2}
        {/if}
    </p>
</div>
