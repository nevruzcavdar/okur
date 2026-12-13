import { ImageSource } from 'expo-image';

export interface CatAvatarOption {
  id: string;
  label: string;
  source: ImageSource;
}

export const CAT_AVATARS: CatAvatarOption[] = [
  { id: 'avatar:cat-1', label: 'Yakalı Kedi', source: require('../../assets/images/avatars/cat-1.png') },
  { id: 'avatar:cat-2', label: 'Diş Fırçalayan', source: require('../../assets/images/avatars/cat-2.png') },
  { id: 'avatar:cat-3', label: 'Oturan Kedi', source: require('../../assets/images/avatars/cat-3.png') },
  { id: 'avatar:cat-4', label: 'Allıklı Kedi', source: require('../../assets/images/avatars/cat-4.png') },
  { id: 'avatar:cat-5', label: 'Esneme Vakti', source: require('../../assets/images/avatars/cat-5.png') },
  { id: 'avatar:cat-6', label: 'Taçlı Kedi', source: require('../../assets/images/avatars/cat-6.png') },
  { id: 'avatar:cat-7', label: 'Yumak Gözler', source: require('../../assets/images/avatars/cat-7.png') },
  { id: 'avatar:cat-8', label: 'Sırtı Kabaran', source: require('../../assets/images/avatars/cat-8.png') },
  { id: 'avatar:cat-9', label: 'Kuyruklu Minik', source: require('../../assets/images/avatars/cat-9.png') },
  { id: 'avatar:cat-11', label: 'Şüpheci Bakış', source: require('../../assets/images/avatars/cat-11.png') },
  { id: 'avatar:cat-12', label: 'Meraklı Kedi', source: require('../../assets/images/avatars/cat-12.png') },
  { id: 'avatar:cat-13', label: 'Yukarı Bakan', source: require('../../assets/images/avatars/cat-13.png') },
];

const BY_ID = new Map(CAT_AVATARS.map((a) => [a.id, a.source]));

export function resolveAvatarSource(uri?: string): ImageSource | undefined {
  if (!uri) return undefined;
  const preset = BY_ID.get(uri);
  if (preset) return preset;
  return { uri };
}
