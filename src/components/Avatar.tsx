import { useState } from 'react';
import { mediaUrl } from '../lib/supabase';
import type { Profile } from '../lib/types';

export default function Avatar({ profile, size = 40 }: { profile: Profile; size?: number }) {
  const [broken, setBroken] = useState(false);
  const src = mediaUrl(profile.avatar_path);
  const initial = (profile.display_name?.trim()?.[0] || '?').toUpperCase();
  const dim = { width: size, height: size };

  if (src && !broken) {
    return (
      <img
        src={src}
        alt={profile.display_name}
        style={dim}
        onError={() => setBroken(true)}
        className="rounded-full object-cover bg-green-100 shrink-0"
      />
    );
  }
  // Initial-letter fallback — also used when the avatar object is missing
  // in Storage (the live site shows a broken "Object not found" image there).
  return (
    <div
      style={{ ...dim, fontSize: size * 0.42 }}
      className="rounded-full bg-green-600 text-white font-semibold flex items-center justify-center shrink-0 select-none"
      aria-label={profile.display_name}
      role="img"
    >
      {initial}
    </div>
  );
}
