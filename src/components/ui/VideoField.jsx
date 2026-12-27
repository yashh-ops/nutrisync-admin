import { useState } from 'react';
import { parseYoutubeId } from '../../utils/youtube.js';
import { Button } from './Button.jsx';
import { Input } from './Input.jsx';

// One field for a YouTube demonstration video: paste a link or the video ID. The preview loads only when "Preview" is
// pressed and is built from the validated ID alone (privacy-enhanced youtube-nocookie.com host). It plays inside
// NutriSync for customers; this preview shows what they get. Pass register('videoId') as `registration`.
export function VideoField({ value, error, registration, readOnly = false }) {
  const [previewing, setPreviewing] = useState(false);
  const id = parseYoutubeId(value);
  return (
    <div>
      <div className="flex items-end gap-2">
        <Input label="Demonstration video (optional)" className="flex-1" placeholder="https://www.youtube.com/watch?v=..." hint="Paste a YouTube link or the 11-character video ID. Customers watch it inside the workout page. Only the ID is saved." error={error} readOnly={readOnly} {...registration} />
        <Button variant="secondary" onClick={() => setPreviewing((p) => !p)} disabled={!id} className="mb-0.5 shrink-0">{previewing ? 'Hide preview' : 'Preview'}</Button>
      </div>
      {previewing && id && (
        <div className="mt-3 aspect-video max-w-xl overflow-hidden rounded-xl bg-brand-900">
          <iframe title="Video preview" src={`https://www.youtube-nocookie.com/embed/${id}?rel=0&modestbranding=1&playsinline=1`} className="h-full w-full" allow="encrypted-media; fullscreen; picture-in-picture" allowFullScreen referrerPolicy="strict-origin-when-cross-origin" loading="lazy" />
        </div>
      )}
    </div>
  );
}
