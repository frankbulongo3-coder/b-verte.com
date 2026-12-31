import type { CSSProperties } from 'react';

/**
 * Renders an icon from /public/flaticon.
 *
 * The colourful icons are used as-is. The monochrome ones (which are plain
 * black PNGs on transparency) are painted with `tint` through a CSS mask so
 * the palette can be controlled with the rest of the page. Sources and
 * required credits live in CREDITS.md / public/flaticon-credits.html.
 */
const COLORFUL = new Set(['shield', 'warning', 'crown', 'verify', 'heart']);

export default function FlaticonIcon({
  name,
  size = 24,
  className = '',
  tint,
}: {
  name: string;
  size?: number;
  className?: string;
  tint?: string;
}) {
  const src = `/flaticon/${name}.png`;

  if (COLORFUL.has(name) && !tint) {
    return (
      <img
        src={src}
        width={size}
        height={size}
        alt=""
        aria-hidden
        className={`inline-block shrink-0 ${className}`}
        style={{ width: size, height: size }}
      />
    );
  }

  const mask: CSSProperties = {
    width: size,
    height: size,
    backgroundColor: tint ?? 'currentColor',
    WebkitMaskImage: `url(${src})`,
    maskImage: `url(${src})`,
    WebkitMaskRepeat: 'no-repeat',
    maskRepeat: 'no-repeat',
    WebkitMaskPosition: 'center',
    maskPosition: 'center',
    WebkitMaskSize: 'contain',
    maskSize: 'contain',
  };

  return <span aria-hidden className={`inline-block shrink-0 ${className}`} style={mask} />;
}
