<script lang="ts">
	import type { MessageRes } from "$lib/interfaces/messageWS.js";
	import type { Music } from "$lib/interfaces/music.js";
	import type { Playlist } from "$lib/interfaces/playlist.js";
  import { ONLINE } from "$lib/stores/config";
  import { appLogs } from "$lib/stores/logs";
	import { onMount } from "svelte";

    interface Props {
        setToastMessage: (m: string) => void
        WS?: WebSocket
        toggleModalNewPlsIsVisible: (visible?: boolean) => void
        toggleModalDeletePlsIsVisible: (visible?: boolean) => void
        toggleModalAddMusicIsVisible: (visible?: boolean) => void
        toggleModalRemoveMusicIsVisible: (visible?: boolean) => void
        getPlaylists: (returning?: boolean) => Promise<Playlist[] | undefined>
        getMusics: (valueToSearch?: string, playlist?: Playlist, artists?: string[], returning?: boolean) => Promise<Music[] | undefined>
    }

    let { setToastMessage, WS, toggleModalNewPlsIsVisible, getPlaylists, toggleModalDeletePlsIsVisible, toggleModalAddMusicIsVisible, toggleModalRemoveMusicIsVisible, getMusics }: Props = $props();
    
    
    function setWSEvents (ws: WebSocket) {
        ws.onopen = (ev: Event) => {
            appLogs.success('WebSocket', 'Conexión establecida con el servidor');
            ONLINE.set(true);
        }
            
        ws.onclose = (ev: Event) => {
            appLogs.warning('WebSocket', 'Conexión cerrada con el servidor');
            ONLINE.set(false);
        }

        ws.onerror = (ev: Event) => {
            appLogs.error('WebSocket', 'Error en la conexión');
        }
    
        ws.onmessage = (ev: MessageEvent) => {
            const data: MessageRes = JSON.parse(ev.data);
            appLogs.ws('WebSocket', `Respuesta: ${data.command_received}`, data);

            if (data.command_received === "download") {
                if (data.message.toLowerCase() === "success") {
                    appLogs.success('Descarga', 'Música descargada correctamente');
                    getPlaylists();
                    getMusics('', {id: 0, name: "Todas las canciones"});
                    setToastMessage("Descarga realizada");
                } else {
                    appLogs.error('Descarga', `Error: ${data.message}`);
                }
            } else if (data.command_received === "create_playlist") {
                appLogs.success('Playlist', `Playlist creada: ${data.message}`);
                toggleModalNewPlsIsVisible(false);
                getPlaylists();
                setToastMessage(data.message);
            } else if (data.command_received === "delete_playlist") {
                appLogs.info('Playlist', `Playlist eliminada: ${data.message}`);
                toggleModalDeletePlsIsVisible(false);
                getPlaylists();
                setToastMessage(data.message);
            } else if (data.command_received === "add_musics_to_playlist") {
                appLogs.success('Playlist', `Canciones agregadas: ${data.message}`);
                toggleModalAddMusicIsVisible(false);
                getPlaylists();
                if (data.response) {
                    if ("id" in data.response) {
                        getMusics('', {id: data.response.id as number, name: ""});
                    }
                }
                setToastMessage(data.message);
            } else if (data.command_received === "remove_music_of_playlist") {
                appLogs.info('Playlist', `Canciones removidas: ${data.message}`);
                toggleModalRemoveMusicIsVisible(false);
                getPlaylists();
                if (data.response) {
                    if ("id" in data.response) {
                        getMusics('', {id: data.response.id as number, name: ""});
                    }
                }
                setToastMessage(data.message);
            } else if (data.command_received === "delete_musics") {
                appLogs.warning('Música', `Canciones eliminadas: ${data.message}`);
                toggleModalRemoveMusicIsVisible(false);
                getPlaylists();
                if (data.response) {
                    getMusics('', {id: 0, name: "Todas las canciones"});
                }
                setToastMessage(data.message);
            }
        }
        
    }

    $effect(() => {
        if (WS) {
            setWSEvents(WS)
        }
    })

</script>
