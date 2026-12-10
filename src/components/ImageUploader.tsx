import { motion } from 'motion/react';
import { ImagePlus, Images, UploadCloud } from 'lucide-react';
import { useEffect, useRef, useState } from 'react';
import { ACCEPTED_TYPES, validateFile } from '../lib/image';

export default function ImageUploader({ onFile, error }: { onFile: (f: File) => void; error: string | null }) {
  const input = useRef<HTMLInputElement>(null);
  const [over, setOver] = useState(false);
  const [localError, setLocalError] = useState<string | null>(null);
  const shown = localError ?? error;

  const handle = (files: FileList | null | undefined) => {
    const f = files?.[0];
    if (!f) return;
    const err = validateFile(f);
    setLocalError(err);
    if (!err) onFile(f);
  };

  // Paste an image from the clipboard anywhere on the home screen.
  useEffect(() => {
    const onPaste = (e: ClipboardEvent) => {
      const item = Array.from(e.clipboardData?.items ?? []).find((i) => i.type.startsWith('image/'));
      const f = item?.getAsFile();
      if (f) {
        const err = validateFile(f);
        setLocalError(err);
        if (!err) onFile(f);
      }
    };
    window.addEventListener('paste', onPaste);
    return () => window.removeEventListener('paste', onPaste);
  }, [onFile]);

  return (
    <div>
      <motion.div
        onDragOver={(e) => {
          e.preventDefault();
          setOver(true);
        }}
        onDragLeave={() => setOver(false)}
        onDrop={(e) => {
          e.preventDefault();
          setOver(false);
          handle(e.dataTransfer.files);
        }}
        animate={{ scale: over ? 1.02 : 1 }}
        className={`relative flex flex-col items-center gap-4 rounded-3xl border-2 border-dashed px-5 py-7 text-center transition-colors sm:py-9 ${
          over
            ? 'border-brand bg-lavender/80 dark:bg-violet-500/20'
            : 'border-violet-300 bg-white/70 dark:border-violet-500/40 dark:bg-night-card/70'
        }`}
      >
        <span className="grid size-14 place-items-center rounded-2xl bg-lavender text-brand dark:bg-violet-500/20 dark:text-violet-300">
          <UploadCloud className="size-7" aria-hidden />
        </span>
        <div>
          <p className="text-lg font-bold">{over ? 'Drop it like it’s hot!' : 'Drag & drop a photo here'}</p>
          <p className="text-muted-c text-sm">JPEG, PNG or WebP · up to 20 MB · or paste from clipboard</p>
        </div>
        <div className="flex flex-wrap justify-center gap-3">
          <button className="btn-primary" onClick={() => input.current?.click()}>
            <ImagePlus className="size-5" aria-hidden /> Choose from gallery
          </button>
          <a href="#gallery" className="btn-secondary">
            <Images className="size-5" aria-hidden /> Built-in pictures
          </a>
        </div>
        <input
          ref={input}
          type="file"
          accept={ACCEPTED_TYPES.join(',')}
          className="sr-only"
          tabIndex={-1}
          aria-label="Upload an image"
          onChange={(e) => {
            handle(e.target.files);
            e.target.value = '';
          }}
        />
      </motion.div>
      {shown && (
        <p role="alert" className="mt-3 rounded-2xl bg-red-50 px-4 py-2.5 text-sm font-medium text-red-700 dark:bg-red-500/10 dark:text-red-300">
          {shown}
        </p>
      )}
    </div>
  );
}
