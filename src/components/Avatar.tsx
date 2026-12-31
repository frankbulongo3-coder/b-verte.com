import { useState } from 'react';
import { PiCheckCircle } from 'react-icons/pi';
import { mediaUrl } from '../lib/supabase';
import type { Profile } from '../lib/types';
import { useLang } from '../lib/i18n';

export default function Avatar({
  profile,
  size = 40,
  showVerified = true,
}: {
  profile: Profile;
  size?: number;
  showVerified?: boolean;
}) {
  const { t } = useLang();
  const [broken, setBroken] = useState(false);
  const src = mediaUrl(profile.avatar_path);
  const initial = (profile.display_name?.trim()?.[0] || '?').toUpperCase();
  const dim = { width: size, height: size };

  return (
    <span className="relative inline-flex shrink-0" style={dim}>
      {src && !broken ? (
        <img
          src={src}
          alt={profile.display_name}
          style={dim}
          onError={() => setBroken(true)}
          className="rounded-full object-cover bg-brand-50"
        />
      ) : (
        <span
          style={{ ...dim, fontSize: size * 0.42 }}
          className="rounded-full bg-gradient-to-br from-brand-600 to-brand-800 text-white font-display font-bold flex items-center justify-center select-none"
          aria-label={profile.display_name}
          role="img"
        >
          {initial}
        </span>
      )}
      {showVerified && profile.verified && (
        <PiCheckCircle
          size={Math.max(12, Math.round(size * 0.36))}
          className="absolute -bottom-0.5 -right-0.5 text-brand-600 bg-white rounded-full"
          aria-label={t.common.verifiedAccount}
        />
      )}
    </span>
  );
}
