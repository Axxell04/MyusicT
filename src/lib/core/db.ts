import type { Music } from "$lib/interfaces/music";
import { path } from "@tauri-apps/api";
import { appLocalDataDir } from "@tauri-apps/api/path";
import Database from "@tauri-apps/plugin-sql";
import { createFile, deleteFile } from "$lib/core/main";
import type { Playlist } from "$lib/interfaces/playlist";
import { API_DOWNLOAD } from "$lib/stores/config";
import { get } from "svelte/store";

let db: Database;
export function getDB () {
    if (!db) throw new Error("Base de datos no inicializada");
    return db;
}


export async function initDB () {
    db = await Database.load("sqlite:myusic.db");
    const result = await db.execute(`
        CREATE TABLE IF NOT EXISTS pls (
            id INTEGER PRIMARY KEY AUTOINCREMENT,
            name VARCHAR(30) NOT NULL
            );

        CREATE TABLE IF NOT EXISTS music (
            id INTEGER PRIMARY KEY AUTOINCREMENT,
            name VARCHAR(40) NOT NULL,
            author VARCHAR(40) NOT NULL,
            duration VARCHAR(6) NOT NULL,
            uri TEXT NOT NULL
            );

        CREATE TABLE IF NOT EXISTS pls_music (
            id_pls INTEGER NOT NULL,
            id_music INTEGER NOT NULL,
            PRIMARY KEY (id_pls, id_music),
            FOREIGN KEY (id_pls) REFERENCES pls(id),
            FOREIGN KEY (id_music) REFERENCES music(id)
            );
        `)
};

export async function syncMusic (music: Music) {
    if (!db) { throw new Error("Base de datos no inicializada"); };
    let data: Uint8Array;
    try {
        const res = await fetch(get(API_DOWNLOAD) + music.id);
        if (!res.ok) { throw new Error(`HTTP ${res.status}`); };
        data = new Uint8Array(await res.arrayBuffer());
    } catch (e) {
        throw new Error(`Error descargando "${music.name}": ${e}`);
    }
    try {
        await createFile({ name: music.id.toString(), dir: "music", ext: "mp3", content: data });
        const appLocalDataDirPath = await appLocalDataDir();
        const uri = await path.join(appLocalDataDirPath, "music", `${music.id}.mp3`);
        await db.execute("INSERT OR REPLACE INTO music (id, name, author, duration, uri) VALUES ($1, $2, $3, $4, $5)",
            [
                music.id,
                music.name,
                music.author,
                music.duration,
                uri
            ]
        )
    } catch (e) {
        throw new Error(`Error guardando "${music.name}": ${e}`);
    }
}

type GetSyncMusicsOptions = {
    valueToSearch?: string;
    playlistId?: number;
}
export async function getSyncMusics (options: GetSyncMusicsOptions = {}) {
    if (!db) { return };
    let { valueToSearch, playlistId } = options;
    let musics: Music[];
    try {
        if (valueToSearch) {
            musics = await db.select("SELECT * FROM music WHERE author = $1 OR name = $1", [valueToSearch]);
        } else if (playlistId) {
            musics = await db.select("SELECT id, name, author, duration, uri FROM music JOIN pls_music ON music.id = pls_music.id_music WHERE pls_music.id_pls = $1", [playlistId]);
        } else {
            musics = await db.select("SELECT * FROM music");
        }
        return musics;
    } catch (e) {
        console.log(e);
    }
};

// Playlist

export async function getSyncPlaylists () {
    if (!db) { return };
    try {
        const res: Playlist[] = await db.select("SELECT * FROM pls");
        return res;
    } catch (e) {
        console.log(e);
    }
}

export async function getPlaylistMusicCounts (): Promise<Map<number, number>> {
    if (!db) { return new Map(); };
    try {
        const rows: { id_pls: number; count: number }[] = await db.select(
            "SELECT id_pls, COUNT(id_music) as count FROM pls_music GROUP BY id_pls"
        );
        return new Map(rows.map(row => [row.id_pls, row.count]));
    } catch (e) {
        console.log(e);
        return new Map();
    }
}

export async function checkPlaylist (id: number) {
    try {
        const [res]: [{}] = await db.select("SELECT * FROM pls WHERE id = $1", [id]);
        return res !== undefined;
    } catch (e) {
        console.log(e)
        return null;
    }
};

export type SyncProgressCallback = (progress: {
    completed: number;
    total: number;
    currentMusic: string;
    musicOk: boolean;
    musicError?: string;
}) => void;

export async function getSyncedMusicIds (playlistId: number): Promise<Set<number>> {
    if (!db) { return new Set(); };
    try {
        const rows: { id_music: number }[] = await db.select("SELECT id_music FROM pls_music WHERE id_pls = $1", [playlistId]);
        return new Set(rows.map((row) => row.id_music));
    } catch (e) {
        console.log(e);
        return new Set();
    }
}

export async function hasMusic (id: number): Promise<boolean> {
    if (!db) { return false; };
    try {
        const [res]: {}[] = await db.select("SELECT id FROM music WHERE id = $1", [id]);
        return res !== undefined;
    } catch (e) {
        console.log(e);
        return false;
    }
}

export async function syncPlaylist (playlist: Playlist, musics: Music[], onProgress?: SyncProgressCallback) {
    if (!db) { return };
    try {
        await db.execute("INSERT OR REPLACE INTO pls (id, name) VALUES ($1, $2)", [playlist.id, playlist.name]);
    } catch (e) {
        console.log("Error al sincronizar la playlist: " + e);
        return;
    }

    const syncedIds = await getSyncedMusicIds(playlist.id);
    const serverIds = new Set(musics.map((music) => music.id));
    const missing = musics.filter((music) => !syncedIds.has(music.id));
    const removedIds = [...syncedIds].filter((id) => !serverIds.has(id));

    // Quitar las canciones que ya no están en la playlist del servidor
    for (const id of removedIds) {
        await desyncMusicToPlaylist({ id } as Music, playlist);
    }

    // Descargar solo lo que falta; lo ya sincronizado se salta
    let completed = 0;
    for (const music of musics) {
        if (syncedIds.has(music.id)) { continue; };
        let musicOk = false;
        let musicError: string | undefined;
        try {
            // Si el MP3 ya existe localmente (p.ej. por otra playlist), solo se enlaza
            if (!(await hasMusic(music.id))) {
                await syncMusic(music);
            }
            await db.execute("INSERT OR REPLACE INTO pls_music (id_pls, id_music) VALUES ($1, $2)", [playlist.id, music.id]);
            musicOk = true;
        } catch (e) {
            musicError = e instanceof Error ? e.message : String(e);
            console.log(musicError);
        }
        completed++;
        if (onProgress) {
            onProgress({
                completed,
                total: missing.length,
                currentMusic: music.name,
                musicOk,
                musicError,
            });
        }
    }
    if (missing.length) { console.log(`Playlist sincronizada (${completed}/${missing.length} descargadas)`); };
};

// Verificar si la canción aun está en alguna playlist
export async function checkAnyRelMusicExists (music: Music) {
    try {
        const [res]: {}[] = await db.select("SELECT * FROM pls_music WHERE id_music = $1", [music.id]);
        if (res) { return };
        await db.execute("DELETE FROM music WHERE id = $1", [music.id]);
        await deleteFile(music.id);
    } catch (e) {
        console.log(e);
    }
}

// Verifica si la playlist aun tiene alguna canción
export async function checkAnyRelPlaylistExists (playlist: Playlist) {
    try {
        const [res]: {}[] = await db.select("SELECT * FROM pls_music WHERE id_pls = $1", [playlist.id]);
        if (res) { return };
        await db.execute("DELETE FROM pls WHERE id = $1", [playlist.id]);
    } catch (e) {
        console.log(e);
    }
}

export async function desyncMusicToPlaylist (music: Music, playlist: Playlist) {
    try {
        await db.execute("DELETE FROM pls_music WHERE id_music = $1 AND id_pls = $2", [music.id, playlist.id]);
        await checkAnyRelMusicExists(music);
        await checkAnyRelPlaylistExists(playlist);
    } catch (e) {
        console.log(e);
    }
}

export async function desyncPlaylist (playlist: Playlist) {
    try {
        const musics: Music[] = await db.select("SELECT id, name, author, duration, uri FROM music JOIN pls_music ON music.id = pls_music.id_music WHERE pls_music.id_pls = $1", [playlist.id]);
        for (const music of musics) {
            await desyncMusicToPlaylist(music, playlist);
        }
    } catch (e) {
        console.log(e);
    }
}