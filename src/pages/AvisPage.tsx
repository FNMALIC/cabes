import { useEffect, useId, useRef, useState, type FormEvent } from "react";
import { PageHero } from "../components/PageHero";
import { Reveal } from "../components/Reveal";
import { Wrap } from "../components/Wrap";
import { PhotoError, preparePhoto } from "../lib/photo";

const API_URL = import.meta.env.VITE_API_URL;

interface FormValues {
  authorName: string;
  authorRole: string;
  authorCompany: string;
  quote: string;
  rating: number;
}

const initialForm: FormValues = {
  authorName: "",
  authorRole: "",
  authorCompany: "",
  quote: "",
  rating: 0,
};

export function AvisPage() {
  const formId = useId();
  const [form, setForm] = useState<FormValues>(initialForm);
  const [sent, setSent] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState(false);
  const [photo, setPhoto] = useState<Blob | null>(null);
  const [photoError, setPhotoError] = useState<string | null>(null);
  const [preparing, setPreparing] = useState(false);

  const update = <K extends keyof FormValues>(field: K, value: FormValues[K]) =>
    setForm((prev) => ({ ...prev, [field]: value }));

  const handleSubmit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (!API_URL || submitting || form.rating === 0) return;

    setSubmitting(true);
    setError(false);

    const data = {
      authorName: form.authorName,
      authorRole: form.authorRole || undefined,
      authorCompany: form.authorCompany || undefined,
      quote: form.quote,
      rating: form.rating,
    };

    try {
      let body: BodyInit;
      const headers: Record<string, string> = {};
      if (photo) {
        // The API expects the "data" field before the photo.
        const formData = new FormData();
        formData.append("data", JSON.stringify(data));
        formData.append("photo", photo, "photo.jpg");
        body = formData;
      } else {
        headers["Content-Type"] = "application/json";
        body = JSON.stringify(data);
      }
      const response = await fetch(`${API_URL}/testimonials`, { method: "POST", headers, body });
      if (!response.ok) throw new Error("Request failed");

      setSent(true);
      setForm(initialForm);
      setPhoto(null);
    } catch {
      setError(true);
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <>
      <PageHero
        kicker="Témoignages"
        title="Laissez votre avis"
        subtitle="Votre expérience compte — partagez-la avec nous. Après validation par notre équipe, elle pourra être publiée sur le site."
      />

      <section className="bg-bg py-[90px]">
        <Wrap className="max-w-[620px]">
          <Reveal>
            {sent ? (
              <div className="bg-white p-8 text-center text-text shadow-contact md:p-12" role="status" aria-live="polite">
                <div className="font-display text-2xl font-bold text-blue-night">
                  Merci pour votre avis
                </div>
                <p className="mt-3 text-muted">
                  Il sera publié sur le site après validation par notre équipe.
                </p>
                <button
                  type="button"
                  onClick={() => setSent(false)}
                  className="mt-6 text-sm font-semibold text-blue underline-offset-2 hover:underline"
                >
                  Laisser un autre avis
                </button>
              </div>
            ) : (
              <form
                onSubmit={handleSubmit}
                className="bg-white p-8 text-text shadow-contact md:p-12"
                aria-labelledby={`${formId}-title`}
              >
                <h3 id={`${formId}-title`} className="sr-only">
                  Formulaire d'avis
                </h3>

                <div className="mb-5">
                  <span className="mb-1.5 block text-xs tracking-[0.5px] text-muted uppercase">
                    Votre note <span className="text-cabes-red">*</span>
                  </span>
                  <StarPicker value={form.rating} onChange={(v) => update("rating", v)} />
                  <p className="mt-1.5 text-xs text-muted">
                    {form.rating
                      ? `Votre note : ${form.rating} / 5`
                      : "Touchez une étoile pour noter : 1 = décevant, 5 = excellent."}
                  </p>
                </div>

                <div className="mb-4">
                  <label htmlFor={`${formId}-name`} className="mb-1.5 block text-xs tracking-[0.5px] text-muted uppercase">
                    Nom <span className="text-cabes-red">*</span>
                  </label>
                  <input
                    id={`${formId}-name`}
                    type="text"
                    required
                    autoComplete="name"
                    value={form.authorName}
                    onChange={(e) => update("authorName", e.target.value)}
                    className="w-full border border-line px-3.5 py-3 font-sans text-sm outline-none transition-colors duration-200 focus:border-blue"
                  />
                </div>

                <div className="mb-4 grid grid-cols-1 gap-4 sm:grid-cols-2">
                  <div>
                    <label htmlFor={`${formId}-role`} className="mb-1.5 block text-xs tracking-[0.5px] text-muted uppercase">
                      Fonction
                    </label>
                    <input
                      id={`${formId}-role`}
                      type="text"
                      value={form.authorRole}
                      onChange={(e) => update("authorRole", e.target.value)}
                      className="w-full border border-line px-3.5 py-3 font-sans text-sm outline-none transition-colors duration-200 focus:border-blue"
                    />
                  </div>
                  <div>
                    <label htmlFor={`${formId}-company`} className="mb-1.5 block text-xs tracking-[0.5px] text-muted uppercase">
                      Entreprise
                    </label>
                    <input
                      id={`${formId}-company`}
                      type="text"
                      autoComplete="organization"
                      value={form.authorCompany}
                      onChange={(e) => update("authorCompany", e.target.value)}
                      className="w-full border border-line px-3.5 py-3 font-sans text-sm outline-none transition-colors duration-200 focus:border-blue"
                    />
                  </div>
                </div>

                <div className="mb-4">
                  <label htmlFor={`${formId}-quote`} className="mb-1.5 block text-xs tracking-[0.5px] text-muted uppercase">
                    Votre avis <span className="text-cabes-red">*</span>
                  </label>
                  <textarea
                    id={`${formId}-quote`}
                    rows={5}
                    required
                    value={form.quote}
                    onChange={(e) => update("quote", e.target.value)}
                    className="w-full border border-line px-3.5 py-3 font-sans text-sm outline-none transition-colors duration-200 focus:border-blue"
                  />
                </div>

                <PhotoPicker
                  id={`${formId}-photo`}
                  photo={photo}
                  preparing={preparing}
                  error={photoError}
                  onPick={async (file) => {
                    setPhotoError(null);
                    setPreparing(true);
                    try {
                      setPhoto(await preparePhoto(file));
                    } catch (err) {
                      setPhotoError(err instanceof PhotoError ? err.message : "Impossible d’ajouter cette photo.");
                    } finally {
                      setPreparing(false);
                    }
                  }}
                  onRemove={() => {
                    setPhoto(null);
                    setPhotoError(null);
                  }}
                />

                {error ? (
                  <p role="alert" className="mb-4 text-sm text-cabes-red">
                    Une erreur est survenue. Merci de réessayer.
                  </p>
                ) : null}
                {form.rating === 0 && !error ? (
                  <p className="mb-4 text-xs text-muted">
                    Sélectionnez les étoiles en guise de notation avant d’envoyer votre avis.
                  </p>
                ) : null}

                <button
                  type="submit"
                  disabled={submitting || preparing || form.rating === 0}
                  className="w-full rounded-[3px] bg-gold px-7 py-3.5 text-center text-sm font-semibold text-blue-night transition duration-300 hover:brightness-105 disabled:cursor-not-allowed disabled:opacity-50"
                >
                  {submitting ? "Envoi en cours..." : "Envoyer mon avis"}
                </button>
              </form>
            )}
          </Reveal>
        </Wrap>
      </section>
    </>
  );
}

function StarPicker({ value, onChange }: { value: number; onChange: (value: number) => void }) {
  return (
    <div className="flex gap-1.5" role="radiogroup" aria-label="Note sur 5 étoiles">
      {[1, 2, 3, 4, 5].map((star) => (
        <button
          key={star}
          type="button"
          role="radio"
          aria-checked={value === star}
          aria-label={`${star} étoile${star > 1 ? "s" : ""}`}
          onClick={() => onChange(star)}
          className="p-0.5"
        >
          <svg
            viewBox="0 0 24 24"
            width="28"
            height="28"
            fill={star <= value ? "#f2a91e" : "none"}
            stroke={star <= value ? "#f2a91e" : "#c9c5bd"}
            strokeWidth="1.5"
          >
            <path d="M12 2.5l2.9 6.1 6.6.7-4.9 4.6 1.3 6.6L12 17.6l-5.9 3 1.3-6.6-4.9-4.6 6.6-.7z" strokeLinejoin="round" />
          </svg>
        </button>
      ))}
    </div>
  );
}

/**
 * "Ajouter une photo": opens the phone/computer picker (gallery, camera,
 * files, Google Photos… depending on the device), then shows a preview.
 */
function PhotoPicker({
  id,
  photo,
  preparing,
  error,
  onPick,
  onRemove,
}: {
  id: string;
  photo: Blob | null;
  preparing: boolean;
  error: string | null;
  onPick: (file: File) => void;
  onRemove: () => void;
}) {
  const input = useRef<HTMLInputElement>(null);
  const [preview, setPreview] = useState<string | null>(null);

  useEffect(() => {
    if (!photo) {
      setPreview(null);
      return;
    }
    const url = URL.createObjectURL(photo);
    setPreview(url);
    return () => URL.revokeObjectURL(url);
  }, [photo]);

  return (
    <div className="mb-5">
      <label htmlFor={id} className="mb-1.5 block text-xs tracking-[0.5px] text-muted uppercase">
        Votre photo <span className="tracking-normal normal-case">(facultatif)</span>
      </label>
      <input
        ref={input}
        id={id}
        type="file"
        accept="image/*"
        className="sr-only"
        onChange={(e) => {
          const file = e.target.files?.[0];
          if (file) onPick(file);
          e.target.value = "";
        }}
      />
      {preview ? (
        <div className="flex items-center gap-4 border border-line p-3">
          <img src={preview} alt="Aperçu de votre photo" className="size-16 shrink-0 rounded-full object-cover" />
          <div className="flex flex-1 flex-wrap gap-x-4 gap-y-1 text-sm">
            <button type="button" onClick={() => input.current?.click()} className="font-semibold text-blue hover:underline">
              Changer la photo
            </button>
            <button type="button" onClick={onRemove} className="font-semibold text-cabes-red hover:underline">
              Retirer
            </button>
          </div>
        </div>
      ) : (
        <button
          type="button"
          onClick={() => input.current?.click()}
          disabled={preparing}
          className="flex w-full items-center gap-4 border border-dashed border-line px-4 py-4 text-left transition-colors duration-200 hover:border-blue disabled:opacity-60"
        >
          <span className="flex size-12 shrink-0 items-center justify-center rounded-full bg-[#eef4fb] text-blue" aria-hidden="true">
            <svg viewBox="0 0 24 24" width="22" height="22" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">
              <path d="M4 8h3l2-3h6l2 3h3a1 1 0 0 1 1 1v10a1 1 0 0 1-1 1H4a1 1 0 0 1-1-1V9a1 1 0 0 1 1-1z" />
              <circle cx="12" cy="13.5" r="3.5" />
            </svg>
          </span>
          <span>
            <span className="block text-sm font-semibold text-blue-night">
              {preparing ? "Préparation de la photo…" : "Ajouter une photo"}
            </span>
            <span className="block text-xs text-muted">Depuis votre galerie, vos fichiers ou votre appareil photo</span>
          </span>
        </button>
      )}
      {error ? (
        <p role="alert" className="mt-2 text-xs text-cabes-red">
          {error}
        </p>
      ) : null}
    </div>
  );
}
