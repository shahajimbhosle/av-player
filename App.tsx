import React from 'react';
import {
  StatusBar,
  StyleSheet,
  Text,
  useColorScheme,
  View,
} from 'react-native';
import {SafeAreaProvider, SafeAreaView} from 'react-native-safe-area-context';

import {CustomMediaPlayer} from './src/components/CustomMediaPlayer';

function App(): React.JSX.Element {
  const isDarkMode = useColorScheme() === 'dark';

  return (
    <SafeAreaProvider>
      <StatusBar barStyle={isDarkMode ? 'light-content' : 'dark-content'} />
      <SafeAreaView
        style={[styles.safeArea, isDarkMode ? styles.dark : styles.light]}>
        <View style={styles.container}>
          <Text style={[styles.title, isDarkMode && styles.titleDark]}>
            Custom React Native AV Player
          </Text>
          <Text style={[styles.subtitle, isDarkMode && styles.subtitleDark]}>
            Native playback engine with React Native controls and no third-party
            player package.
          </Text>
          <CustomMediaPlayer />
        </View>
      </SafeAreaView>
    </SafeAreaProvider>
  );
}

const styles = StyleSheet.create({
  safeArea: {
    flex: 1,
  },
  light: {
    backgroundColor: '#f4f7fb',
  },
  dark: {
    backgroundColor: '#0b1220',
  },
  container: {
    flex: 1,
    paddingHorizontal: 16,
    paddingTop: 8,
    paddingBottom: 16,
    gap: 16,
  },
  title: {
    fontSize: 28,
    fontWeight: '800',
    color: '#111827',
  },
  titleDark: {
    color: '#f9fafb',
  },
  subtitle: {
    fontSize: 14,
    lineHeight: 20,
    color: '#4b5563',
  },
  subtitleDark: {
    color: '#cbd5e1',
  },
});

export default App;
