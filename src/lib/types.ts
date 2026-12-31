export interface Profile {
  id: string;
  display_name: string;
  avatar_path: string | null;
  bio: string;
  created_at: string;
  username?: string;
  verified?: boolean;
  is_admin?: boolean;
  location?: string;
  organization?: string;
  occupation?: string;
  interests?: string[];
}

export interface Post {
  id: string;
  author_id: string;
  body: string;
  media_path: string | null;
  category: string;
  created_at: string;
  author: Profile;
  like_count: number;
  liked_by_me: boolean;
  hidden?: boolean;
}

/** French relative time, mirroring the live feed ("il y a 3 mois"). */
export function relativeTimeFr(iso: string): string {
  const then = new Date(iso).getTime();
  const diffSec = Math.max(0, Math.floor((Date.now() - then) / 1000));
  if (diffSec < 60) return "à l'instant";
  const min = Math.floor(diffSec / 60);
  if (min < 60) return `il y a ${min} minute${min > 1 ? 's' : ''}`;
  const hours = Math.floor(min / 60);
  if (hours < 24) return `il y a ${hours} heure${hours > 1 ? 's' : ''}`;
  const days = Math.floor(hours / 24);
  if (days < 30) return `il y a ${days} jour${days > 1 ? 's' : ''}`;
  const months = Math.floor(days / 30);
  if (months < 12) return `il y a ${months} mois`;
  const years = Math.floor(months / 12);
  return `il y a ${years} an${years > 1 ? 's' : ''}`;
}
