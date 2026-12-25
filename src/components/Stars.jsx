import { STARS_PER_LEVEL } from '../game/stars';

const PATH = 'M12 2l2.9 6.6 7.1.7-5.4 4.8 1.6 7L12 17.400l-6.200 3.700 1.600-7L2 9.300l7.100-.7z';

/** Kazanılan yıldızlar sarı, kalanlar boş. */
export default function Stars({ count }) {
  return (
    <span role="img" aria-label={`${count} / ${STARS_PER_LEVEL} yıldız`} className="inline-flex gap-0.5 align-middle">
      {Array.from({ length: STARS_PER_LEVEL }, (_, i) => (
        <svg key={i} viewBox="0 0 24 24" className={`w-5 h-5 stroke-pencil ${i < count ? 'fill-marker' : 'fill-sheet'}`} strokeWidth="1.8" strokeLinejoin="round">
          <path d={PATH} />
        </svg>
      ))}
    </span>
  );
}
