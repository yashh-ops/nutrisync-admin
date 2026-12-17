import { ImagePlus } from 'lucide-react';
import { useEffect, useRef, useState } from 'react';
import toast from 'react-hot-toast';
import { useAsync } from '../../hooks/useAsync.js';
import { getImageStatus, removeImage, uploadImage } from '../../services/adminService.js';
import { Button } from './Button.jsx';
import { Card } from './Card.jsx';
import { ConfirmDialog } from './ConfirmDialog.jsx';
import { Thumb } from './Thumb.jsx';

const MAX_BYTES = 5 * 1024 * 1024;
const TYPES = /^image\/(jpeg|png|webp)$/;

const HINTS = {
  content: 'JPEG, PNG or WebP, up to 5 MB. Use a wide 16:9 picture (about 1600 x 900) with the main subject on the right.',
  default: 'JPEG, PNG or WebP, up to 5 MB. A landscape picture (4:3, about 1200 x 900) works best. It is shown for this item only and replaces any file kept in frontend/public/images for it.',
};

// After the item is created, upload the picture chosen on the "Add" form. A failed upload never loses the new item:
// it says so and points to the edit screen, where the same field is available.
export async function savePendingImage(kind, id, file) {
  if (!file) return true;
  try {
    await uploadImage(kind, id, file);
    toast.success('Picture saved');
    return true;
  } catch (error) {
    toast.error(`Saved, but the picture was not uploaded: ${error.message} You can add it on this screen.`, { duration: 8000 });
    return false;
  }
}

// The picture of one item. Two modes:
//  - saved item (`id` given): upload, replace or remove straight away, separate from the form's Save button;
//  - new item (no `id`): choose a picture now; the page uploads it with `savePendingImage` right after the item is created.
export function ImageField({ kind, id, image: initial, name = '', label = 'Picture', hint, readOnly = false, ratio = 'aspect-[4/3]', onChanged, pending = null, onPick }) {
  const deferred = !id;
  const [image, setImage] = useState(initial ?? null);
  const [busy, setBusy] = useState(false);
  const [problem, setProblem] = useState('');
  const [confirming, setConfirming] = useState(false);
  const [preview, setPreview] = useState(null);
  const input = useRef(null);
  const status = useAsync(getImageStatus, []);
  const notConfigured = status.data && !status.data.configured;
  const broken = status.data?.configured && status.data.working === false;
  const blocked = notConfigured || broken;

  useEffect(() => { setImage(initial ?? null); }, [initial, id]);
  useEffect(() => {
    if (!pending) return setPreview(null);
    const url = URL.createObjectURL(pending);
    setPreview(url);
    return () => URL.revokeObjectURL(url);
  }, [pending]);

  async function choose(event) {
    const file = event.target.files?.[0];
    event.target.value = ''; // lets the same file be chosen again
    if (!file) return;
    if (!TYPES.test(file.type)) return setProblem('Choose a JPEG, PNG or WebP image.');
    if (file.size > MAX_BYTES) return setProblem('That image is larger than 5 MB. Choose a smaller one.');
    setProblem('');
    if (deferred) return onPick?.(file);
    setBusy(true);
    try {
      const saved = await uploadImage(kind, id, file);
      setImage(saved.url);
      toast.success('Image saved');
      onChanged?.();
    } catch (error) {
      setProblem(error.message);
    } finally {
      setBusy(false);
    }
  }

  async function remove() {
    setBusy(true);
    setProblem('');
    try {
      await removeImage(kind, id);
      setImage(null);
      toast.success('Image removed');
      onChanged?.();
    } catch (error) {
      setProblem(error.message);
    } finally {
      setConfirming(false);
      setBusy(false);
    }
  }

  const shown = deferred ? preview : image;
  const has = Boolean(shown);

  return (
    <Card className="mb-6">
      <h2 className="text-xl font-medium text-ink">{label}</h2>
      <div className="mt-3 flex flex-wrap gap-5">
        {has
          ? <Thumb src={shown} label={name} width={480} ratio={ratio} className="w-full max-w-[16rem] rounded-xl" />
          : (
            <button type="button" onClick={() => !readOnly && !blocked && input.current?.click()} disabled={readOnly || blocked}
              className={`flex ${ratio} w-full max-w-[16rem] flex-col items-center justify-center gap-2 rounded-xl border-2 border-dashed border-line bg-cream px-4 text-center text-sm text-muted transition-colors enabled:hover:border-brand-600 enabled:hover:bg-brand-50`}>
              <ImagePlus className="h-7 w-7 text-brand-700" aria-hidden="true" />
              {readOnly ? 'No picture yet' : 'Click to choose a picture'}
            </button>
          )}
        <div className="min-w-[12rem] flex-1">
          <p className="text-sm text-muted">{hint ?? (kind === 'content' ? HINTS.content : HINTS.default)}</p>
          {deferred && !readOnly && <p className="mt-2 text-sm text-brand-800">{has ? 'This picture is uploaded when you create the item.' : 'You can choose the picture now. It is uploaded when you create the item.'}</p>}
          {notConfigured && <p role="alert" className="mt-3 rounded-lg bg-cream px-3 py-2 text-sm text-ink ring-1 ring-line">Image uploads are not set up yet. Add the three CLOUDINARY_ values to backend/.env and restart the server.</p>}
          {broken && <p role="alert" className="mt-3 rounded-lg bg-cream px-3 py-2 text-sm text-ink ring-1 ring-line">{status.data.reason ?? 'The image service refused the saved settings.'}</p>}
          {problem && <p role="alert" className="mt-3 text-sm text-danger">{problem}</p>}
          {!readOnly && (
            <div className="mt-4 flex flex-wrap gap-2">
              <input ref={input} type="file" accept="image/jpeg,image/png,image/webp" onChange={choose} className="sr-only" tabIndex={-1} aria-label={`Choose a picture for ${name || 'this item'}`} />
              <Button variant="secondary" size="sm" onClick={() => input.current?.click()} loading={busy} disabled={blocked}>{has ? 'Replace picture' : 'Upload picture'}</Button>
              {has && <Button variant="danger" size="sm" onClick={() => (deferred ? onPick?.(null) : setConfirming(true))} disabled={busy}>Remove</Button>}
            </div>
          )}
        </div>
      </div>
      <ConfirmDialog open={confirming} title="Remove this picture?" message="It is deleted from the image service. You can upload another one afterwards." confirmLabel="Remove" loading={busy} onConfirm={remove} onCancel={() => setConfirming(false)} />
    </Card>
  );
}
