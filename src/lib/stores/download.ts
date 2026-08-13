import { writable } from "svelte/store";

export interface DownloadProgressState {
    isDownloading: boolean;
    playlistId: number;
    playlistName: string;
    total: number;
    completed: number;
    currentMusic: string;
    errors: number;
}

export const defaultDownloadProgress: DownloadProgressState = {
    isDownloading: false,
    playlistId: 0,
    playlistName: "",
    total: 0,
    completed: 0,
    currentMusic: "",
    errors: 0,
};

export const downloadProgress = writable<DownloadProgressState>(defaultDownloadProgress);
