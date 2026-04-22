import React, {useCallback, useMemo, useRef, useState} from 'react';
import {
  GestureResponderEvent,
  LayoutChangeEvent,
  PanResponder,
  StyleSheet,
  Text,
  View,
} from 'react-native';

type MediaSliderProps = {
  label: string;
  minimumValue?: number;
  maximumValue: number;
  value: number;
  leftValueLabel?: string;
  rightValueLabel?: string;
  onSlidingComplete: (value: number) => void;
  tintColor?: string;
  trackColor?: string;
};

export function MediaSlider({
  label,
  minimumValue = 0,
  maximumValue,
  value,
  leftValueLabel,
  rightValueLabel,
  onSlidingComplete,
  tintColor = '#60a5fa',
  trackColor = '#1f2937',
}: MediaSliderProps) {
  const [trackWidth, setTrackWidth] = useState(0);
  const [dragValue, setDragValue] = useState<number | null>(null);
  const valueRef = useRef(value);
  valueRef.current = value;

  const clampedValue = useMemo(() => {
    const nextValue = dragValue ?? value;
    return Math.min(Math.max(nextValue, minimumValue), maximumValue);
  }, [dragValue, maximumValue, minimumValue, value]);

  const getValueFromPosition = useCallback(
    (locationX: number) => {
      if (trackWidth <= 0) {
        return clampedValue;
      }

      const ratio = Math.min(Math.max(locationX / trackWidth, 0), 1);
      return minimumValue + ratio * (maximumValue - minimumValue);
    },
    [clampedValue, maximumValue, minimumValue, trackWidth],
  );

  const finishGesture = useCallback(
    (locationX: number) => {
      const nextValue = getValueFromPosition(locationX);
      setDragValue(null);
      onSlidingComplete(nextValue);
    },
    [getValueFromPosition, onSlidingComplete],
  );

  const panResponder = useMemo(
    () =>
      PanResponder.create({
        onStartShouldSetPanResponder: () => true,
        onMoveShouldSetPanResponder: () => true,
        onPanResponderGrant: (event: GestureResponderEvent) => {
          setDragValue(getValueFromPosition(event.nativeEvent.locationX));
        },
        onPanResponderMove: (event: GestureResponderEvent) => {
          setDragValue(getValueFromPosition(event.nativeEvent.locationX));
        },
        onPanResponderRelease: (event: GestureResponderEvent) => {
          finishGesture(event.nativeEvent.locationX);
        },
        onPanResponderTerminate: (event: GestureResponderEvent) => {
          finishGesture(event.nativeEvent.locationX);
        },
      }),
    [finishGesture, getValueFromPosition],
  );

  const onLayout = useCallback((event: LayoutChangeEvent) => {
    setTrackWidth(event.nativeEvent.layout.width);
  }, []);

  const progressRatio =
    maximumValue <= minimumValue
      ? 0
      : (clampedValue - minimumValue) / (maximumValue - minimumValue);

  return (
    <View style={styles.container}>
      <View style={styles.header}>
        <Text style={styles.label}>{label}</Text>
        <View style={styles.values}>
          {leftValueLabel ? (
            <Text style={styles.valueText}>{leftValueLabel}</Text>
          ) : null}
          {rightValueLabel ? (
            <Text style={styles.valueText}>{rightValueLabel}</Text>
          ) : null}
        </View>
      </View>

      <View
        style={[styles.track, {backgroundColor: trackColor}]}
        onLayout={onLayout}
        {...panResponder.panHandlers}>
        <View
          style={[
            styles.progress,
            {
              backgroundColor: tintColor,
              width: `${Math.max(0, Math.min(progressRatio, 1)) * 100}%`,
            },
          ]}
        />
        <View
          style={[
            styles.thumb,
            {
              backgroundColor: tintColor,
              left: `${Math.max(0, Math.min(progressRatio, 1)) * 100}%`,
            },
          ]}
        />
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    gap: 8,
  },
  header: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    gap: 12,
  },
  label: {
    fontSize: 13,
    fontWeight: '700',
    color: '#e5e7eb',
  },
  values: {
    flexDirection: 'row',
    gap: 12,
  },
  valueText: {
    fontSize: 12,
    color: '#cbd5e1',
  },
  track: {
    height: 30,
    borderRadius: 999,
    justifyContent: 'center',
    overflow: 'visible',
  },
  progress: {
    height: 6,
    borderRadius: 999,
    marginHorizontal: 0,
  },
  thumb: {
    position: 'absolute',
    width: 18,
    height: 18,
    borderRadius: 9,
    marginLeft: -9,
    top: 6,
    borderWidth: 2,
    borderColor: '#e5e7eb',
  },
});
