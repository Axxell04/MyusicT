<script lang="ts">
  import { getSyncMusics, getSyncPlaylists, getPlaylistMusicCounts, syncMusic } from "$lib/core/db";
  import { createFile } from "$lib/core/main";
  import FuncWebSocket from "$lib/functionalities/FuncWebSocket.svelte";
  import type { MessageRes } from "$lib/interfaces/messageWS.js";
  import type { Music } from "$lib/interfaces/music.js";
  import type { Playlist } from "$lib/interfaces/playlist.js";
  import ManagerMenu from "$lib/sections/ManagerMenu.svelte";
  import ModalAddMusic from "$lib/sections/Modals/ModalAddMusic.svelte";
  import ModalDeletePls from "$lib/sections/Modals/ModalDeletePls.svelte";
  import ModalNewPls from "$lib/sections/Modals/ModalNewPls.svelte";
  import ModalRemoveMusic from "$lib/sections/Modals/ModalRemoveMusic.svelte";
  import PlayerBar from "$lib/sections/PlayerBar.svelte";
  import PlaylistList from "$lib/sections/PlaylistList.svelte";
  import TestPlugins from "$lib/sections/TestPlugins.svelte";
  import ToastMessage from "$lib/sections/ToastMessage.svelte";
  import DownloadProgress from "$lib/sections/DownloadProgress.svelte";
  import TopBar from "$lib/sections/TopBar.svelte";
  import NavTabs from "$lib/components/NavTabs.svelte";
  import AllSongsView from "$lib/views/AllSongsView.svelte";
  import PlaylistsView from "$lib/views/PlaylistsView.svelte";
  import LogsView from "$lib/views/LogsView.svelte";
  import { API_BASE, dictConfigOptions, IP_SERVER, isWritable, ONLINE, THEME, WS_BASE, type DictConfigOptionsInterface } from "$lib/stores/config";
  import { appLogs } from "$lib/stores/logs";
  import Icon from "@iconify/svelte";
  import { onDestroy, onMount, untrack } from "svelte";
  import { get, type Writable } from "svelte/store";
  import {
    clearMediaSession,
    isMobileMediaSessionSupported,
    onMediaAction,
    updateState,
    updateTimeline,
    type MediaActionEvent,
  } from "$lib/core/mediaSession";
  import { scale, slide } from "svelte/transition";
  import { isTauri } from "@tauri-apps/api/core";
  import { readFile } from "@tauri-apps/plugin-fs";
  import { LazyStore } from "@tauri-apps/plugin-store";
  import ModalSettings from "$lib/sections/Modals/ModalSettings.svelte";

  // App Config
  const inTauri = typeof window !== "undefined" && isTauri();
  const configStore = new LazyStore("config.json");

  async function setConfig (key: string, value: string | boolean) {
    if (inTauri) {
      await configStore.set(key, value);
      await configStore.save();
    } else {
      // Fallback para desarrollo en navegador (fuera de Tauri)
      window.localStorage.setItem(key, String(value));
    }
    if (Object.hasOwn(dictConfigOptions, key)) {
      const configOption = dictConfigOptions[key as keyof DictConfigOptionsInterface];
      if (isWritable(configOption)) {
        configOption.set(value as never);
      }
    }
  }

  async function initConfig () {
    if (inTauri) {
      if (!(await configStore.has("IP_SERVER"))) {
        await setConfig("IP_SERVER", "localhost");
      } else {
        const storedIP = await configStore.get<string>("IP_SERVER");
        if (typeof storedIP === "string" && storedIP !== "") {
          IP_SERVER.set(storedIP);
        }
      }
      unlistenConfigChange = await configStore.onKeyChange("IP_SERVER", (value) => {
        if (typeof value === "string" && value !== "") {
          IP_SERVER.set(value);
          checkIsOnline();
        }
      })
    } else {
      const storedIP = window.localStorage.getItem("IP_SERVER");
      if (storedIP) {
        IP_SERVER.set(storedIP);
      }
    }
  }

  // Info player
  let playerCurrentTime = $state({ asNumber: 0, asString: "00:00" });
  let playerTotalTime = $state({ asNumber: 0, asString: "00:00" });
  let playerVolume = $state(0);
  let playing = $state(false);
  let randomMode = $state(false);

  let audioELement: HTMLAudioElement;

  // Visibility Elements
  let playlistIsVisible = $state(true);
  let managerMenuIsVisible = $state(false);
  let modalSettingsIsVisible = $state(false);
  let modalNewPlsIsVisible = $state(false);
  let modalDeletePlsIsVisible = $state(false);
  let modalAddMusicIsVisible = $state(false);
  let modalRemoveMusicIsVisible = $state(false);
  let onlineMenuIsVisible = $state(false);
  let playlistToDelete: Playlist | undefined = $state();
  let erudaLoaded = $state(false);
  let erudaVisible = $state(false);

  // Navigation
  let currentTab = $state('all');

  // Playlists
  let playlists: Playlist[] = $state([]);
  let playlistSelected: Playlist | undefined = $state();

  // Musics
  let musics: Music[] = $state([]);
  let allMusics: Music[] = $state([]);
  let musicsNormalList: Music[] = $state([]);
  let musicsRandomList: Music[] = $state([]);
  let musicSelected: Music | undefined = $state();
  let previusMusic: Music | undefined = $derived.by(() => {
    if (musicSelected && musics) {
      const indexPrev = musics.indexOf(musicSelected) - 1;

      if (indexPrev < musics.length) {
        return musics[indexPrev];
      }
    }
    return undefined;
  });
  let nextMusic: Music | undefined = $derived.by(() => {
    if (musicSelected && musics) {
      const indexNext = musics.indexOf(musicSelected) + 1;

      if (indexNext < musics.length) {
        return musics[indexNext];
      } else {
        return musics[0];
      }
    }
    return undefined;
  });
  let musicURLOffline = $state("")
  let musicURL = $derived(
    $ONLINE ? (
      musicSelected ? `${$API_BASE}/download/${musicSelected.id}` : ""
    ) : (
      musicSelected ? musicURLOffline : ""
    )
  );

  $effect(() => {
    if (musicSelected && !$ONLINE) {
      (async () => {
        const file = await readFile(musicSelected.uri as string);
        const arrayBuffer = file.buffer.slice(
          file.byteOffset,
          file.byteOffset + file.byteLength
        ) as ArrayBuffer
        const blob = new Blob([arrayBuffer], {type: 'audio/mpeg'})
        musicURLOffline = URL.createObjectURL(blob);
      })()
    }
  });

  // Randomizer musics
  function randomizer(listMusic: Music[]) {
    let finalList = listMusic.slice();

    for (let i = finalList.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1));
      [finalList[i], finalList[j]] = [finalList[j], finalList[i]];
    }

    return finalList;
  }

  // Player functions
  function play() {
    if (audioELement) {
      audioELement.play();
    }
  }

  function pause() {
    if (audioELement) {
      audioELement.pause();
    }
  }

  function selectMusic(music: Music) {
    musicSelected = music;
    if (navigator.mediaSession.metadata) {
      navigator.mediaSession.metadata.title = musicSelected.name;
      navigator.mediaSession.metadata.artist = musicSelected.author;
      navigator.mediaSession.metadata.album =
        playlistSelected?.name ?? "Todas las canciones";
    }
  }

  function playPreviusMusic() {
    if (previusMusic) {
      selectMusic(previusMusic);
    }
  }

  function playNextMusic() {
    if (nextMusic) {
      selectMusic(nextMusic);
    }
  }

  function toggleRandomMode() {
    randomMode = !randomMode;

    if (randomMode) {
      musics = musicsRandomList.slice();
    } else {
      musics = musicsNormalList.slice();
      musicsRandomList = randomizer(musicsRandomList);
    }
  }

  function handleTabChange(tab: string) {
    currentTab = tab;
    if (tab === 'all') {
      // Refrescar las canciones al entrar en "Todas las canciones"
      getMusics('', { id: 0, name: "Todas las canciones" });
    }
  }

  //External controls funtions

  function updatePlayerCurrentTime(e: Event) {
    const target = e.target as HTMLInputElement;
    const value = parseInt(target.value);

    if (audioELement) {
      audioELement.currentTime = value;
    }

    if (isMobileMediaSessionSupported()) {
      updateTimeline({ position: value }).catch((err) => console.log("mediaSession updateTimeline: " + err));
    }
  }

  function updatePlayerVolume(e: Event) {
    const target = e.target as HTMLInputElement;
    const value = parseFloat(target.value);
    if (audioELement) {
      audioELement.volume = value;
    }
  }

  function convertTime(time: number) {
    let result = "";
    const minutes = Math.floor(time / 60);
    const seconds = Math.floor(time % 60);
    if (!Number.isNaN(minutes) && !Number.isNaN(seconds)) {
      result = `${minutes < 10 ? "0" : ""}${minutes}:${seconds < 10 ? "0" : ""}${seconds}`;
    }

    return result;
  }

  //Capture AudioElement updates

  function captureCurrentTime(e: Event) {
    const target = e.target as HTMLAudioElement;
    const currentTime = target.currentTime;
    const totalTime = target.duration;

    playerTotalTime.asNumber = Math.floor(totalTime);
    playerCurrentTime.asNumber = Math.floor(currentTime);
    playerTotalTime.asString = convertTime(totalTime);
    playerCurrentTime.asString = convertTime(currentTime);

    if (currentTime === totalTime && nextMusic) {
      selectMusic(nextMusic);
    }
  }

  function captureVolume(e: Event) {
    //console.log(e)
    const target = e.target as HTMLAudioElement;
    const volume = target.volume;
    playerVolume = volume;
  }

  // Request functions
  let selectedArtists: string[] = $state([]);

  async function getMusics(
    valueToSearch: string = "",
    playlist: Playlist = { id: 0, name: "" },
    artists?: string[],
    returning?: boolean,
  ) {
    try {
      let data: Music[] = [];
      if ($ONLINE) {
        const res = await fetch(
          `${$API_BASE}/get_musics/?value_search=${valueToSearch}&playlist_id=${playlist.id}`,
        );
        data = await res.json();
      } else {
        const res = await getSyncMusics({ valueToSearch, playlistId: playlist.id });
        if (res) {
          data = res;
        }
      }

      allMusics = data.slice();

      // Filtrar por artistas seleccionados
      if (artists && artists.length > 0) {
        data = data.filter(m => artists.includes(m.author));
      }

      if (returning) {
        return data.reverse();
      }
  
      musics = data.reverse();
      musicsNormalList = musics.slice();
      musicsRandomList = randomizer(musics);
      randomMode = false;
      if (playlist.id) {
        playlistSelected = playlist;
      } else if (playlist.name === "Todas las canciones") {
        playlistSelected = { id: 0, name: playlist.name };
      } else {
        playlistSelected = undefined;
      }

    } catch (e) {
      console.log("Error al obtener las canciones: " + e);
      musics = [];
    }
  }

  function handleArtistsChange(artists: string[]) {
    selectedArtists = artists;
  }

  function handleReorderPlaylists(newOrder: Playlist[]) {
    // Mantener "Todas las canciones" (id 0) al inicio y reemplazar el resto
    const todalas = playlists.find(p => p.id === 0);
    playlists = todalas ? [{ ...todalas }, ...newOrder] : [{ id: 0, name: "Todas las canciones" }, ...newOrder];
  }

  const getMusicCount = async (playlistId: number) => {
    try {
      let data: Music[] = [];
      if ($ONLINE) {
        const res = await fetch(
          `${$API_BASE}/get_musics/?value_search=&playlist_id=${playlistId}`,
        );
        data = await res.json();
      } else {
        const res = await getSyncMusics({ playlistId: playlistId });
        if (res) {
          data = res;
        }
      }

      return data.length;
    } catch (e) {
      console.error(e);
      return 0;
    }
  }

  async function getPlaylists(returning?: boolean) {
    try {
      let data: Playlist[] = [];
      if ($ONLINE) {
        const res = await fetch(`${$API_BASE}/get_playlists/`);
        data = await res.json();
      } else {
        const res = await getSyncPlaylists();
        if (res) {
          data = res;
        }
      }
      
      data = await Promise.all(data.map(async playlist => ({
        ...playlist,
        musicCount: await getMusicCount(playlist.id)
      })));
      
      if (returning) {
        return data.reverse();
      }
      playlists = [{ id: 0, name: "Todas las canciones" }, ...data.reverse()];
    } catch (e) {
      console.log("Error al obtener las playlists: " + e);
      playlists = [{ id: 0, name: "Todas las canciones" }];
    }
  }

  // Toggle visibility elements
  function togglePlaylistIsVisible () {
    playlistIsVisible = !playlistIsVisible;
  }

  function toggleManagerMenuIsVisible () {
    managerMenuIsVisible = !managerMenuIsVisible;
  }

  function toggleModalSettingsIsVisible (visible?: boolean) {
    if (typeof visible !== "undefined") {
      modalSettingsIsVisible = visible;
    } else {
      modalSettingsIsVisible = !modalSettingsIsVisible;
    }
  }

  function toggleEruda() {
    const eruda = (window as any).eruda;
    if (!eruda) return;
    if (erudaVisible) {
      eruda.hide();
      erudaVisible = false;
    } else {
      eruda.show();
      erudaVisible = true;
    }
  }

  function loadEruda() {
    if (erudaLoaded) {
      toggleEruda();
      return;
    }
    if (typeof window === 'undefined') return;
    const script = document.createElement('script');
    script.src = 'https://cdn.jsdelivr.net/npm/eruda';
    script.onload = () => {
      (window as any).eruda.init();
      (window as any).eruda.hide();
      erudaLoaded = true;
      erudaVisible = false;
    };
    document.body.appendChild(script);
  }

  function toggleModalNewPlsIsVisible(visible?: boolean) {
    if (typeof visible !== "undefined") {
      modalNewPlsIsVisible = visible;
    } else {
      modalNewPlsIsVisible = !modalNewPlsIsVisible;
    }
  }

  function toggleModalDeletePlsIsVisible(visibleOrPlaylist?: boolean | Playlist) {
    if (typeof visibleOrPlaylist === "boolean") {
      modalDeletePlsIsVisible = visibleOrPlaylist;
      if (!visibleOrPlaylist) {
        playlistToDelete = undefined;
      }
    } else if (typeof visibleOrPlaylist === "object" && visibleOrPlaylist !== null) {
      // Se pasó una playlist para eliminar directamente
      playlistToDelete = visibleOrPlaylist;
      modalDeletePlsIsVisible = true;
    } else {
      modalDeletePlsIsVisible = !modalDeletePlsIsVisible;
      if (!modalDeletePlsIsVisible) {
        playlistToDelete = undefined;
      }
    }
  }

  function toggleModalAddMusicIsVisible(visible?: boolean) {
    if (typeof visible !== "undefined") {
      modalAddMusicIsVisible = visible;
    } else {
      modalAddMusicIsVisible = !modalAddMusicIsVisible;
    }
  }

  function toggleModalRemoveMusicIsVisible(visible?: boolean) {
    if (typeof visible !== "undefined") {
      modalRemoveMusicIsVisible = visible;
    } else {
      modalRemoveMusicIsVisible = !modalRemoveMusicIsVisible;
    }
  }

  function toggleOnlineMenuIsVisible (visible?: boolean) {
    if (typeof visible !== "undefined") {
      onlineMenuIsVisible = visible;
    } else {
      onlineMenuIsVisible = !onlineMenuIsVisible;
    }
  }

  // WEBSOCKETS

  let WS: WebSocket | undefined = $state();
  let message = $state("");

  // Media session nativa (Android)
  let unlistenMediaAction: { unregister: () => Promise<void> } | undefined;
  let lastSyncedMediaTrackId = -1;
  let unlistenConfigChange: (() => void) | undefined;

  function setToastMessage(m: string) {
    message = m;
  }

  async function initWS() {
    await checkIsOnline();
    if (!$ONLINE) {
      appLogs.warning('WebSocket', 'No se pudo conectar: servidor offline');
      return;
    };
    if (WS) {
      try {
        WS.close();
      } catch (e) {
        console.log(e)
      }
    }
    WS = new WebSocket($WS_BASE);
  }

  function disconnectWS () {
    if (WS) {
      WS.close();
    }
  }

  function sendMessage(command: string, content: object | string) {
    if (WS) {
      if (WS.OPEN) {
        WS.send(
          JSON.stringify({
            command: command,
            content: content,
          }),
        );
      }
    }
  }

  $effect(() => {
    if (message) {
      setTimeout(() => {
        message = "";
      }, 4000);
    }
  });

  // Sincronizar la sesión multimedia nativa con el reproductor (solo Android)
  $effect(() => {
    if (!isMobileMediaSessionSupported()) { return; };
    if (musicSelected) {
      updateState({
        title: musicSelected.name,
        artist: musicSelected.author,
        album: playlistSelected?.name ?? "Todas las canciones",
        duration: untrack(() => playerTotalTime.asNumber),
        position: untrack(() => playerCurrentTime.asNumber),
        isPlaying: playing,
        canPrev: !!previusMusic,
        canNext: !!nextMusic,
      }).catch((e) => console.log("mediaSession updateState: " + e));

      if (musicSelected.id !== lastSyncedMediaTrackId) {
        lastSyncedMediaTrackId = musicSelected.id;
        updateTimeline({ position: 0 }).catch((e) => console.log("mediaSession updateTimeline: " + e));
      }
    } else {
      lastSyncedMediaTrackId = -1;
      clearMediaSession().catch((e) => console.log("mediaSession clear: " + e));
    }
  });

  // Downloading Music To app
  // $effect(() => {
  //   if (musicURL && musicSelected) {
  //     (async () => {
  //       const res = await fetch(musicURL);
  //       const data = await res.bytes();
  //       await syncMusic(musicSelected, data);
  //     })();
  //   };
  // })

  async function checkIsOnline () {
    $ONLINE = false;
    if (!$API_BASE) { return; };
    try {
      const res = await fetch($API_BASE, {
        cache: "no-store"
      });
      if (res.ok) {
        ONLINE.set(true);
        appLogs.success('Conexión', 'Servidor conectado');
      }
    } catch (e) {
      appLogs.warning('Conexión', 'Servidor offline, modo local activo');
    }
  }

  // Refrescar los datos al detectar la conexión con el servidor
  $effect(() => {
    $ONLINE;
    (async () => {
      await getPlaylists();
      await getMusics("", { id: 0, name: "Todas las canciones" });
    })()
  })

  let messageCatch = $state("");
  let hostname = $state("");
  onMount(() => {
    (async () => {
      try {
        await initConfig();
        await checkIsOnline();
        await getMusics("", { id: 0, name: "Todas las canciones" });
        await getPlaylists();
        initWS();

        if (isMobileMediaSessionSupported()) {
          try {
            unlistenMediaAction = await onMediaAction((event: MediaActionEvent) => {
              switch (event.action) {
                case "play":
                  play();
                  break;
                case "pause":
                  pause();
                  break;
                case "stop":
                  pause();
                  break;
                case "next":
                  playNextMusic();
                  break;
                case "previous":
                  playPreviusMusic();
                  break;
                case "seek":
                  if (typeof event.seekPosition === "number" && audioELement) {
                    audioELement.currentTime = event.seekPosition;
                  }
                  break;
              }
            });
          } catch (e) {
            console.log("Media session nativa no disponible: " + e);
          }
        }

        if ("mediaSession" in navigator) {
          navigator.mediaSession.metadata = new window.MediaMetadata({
            title: musicSelected?.name || "Sin título",
            artist: musicSelected?.author || "",
            album: playlistSelected?.id.toString() || "",
            // artwork: [
            //     { src: musicSelected?.cover || "default.jpg", sizes: "512x512", type: "image/jpeg" }
            // ]
          });

          navigator.mediaSession.setActionHandler("play", () => {
            play();
          });
          navigator.mediaSession.setActionHandler("pause", () => {
            pause();
          });
          navigator.mediaSession.setActionHandler("previoustrack", () => {
            playPreviusMusic();
          });
          navigator.mediaSession.setActionHandler("nexttrack", () => {
            playNextMusic();
          });
        }
      } catch (error) {
        messageCatch = error as string;
      }
    })();
  });
  onDestroy(() => {
    if (unlistenMediaAction) {
      unlistenMediaAction.unregister().catch(() => {});
    }
    if (unlistenConfigChange) {
      unlistenConfigChange();
    }
  });
  // $inspect($ONLINE);
</script>

<main class="flex flex-col h-dvh max-h-dvh w-full overflow-hidden" style="background-color: var(--bg-primary); color: var(--text-primary);">
  <!-- <TestPlugins />
  <span>{messageCatch}</span> -->
  <FuncWebSocket
    {getPlaylists}
    {getMusics}
    {WS}
    {setToastMessage}
    {toggleModalNewPlsIsVisible}
    {toggleModalDeletePlsIsVisible}
    {toggleModalAddMusicIsVisible}
    {toggleModalRemoveMusicIsVisible}
  />
  <audio
    src={musicURL}
    class="fixed hidden"
    bind:this={audioELement}
    controls
    autoplay
    onloadstart={(e) => captureVolume(e)}
    onvolumechange={(e) => captureVolume(e)}
    ontimeupdate={(e) => captureCurrentTime(e)}
    onplay={() => (playing = true)}
    onpause={() => (playing = false)}
  >
  </audio>
  <ToastMessage {message} />
  <DownloadProgress />
  <TopBar
    {getMusics}
    {allMusics}
    {selectedArtists}
    onArtistsChange={handleArtistsChange}
    {playing}
    {play}
    {pause}
  />
  <NavTabs activeTab={currentTab} onTabChange={handleTabChange} {sendMessage} {toggleModalSettingsIsVisible} />
  <ManagerMenu
    {managerMenuIsVisible}
    {WS}
    {sendMessage}
    {toggleModalAddMusicIsVisible}
    {toggleModalRemoveMusicIsVisible}
    {playlistSelected}
    {musics}
  />
  <section class="flex-1 min-h-0 overflow-hidden">
    {#if currentTab === 'all'}
      <AllSongsView
        {musics}
        {musicSelected}
        isPlaying={playing}
        {selectMusic}
        {toggleModalRemoveMusicIsVisible}
      />
    {:else if currentTab === 'playlists'}
      <PlaylistsView
        {playlists}
        {playlistSelected}
        {musics}
        {musicSelected}
        isPlaying={playing}
        {getMusics}
        {selectMusic}
        {toggleModalNewPlsIsVisible}
        {toggleModalDeletePlsIsVisible}
        {toggleModalAddMusicIsVisible}
        {toggleModalRemoveMusicIsVisible}
        onReorderPlaylists={handleReorderPlaylists}
      />
    {:else if currentTab === 'logs'}
      <LogsView />
    {/if}
  </section>
  <section class="relative mt-auto">
    <PlayerBar
      {playerCurrentTime}
      {playerTotalTime}
      {playerVolume}
      {updatePlayerCurrentTime}
      {updatePlayerVolume}
      {playing}
      {play}
      {pause}
      {playNextMusic}
      {playPreviusMusic}
      {musicSelected}
      {randomMode}
      {toggleRandomMode}
    />
  </section>
  <!-- <section >
    <div class="absolute bottom-1 left-10">
      <button class="text-lime-500 border-2 p-1 active:text-lime-300 rounded-full active:scale-105"
      onclick={() => toggleOnlineMenuIsVisible()}
      >
        <Icon icon="material-symbols:wifi-rounded" class="text-2xl" />
      </button>
    </div>
    {#if onlineMenuIsVisible}
    <div transition:slide={{axis: 'y'}}>
      {#if !$ONLINE}
      <p transition:slide={{axis: 'y'}} class="text-center text-zinc-500 font-extralight">
        Myusic funcionando en modo Offline
      </p>
      {/if}
      <div class="flex flex-wrap gap-2 justify-center">
        <button class="p-2 rounded-md text-lime-400 hover:bg-zinc-800"
        onclick={initWS}
        >
          Conectar WS
        </button>
        <button class="p-2 rounded-md text-lime-300 hover:bg-zinc-800"
        onclick={disconnectWS}
        >
          Desconectar WS
        </button>
  
      </div>
    </div>      
    {/if}
  </section> -->

  <ModalSettings 
    {modalSettingsIsVisible} 
    {toggleModalSettingsIsVisible}
    {setConfig}
    {initWS}
    {disconnectWS}
    {loadEruda}
    {erudaLoaded}
  />
  <ModalNewPls
    {modalNewPlsIsVisible}
    {toggleModalNewPlsIsVisible}
    {sendMessage}
  />
  {#if modalDeletePlsIsVisible}
    <ModalDeletePls
      {modalDeletePlsIsVisible}
      {toggleModalDeletePlsIsVisible}
      {sendMessage}
      {getPlaylists}
      {playlistToDelete}
    />
  {/if}
  {#if modalAddMusicIsVisible}
    <ModalAddMusic
      {modalAddMusicIsVisible}
      {toggleModalAddMusicIsVisible}
      {sendMessage}
      {getMusics}
      {getPlaylists}
      musicsOfPls={musics}
      {playlistSelected}
    />
  {/if}
  {#if modalRemoveMusicIsVisible}
    <ModalRemoveMusic
      {modalRemoveMusicIsVisible}
      {toggleModalRemoveMusicIsVisible}
      {sendMessage}
      {getMusics}
      {getPlaylists}
      musicsOfPls={musics}
      {playlistSelected}
    />
  {/if}

  <!-- Eruda floating button -->
  {#if erudaLoaded}
    <button
      class="fixed bottom-24 right-4 z-50 p-3 rounded-full transition-all duration-200 hover:scale-110 shadow-lg"
      style="background-color: {erudaVisible ? 'var(--error)' : 'var(--bg-tertiary)'}; color: {erudaVisible ? 'white' : 'var(--text-secondary)'};"
      onclick={toggleEruda}
      title={erudaVisible ? 'Cerrar Eruda' : 'Abrir Eruda'}
    >
      <Icon icon="lucide:bug" class="w-5 h-5" />
    </button>
  {/if}
</main>