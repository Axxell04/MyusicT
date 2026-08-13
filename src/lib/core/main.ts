import { BaseDirectory, create, exists, mkdir, remove } from "@tauri-apps/plugin-fs";

async function checkExists(path: string) {
    const resExists = await exists(path, {
        baseDir: BaseDirectory.AppLocalData
    });

    console.log(path+ " -- "+resExists)
    return resExists;
}

async function checkDir (dir: string) {
    if (await checkExists(dir)) { return };
    await mkdir(dir, { 
        baseDir: BaseDirectory.AppLocalData,
        recursive: true
    });
}

type CreateFileOptions = {
    dir?: string;
    name: string;
    ext?: string;
    content: Uint8Array
}

export async function createFile (options: CreateFileOptions) {
    let { name, dir, ext, content } = options;
    if (dir) { await checkDir(dir); };
    
    const file = await create(`${dir && dir + '/'}${name}${ext && '.' + ext}`, {
        baseDir: BaseDirectory.AppLocalData
    });
    await file.write(content);
    await file.close();
}

export async function deleteFile (id: number) {
    try {
        const path = `music/${id}.mp3`;
        if (!(await checkExists(path))) { return };
        await remove(path, {
            baseDir: BaseDirectory.AppLocalData
        });
        console.log("Eliminando: "+path);
    } catch (e) {
        console.log(e);
    }
}