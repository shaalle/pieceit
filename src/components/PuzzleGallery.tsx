import { AnimatePresence, motion } from 'motion/react';
import { Play } from 'lucide-react';
import { useMemo, useState } from 'react';
import { ARTWORKS, CATEGORIES, artworkThumb, type Artwork, type Category } from '../lib/gallery';
import { SectionTitle } from './ui';

export default function PuzzleGallery({ onPick }: { onPick: (a: Artwork) => void }) {
  const [cat, setCat] = useState<Category | 'All'>('All');
  const items = useMemo(() => ARTWORKS.filter((a) => cat === 'All' || a.category === cat), [cat]);

  return (
    <section id="gallery" className="scroll-mt-6" aria-labelledby="gallery-title">
      <SectionTitle eyebrow="Gallery" title="Pick a picture, any picture" />
      <div className="no-scrollbar -mx-4 mb-5 flex gap-2 overflow-x-auto px-4" role="tablist" aria-label="Gallery categories">
        {(['All', ...CATEGORIES] as const).map((c) => (
          <button
            key={c}
            role="tab"
            aria-selected={cat === c}
            onClick={() => setCat(c)}
            className={`shrink-0 rounded-full px-4 py-2 text-sm font-semibold transition ${
              cat === c ? 'bg-ink text-white dark:bg-white dark:text-ink' : 'bg-white text-ink ring-1 ring-black/5 hover:bg-lavender dark:bg-night-card dark:text-zinc-200 dark:ring-white/10'
            }`}
          >
            {c}
          </button>
        ))}
      </div>
      <motion.ul layout className="grid grid-cols-2 gap-3 sm:grid-cols-3 sm:gap-4 lg:grid-cols-4">
        <AnimatePresence mode="popLayout">
          {items.map((a, i) => (
            <motion.li
              key={a.id}
              layout
              initial={{ opacity: 0, scale: 0.9 }}
              animate={{ opacity: 1, scale: 1, transition: { delay: i * 0.03 } }}
              exit={{ opacity: 0, scale: 0.9 }}
            >
              <button
                onClick={() => onPick(a)}
                className="group card relative block w-full overflow-hidden p-0 text-left transition hover:-translate-y-1 hover:shadow-lift"
                aria-label={`Play ${a.title} (${a.category})`}
              >
                <img src={artworkThumb(a)} alt="" className="aspect-square w-full object-cover transition duration-500 group-hover:scale-105" draggable={false} />
                <span className="absolute inset-x-0 bottom-0 flex items-end justify-between gap-2 bg-gradient-to-t from-black/70 to-transparent p-3 pt-10 text-white">
                  <span>
                    <span className="block text-[11px] font-semibold tracking-wide uppercase opacity-80">{a.category}</span>
                    <span className="block font-bold leading-tight">{a.title}</span>
                  </span>
                  <span className="grid size-9 shrink-0 translate-y-1 place-items-center rounded-full bg-white text-brand opacity-90 shadow transition group-hover:translate-y-0 group-hover:opacity-100">
                    <Play className="size-4 fill-current" aria-hidden />
                  </span>
                </span>
              </button>
            </motion.li>
          ))}
        </AnimatePresence>
      </motion.ul>
    </section>
  );
}
