/**
 * @format
 */

import React from 'react';
import ReactTestRenderer from 'react-test-renderer';

import App from '../App';

jest.mock('../src/native/NativeCustomMediaPlayerView', () => {
  const ReactMock = require('react');
  const {View} = require('react-native');

  return {
    NativeCustomMediaPlayerView: ReactMock.forwardRef((props: object, ref: object) => (
      <View ref={ref} {...props} />
    )),
    NativeCustomMediaPlayerCommands: {
      load: jest.fn(),
      play: jest.fn(),
      pause: jest.fn(),
      seekTo: jest.fn(),
      setMuted: jest.fn(),
      setVolume: jest.fn(),
      setRate: jest.fn(),
      setLooping: jest.fn(),
    },
  };
});

test('renders correctly', async () => {
  await ReactTestRenderer.act(() => {
    ReactTestRenderer.create(<App />);
  });
});
