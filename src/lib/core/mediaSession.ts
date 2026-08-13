import { addPluginListener, invoke, isTauri, type PluginListener } from "@tauri-apps/api/core";

export interface MediaState {
	[key: string]: unknown;
	title?: string;
	artist?: string;
	album?: string;
	artworkUrl?: string;
	duration?: number;
	position?: number;
	playbackSpeed?: number;
	isPlaying?: boolean;
	canPrev?: boolean;
	canNext?: boolean;
	canSeek?: boolean;
}

export type MediaAction = "play" | "pause" | "stop" | "next" | "previous" | "seek";

export interface MediaActionEvent {
	action: MediaAction;
	seekPosition?: number;
}

export interface TimelineUpdate {
	[key: string]: unknown;
	position?: number;
	duration?: number;
	playbackSpeed?: number;
}

export function isMobileMediaSessionSupported(): boolean {
	return (
		typeof navigator !== "undefined" &&
		isTauri() &&
		/android/i.test(navigator.userAgent)
	);
}

export function updateState(state: MediaState): Promise<void> {
	return invoke("plugin:media-session|update_state", state);
}

export function updateTimeline(timeline: TimelineUpdate): Promise<void> {
	return invoke("plugin:media-session|update_timeline", timeline);
}

export function clearMediaSession(): Promise<void> {
	return invoke("plugin:media-session|clear");
}

export function onMediaAction(
	handler: (event: MediaActionEvent) => void,
): Promise<PluginListener> {
	return addPluginListener<MediaActionEvent>("media-session", "media_action", handler);
}
