export type DemoMediaSource = {
  id: string;
  label: string;
  description: string;
  url: string;
};

export const DEMO_MEDIA_SOURCES: DemoMediaSource[] = [
  {
    id: 'bunny-video',
    label: 'MP4 Video',
    description: 'Big Buck Bunny sample video',
    url: 'https://www.w3schools.com/html/mov_bbb.mp4',
  },
  {
    id: 'city-audio',
    label: 'MP3 Audio',
    description: 'Sample MP3 audio track',
    url: 'https://www.soundhelix.com/examples/mp3/SoundHelix-Song-1.mp3',
  },
  {
    id: 'flower-video',
    label: 'MOV Video',
    description: 'QuickTime-compatible sample clip',
    url: 'https://filesamples.com/samples/video/mov/sample_640x360.mov',
  },
];
