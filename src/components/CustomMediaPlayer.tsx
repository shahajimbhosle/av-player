import React, {useEffect, useMemo, useRef, useState} from 'react';
import {
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
} from 'react-native';

import {DEMO_MEDIA_SOURCES} from '../constants/mediaSources';
import {MediaSlider} from './MediaSlider';
import {
  NativeCustomMediaPlayerCommands,
  NativeCustomMediaPlayerHandle,
  NativeCustomMediaPlayerView,
  PlaybackStateEvent,
} from '../native/NativeCustomMediaPlayerView';

const RATE_OPTIONS = [0.75, 1, 1.25, 1.5, 2];

const INITIAL_STATE: PlaybackStateEvent = {
  currentTime: 0,
  duration: 0,
  bufferedTime: 0,
  isPlaying: false,
  isBuffering: false,
  isPrepared: false,
  isMuted: false,
  isLooping: false,
  volume: 1,
  rate: 1,
  hasVideoTrack: true,
  playbackState: 'idle',
};

function formatDuration(totalSeconds: number) {
  if (!Number.isFinite(totalSeconds) || totalSeconds < 0) {
    return '00:00';
  }

  const hours = Math.floor(totalSeconds / 3600);
  const minutes = Math.floor((totalSeconds % 3600) / 60);
  const seconds = Math.floor(totalSeconds % 60);

  if (hours > 0) {
    return [hours, minutes, seconds]
      .map((part, index) => (index === 0 ? String(part) : String(part).padStart(2, '0')))
      .join(':');
  }

  return [minutes, seconds].map(part => String(part).padStart(2, '0')).join(':');
}

export function CustomMediaPlayer() {
  const playerRef = useRef<NativeCustomMediaPlayerHandle>(null);
  const [selectedSourceId, setSelectedSourceId] = useState(DEMO_MEDIA_SOURCES[0].id);
  const [urlInput, setUrlInput] = useState(DEMO_MEDIA_SOURCES[0].url);
  const [playback, setPlayback] = useState<PlaybackStateEvent>(INITIAL_STATE);
  const [resizeMode, setResizeMode] = useState<'contain' | 'cover' | 'stretch'>(
    'contain',
  );
  const [isExpanded, setIsExpanded] = useState(false);

  const selectedSource = useMemo(
    () => DEMO_MEDIA_SOURCES.find(item => item.id === selectedSourceId) ?? DEMO_MEDIA_SOURCES[0],
    [selectedSourceId],
  );

  useEffect(() => {
    NativeCustomMediaPlayerCommands.load(playerRef, {
      url: selectedSource.url,
      autoPlay: true,
      isMuted: playback.isMuted,
      isLooping: playback.isLooping,
      volume: playback.volume,
      rate: playback.rate,
    });
    setUrlInput(selectedSource.url);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [selectedSource]);

  const onPlaybackStateChange = ({
    nativeEvent,
  }: {
    nativeEvent: PlaybackStateEvent;
  }) => {
    setPlayback(previousState => ({
      ...previousState,
      ...nativeEvent,
    }));
  };

  const loadManualUrl = () => {
    if (!urlInput.trim()) {
      return;
    }

    setSelectedSourceId('');
    NativeCustomMediaPlayerCommands.load(playerRef, {
      url: urlInput.trim(),
      autoPlay: true,
      isMuted: playback.isMuted,
      isLooping: playback.isLooping,
      volume: playback.volume,
      rate: playback.rate,
    });
  };

  const togglePlayback = () => {
    if (playback.isPlaying) {
      NativeCustomMediaPlayerCommands.pause(playerRef);
    } else {
      NativeCustomMediaPlayerCommands.play(playerRef);
    }
  };

  const seekBySeconds = (deltaSeconds: number) => {
    const currentPositionMs = Math.max(0, playback.currentTime * 1000);
    const nextPositionMs = Math.max(0, currentPositionMs + deltaSeconds * 1000);
    NativeCustomMediaPlayerCommands.seekTo(playerRef, nextPositionMs);
  };

  const toggleMuted = () => {
    NativeCustomMediaPlayerCommands.setMuted(playerRef, !playback.isMuted);
  };

  const toggleLoop = () => {
    NativeCustomMediaPlayerCommands.setLooping(playerRef, !playback.isLooping);
  };

  const playerAspectStyle = playback.hasVideoTrack
    ? isExpanded
      ? styles.expandedPlayer
      : styles.videoPlayer
    : styles.audioPlayer;

  return (
    <ScrollView contentContainerStyle={styles.content} showsVerticalScrollIndicator={false}>
      <View style={styles.card}>
        <View style={[styles.playerShell, playerAspectStyle]}>
          <NativeCustomMediaPlayerView
            ref={playerRef}
            style={StyleSheet.absoluteFill}
            resizeMode={resizeMode}
            onPlaybackStateChange={onPlaybackStateChange}
          />

          <View style={styles.overlayBadge}>
            <Text style={styles.overlayBadgeText}>
              {playback.hasVideoTrack ? 'VIDEO' : 'AUDIO'}
            </Text>
          </View>

          <View style={styles.overlayStatus}>
            <Text style={styles.overlayStatusText}>
              {playback.error
                ? 'Playback error'
                : playback.isBuffering
                  ? 'Buffering…'
                  : playback.playbackState.toUpperCase()}
            </Text>
          </View>
        </View>

        <MediaSlider
          label="Timeline"
          minimumValue={0}
          maximumValue={Math.max(playback.duration, 1)}
          value={Math.min(playback.currentTime, Math.max(playback.duration, 1))}
          leftValueLabel={formatDuration(playback.currentTime)}
          rightValueLabel={formatDuration(playback.duration)}
          onSlidingComplete={nextValue => {
            NativeCustomMediaPlayerCommands.seekTo(playerRef, nextValue * 1000);
          }}
        />

        <View style={styles.controlsRow}>
          <ControlButton label="-10s" onPress={() => seekBySeconds(-10)} />
          <PrimaryControlButton
            label={playback.isPlaying ? 'Pause' : 'Play'}
            onPress={togglePlayback}
          />
          <ControlButton label="+10s" onPress={() => seekBySeconds(10)} />
          <ControlButton
            label={playback.isMuted ? 'Unmute' : 'Mute'}
            onPress={toggleMuted}
          />
          <ControlButton
            label={playback.isLooping ? 'Looping' : 'Loop'}
            onPress={toggleLoop}
            isActive={playback.isLooping}
          />
        </View>

        <View style={styles.controlsRow}>
          <ControlButton
            label={isExpanded ? 'Minimize' : 'Expand'}
            onPress={() => setIsExpanded(value => !value)}
            isActive={isExpanded}
          />
          <ControlButton
            label="Contain"
            onPress={() => setResizeMode('contain')}
            isActive={resizeMode === 'contain'}
          />
          <ControlButton
            label="Cover"
            onPress={() => setResizeMode('cover')}
            isActive={resizeMode === 'cover'}
          />
          <ControlButton
            label="Stretch"
            onPress={() => setResizeMode('stretch')}
            isActive={resizeMode === 'stretch'}
          />
        </View>

        <MediaSlider
          label="Volume"
          minimumValue={0}
          maximumValue={1}
          value={playback.volume}
          leftValueLabel={`${Math.round(playback.volume * 100)}%`}
          rightValueLabel={playback.isMuted ? 'Muted' : 'Live'}
          onSlidingComplete={nextValue => {
            NativeCustomMediaPlayerCommands.setVolume(playerRef, nextValue);
          }}
          tintColor="#f59e0b"
          trackColor="#374151"
        />

        <View style={styles.rateSection}>
          <Text style={styles.sectionLabel}>Speed</Text>
          <View style={styles.rateRow}>
            {RATE_OPTIONS.map(option => (
              <ControlButton
                key={option}
                label={`${option}x`}
                onPress={() => NativeCustomMediaPlayerCommands.setRate(playerRef, option)}
                isActive={Math.abs(playback.rate - option) < 0.01}
              />
            ))}
          </View>
        </View>

        <View style={styles.statusGrid}>
          <StatusItem label="Current" value={formatDuration(playback.currentTime)} />
          <StatusItem label="Duration" value={formatDuration(playback.duration)} />
          <StatusItem
            label="Buffered"
            value={formatDuration(playback.bufferedTime)}
          />
          <StatusItem label="Volume" value={`${Math.round(playback.volume * 100)}%`} />
          <StatusItem label="Rate" value={`${playback.rate.toFixed(2)}x`} />
          <StatusItem label="State" value={playback.playbackState} />
        </View>

        {playback.error ? (
          <Text style={styles.errorText}>{playback.error}</Text>
        ) : null}
      </View>

      <View style={styles.card}>
        <Text style={styles.sectionLabel}>Quick demo sources</Text>
        <Text style={styles.helperText}>
          These are sample URLs. You can also paste your own remote or local
          `file://` media URL below.
        </Text>
        <View style={styles.sourceList}>
          {DEMO_MEDIA_SOURCES.map(source => (
            <Pressable
              key={source.id}
              style={[
                styles.sourceChip,
                selectedSourceId === source.id && styles.sourceChipActive,
              ]}
              onPress={() => setSelectedSourceId(source.id)}>
              <Text
                style={[
                  styles.sourceChipTitle,
                  selectedSourceId === source.id && styles.sourceChipTitleActive,
                ]}>
                {source.label}
              </Text>
              <Text style={styles.sourceChipSubtitle}>{source.description}</Text>
            </Pressable>
          ))}
        </View>

        <Text style={styles.sectionLabel}>Load custom source</Text>
        <TextInput
          value={urlInput}
          onChangeText={setUrlInput}
          placeholder="https://example.com/media.mp4 or file:///..."
          placeholderTextColor="#94a3b8"
          style={styles.input}
          autoCapitalize="none"
          autoCorrect={false}
        />
        <PrimaryControlButton label="Load URL" onPress={loadManualUrl} />
      </View>
    </ScrollView>
  );
}

function ControlButton({
  label,
  onPress,
  isActive,
}: {
  label: string;
  onPress: () => void;
  isActive?: boolean;
}) {
  return (
    <Pressable
      onPress={onPress}
      style={[styles.controlButton, isActive && styles.controlButtonActive]}>
      <Text style={[styles.controlButtonText, isActive && styles.controlButtonTextActive]}>
        {label}
      </Text>
    </Pressable>
  );
}

function PrimaryControlButton({
  label,
  onPress,
}: {
  label: string;
  onPress: () => void;
}) {
  return (
    <Pressable onPress={onPress} style={styles.primaryButton}>
      <Text style={styles.primaryButtonText}>{label}</Text>
    </Pressable>
  );
}

function StatusItem({label, value}: {label: string; value: string}) {
  return (
    <View style={styles.statusItem}>
      <Text style={styles.statusItemLabel}>{label}</Text>
      <Text style={styles.statusItemValue}>{value}</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  content: {
    gap: 16,
    paddingBottom: 24,
  },
  card: {
    backgroundColor: '#111827',
    borderRadius: 24,
    padding: 16,
    gap: 16,
  },
  playerShell: {
    overflow: 'hidden',
    backgroundColor: '#020617',
    borderRadius: 20,
    position: 'relative',
  },
  videoPlayer: {
    aspectRatio: 16 / 9,
  },
  expandedPlayer: {
    minHeight: 360,
  },
  audioPlayer: {
    minHeight: 180,
  },
  overlayBadge: {
    position: 'absolute',
    top: 12,
    left: 12,
    backgroundColor: 'rgba(15, 23, 42, 0.8)',
    borderRadius: 999,
    paddingHorizontal: 10,
    paddingVertical: 6,
  },
  overlayBadgeText: {
    color: '#e5e7eb',
    fontSize: 12,
    fontWeight: '800',
    letterSpacing: 0.8,
  },
  overlayStatus: {
    position: 'absolute',
    right: 12,
    bottom: 12,
    backgroundColor: 'rgba(15, 23, 42, 0.8)',
    borderRadius: 999,
    paddingHorizontal: 10,
    paddingVertical: 6,
  },
  overlayStatusText: {
    color: '#f8fafc',
    fontSize: 12,
    fontWeight: '700',
  },
  controlsRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
  },
  controlButton: {
    paddingHorizontal: 14,
    paddingVertical: 10,
    borderRadius: 14,
    backgroundColor: '#1f2937',
  },
  controlButtonActive: {
    backgroundColor: '#1d4ed8',
  },
  controlButtonText: {
    color: '#e5e7eb',
    fontWeight: '700',
  },
  controlButtonTextActive: {
    color: '#eff6ff',
  },
  primaryButton: {
    paddingHorizontal: 18,
    paddingVertical: 14,
    borderRadius: 16,
    alignItems: 'center',
    backgroundColor: '#2563eb',
  },
  primaryButtonText: {
    color: '#eff6ff',
    fontSize: 15,
    fontWeight: '800',
  },
  rateSection: {
    gap: 10,
  },
  rateRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
  },
  sectionLabel: {
    color: '#f8fafc',
    fontWeight: '800',
    fontSize: 15,
  },
  helperText: {
    color: '#cbd5e1',
    lineHeight: 20,
  },
  sourceList: {
    gap: 10,
  },
  sourceChip: {
    backgroundColor: '#1f2937',
    borderRadius: 18,
    paddingHorizontal: 14,
    paddingVertical: 12,
    gap: 4,
  },
  sourceChipActive: {
    backgroundColor: '#1d4ed8',
  },
  sourceChipTitle: {
    color: '#f8fafc',
    fontWeight: '800',
    fontSize: 14,
  },
  sourceChipTitleActive: {
    color: '#eff6ff',
  },
  sourceChipSubtitle: {
    color: '#cbd5e1',
    fontSize: 12,
  },
  input: {
    borderRadius: 16,
    borderWidth: 1,
    borderColor: '#334155',
    paddingHorizontal: 14,
    paddingVertical: 14,
    color: '#f8fafc',
    backgroundColor: '#0f172a',
  },
  statusGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 10,
  },
  statusItem: {
    minWidth: 96,
    backgroundColor: '#0f172a',
    borderRadius: 16,
    paddingHorizontal: 12,
    paddingVertical: 10,
    gap: 4,
  },
  statusItemLabel: {
    color: '#94a3b8',
    fontSize: 11,
    textTransform: 'uppercase',
    fontWeight: '700',
  },
  statusItemValue: {
    color: '#f8fafc',
    fontWeight: '800',
  },
  errorText: {
    color: '#fda4af',
    lineHeight: 20,
  },
});
