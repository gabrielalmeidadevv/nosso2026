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
    vibe: "Emocionante • Casal",
    src: "/audio/romance-piano.mp3",
    filename: "romance-piano.mp3",
  },
  {
    id: "familia",
    label: "Acústico Caloroso",
    vibe: "Suave • Família",
    src: "/audio/familia-calorosa.mp3",
    filename: "familia-calorosa.mp3",
  },
  {
    id: "amizade",
    label: "Vibe Alegre",
    vibe: "Leve • Amigos",
    src: "/audio/amizade-alegre.mp3",
    filename: "amizade-alegre.mp3",
  },
  {
    id: "virada",
    label: "Tropical House",
    vibe: "Animada • Virada",
    src: "/audio/recap-beat.mp3",
    filename: "recap-beat.mp3",
  },
];

export function getMusicTrack(id?: string): MusicTrackOption {
  return MUSIC_TRACKS.find((t) => t.id === id) || MUSIC_TRACKS[0];
}
