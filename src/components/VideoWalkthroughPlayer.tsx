import { useEffect, useState } from 'react';
import { Film, Pause, Play, RotateCcw } from 'lucide-react';
import { Language, MediaItem } from '../types/housing';
import { Translations } from '../i18n/translations';

interface VideoWalkthroughPlayerProps {
  video: MediaItem;
  photos: string[];
  lang: Language;
  t: Translations;
}

export function VideoWalkthroughPlayer({
  video,
  photos,
  lang,
  t,
}: VideoWalkthroughPlayerProps) {
  const isDemoWalkthrough = video.url.startsWith('demo-walkthrough://');
  const [isPlaying, setIsPlaying] = useState(false);
  const [progress, setProgress] = useState(0);

  useEffect(() => {
    if (!isDemoWalkthrough || !isPlaying) return;
    const timer = window.setInterval(() => {
      setProgress((prev) => {
        if (prev >= 100) {
          setIsPlaying(false);
          return 0;
        }
        return prev + 2;
      });
    }, 150);
    return () => window.clearInterval(timer);
  }, [isDemoWalkthrough, isPlaying]);

  if (!isDemoWalkthrough) {
    return (
      <div className="bg-slate-950 rounded-xl overflow-hidden border border-slate-200">
        <video
          src={video.url}
          controls
          className="w-full max-h-[420px] object-contain bg-black"
        />
        {(video.captionAr || video.captionFr) && (
          <div className="px-4 py-2.5 bg-white text-xs font-medium text-slate-700 border-t border-slate-200">
            {lang === 'ar' ? video.captionAr || video.captionFr : video.captionFr || video.captionAr}
          </div>
        )}
      </div>
    );
  }

  const activePhotoIndex = photos.length > 0 ? Math.floor((progress / 100) * photos.length) % photos.length : 0;
  const activePhoto = photos[activePhotoIndex] || photos[0];
  const caption =
    lang === 'ar' ? video.captionAr || video.captionFr : video.captionFr || video.captionAr;

  return (
    <div className="border border-slate-200 rounded-xl overflow-hidden bg-slate-950">
      <div className="relative aspect-video bg-slate-900 overflow-hidden">
        {activePhoto && (
          <img
            src={activePhoto}
            alt={caption || t.detail.videoBadge}
            referrerPolicy="no-referrer"
            className={`w-full h-full object-cover transition-transform duration-700 ${
              isPlaying ? 'scale-105' : 'scale-100'
            }`}
          />
        )}
        <div className="absolute inset-0 bg-gradient-to-t from-black/75 via-black/20 to-transparent" />

        <div className="absolute top-3 start-3 inline-flex items-center gap-1.5 px-2.5 py-1 rounded bg-slate-900/80 text-white text-xs font-medium">
          <Film className="w-3.5 h-3.5 text-teal-400" aria-hidden="true" />
          <span>{t.detail.videoBadge}</span>
        </div>

        <div className="absolute inset-x-0 bottom-0 p-4 space-y-2.5">
          {caption && <p className="text-sm font-semibold text-white">{caption}</p>}
          <div className="flex items-center gap-3">
            <button
              type="button"
              onClick={() => setIsPlaying((p) => !p)}
              aria-label={isPlaying ? 'Pause' : 'Play'}
              className="w-9 h-9 rounded-lg bg-teal-600 hover:bg-teal-500 text-white flex items-center justify-center transition-colors cursor-pointer"
            >
              {isPlaying ? <Pause className="w-4 h-4" /> : <Play className="w-4 h-4" />}
            </button>
            <div className="flex-1 h-1.5 bg-white/30 rounded-full overflow-hidden">
              <div
                className="h-full bg-teal-400 transition-all duration-150"
                style={{ width: `${progress}%` }}
              />
            </div>
            <button
              type="button"
              onClick={() => {
                setIsPlaying(false);
                setProgress(0);
              }}
              aria-label="Restart"
              className="w-8 h-8 rounded-lg bg-white/15 hover:bg-white/25 text-white flex items-center justify-center transition-colors cursor-pointer"
            >
              <RotateCcw className="w-3.5 h-3.5" />
            </button>
          </div>
        </div>
      </div>

      <div className="px-4 py-2.5 bg-slate-50 border-t border-slate-200 text-xs text-slate-600">
        {t.detail.videoDemoExplain}
      </div>
    </div>
  );
}
