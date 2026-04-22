import React from 'react';
import {
  findNodeHandle,
  Platform,
  requireNativeComponent,
  UIManager,
  ViewProps,
} from 'react-native';

export type PlaybackStateEvent = {
  currentTime: number;
  duration: number;
  bufferedTime: number;
  isPlaying: boolean;
  isBuffering: boolean;
  isPrepared: boolean;
  isMuted: boolean;
  isLooping: boolean;
  volume: number;
  rate: number;
  hasVideoTrack: boolean;
  playbackState: string;
  error?: string;
};

export type PlayerSource = {
  url: string;
  autoPlay?: boolean;
  isMuted?: boolean;
  isLooping?: boolean;
  volume?: number;
  rate?: number;
};

export type NativeCustomMediaPlayerViewProps = ViewProps & {
  resizeMode?: 'contain' | 'cover' | 'stretch';
  onPlaybackStateChange?: (event: {nativeEvent: PlaybackStateEvent}) => void;
};

export type NativeCustomMediaPlayerHandle = React.ElementRef<
  typeof NativeCustomMediaPlayerView
>;

const COMPONENT_NAME = 'CustomMediaPlayerView';

export const NativeCustomMediaPlayerView =
  requireNativeComponent<NativeCustomMediaPlayerViewProps>(COMPONENT_NAME);

function getCommand(commandName: string) {
  const config = UIManager.getViewManagerConfig(COMPONENT_NAME);
  return config?.Commands?.[commandName] ?? commandName;
}

function dispatchCommand(
  ref: React.RefObject<NativeCustomMediaPlayerHandle | null>,
  commandName: string,
  args: Array<string | number | boolean | object>,
) {
  const reactTag = findNodeHandle(ref.current);
  if (!reactTag) {
    return;
  }

  UIManager.dispatchViewManagerCommand(reactTag, getCommand(commandName), args);
}

export const NativeCustomMediaPlayerCommands = {
  load: (
    ref: React.RefObject<NativeCustomMediaPlayerHandle | null>,
    source: PlayerSource,
  ) => {
    dispatchCommand(ref, 'load', [source]);
  },
  play: (ref: React.RefObject<NativeCustomMediaPlayerHandle | null>) => {
    dispatchCommand(ref, 'play', []);
  },
  pause: (ref: React.RefObject<NativeCustomMediaPlayerHandle | null>) => {
    dispatchCommand(ref, 'pause', []);
  },
  seekTo: (
    ref: React.RefObject<NativeCustomMediaPlayerHandle | null>,
    positionMs: number,
  ) => {
    dispatchCommand(ref, 'seekTo', [Math.max(0, Math.round(positionMs))]);
  },
  setMuted: (
    ref: React.RefObject<NativeCustomMediaPlayerHandle | null>,
    muted: boolean,
  ) => {
    dispatchCommand(ref, 'setMuted', [muted]);
  },
  setVolume: (
    ref: React.RefObject<NativeCustomMediaPlayerHandle | null>,
    volume: number,
  ) => {
    dispatchCommand(ref, 'setVolume', [Math.max(0, Math.min(volume, 1))]);
  },
  setRate: (
    ref: React.RefObject<NativeCustomMediaPlayerHandle | null>,
    rate: number,
  ) => {
    const normalizedRate = Platform.OS === 'android' ? Math.max(0.5, rate) : rate;
    dispatchCommand(ref, 'setRate', [normalizedRate]);
  },
  setLooping: (
    ref: React.RefObject<NativeCustomMediaPlayerHandle | null>,
    looping: boolean,
  ) => {
    dispatchCommand(ref, 'setLooping', [looping]);
  },
};
