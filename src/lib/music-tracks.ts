export interface MusicTrackOption {
  id: string;
  label: string;
  vibe: string;
  src: string;
  filename: string;
}

export const MUSIC_TRACKS: MusicTrackOption[] = [
  {
    id: "romance",
    label: "Piano Romântico",
    vibe: "Emocionante e suave",
    src: "/audio/romance-piano.mp3",
    filename: "romance-piano.mp3",
  },
  {
    id: "amizade",
    label: "Vibe Alegre",
    vibe: "Leve e feliz",
    src: "/audio/amizade-alegre.mp3",
    filename: "amizade-alegre.mp3",
  },
  {
    id: "virada",
    label: "Tropical House",
    vibe: "Animada de virada",
    src: "/audio/recap-beat.mp3",
    filename: "recap-beat.mp3",
  },
];

export function getMusicTrack(id?: string): MusicTrackOption {
  return MUSIC_TRACKS.find((t) => t.id === id) || MUSIC_TRACKS[0];
}
