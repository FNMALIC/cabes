import { useId, useState, type FormEvent } from "react";
import type { JobOffer } from "../hooks/useJobOffers";

const API_URL = import.meta.env.VITE_API_URL;
const APPLICATION_EMAIL = "expresscabinet@yahoo.fr";
const MAX_FILE_MB = 5;

const labelClass = "mb-1.5 block text-xs tracking-[0.5px] text-muted uppercase";
const inputClass =
  "w-full border border-line px-3.5 py-3 font-sans text-sm text-text outline-none transition-colors duration-200 focus:border-blue";

function fileProblem(file: File): string | null {
  if (!/\.(pdf|docx?)$/i.test(file.name)) return "Choisissez un fichier PDF ou Word.";
  if (file.size > MAX_FILE_MB * 1024 * 1024) return `Ce fichier dépasse ${MAX_FILE_MB} Mo.`;
  return null;
}

/** "Postuler": contact details, CV and optional letter, emailed to the firm by the API. */
export function JobApplicationForm({ job }: { job: JobOffer }) {
  const id = useId();
  const [open, setOpen] = useState(false);
  const [name, setName] = useState("");
  const [phone, setPhone] = useState("");
  const [email, setEmail] = useState("");
  const [cv, setCv] = useState<File | null>(null);
  const [letter, setLetter] = useState<File | null>(null);
  const [submitting, setSubmitting] = useState(false);
  const [sent, setSent] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const handleSubmit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (submitting) return;
    if (!cv) {
      setError("Ajoutez votre CV.");
      return;
    }

    setSubmitting(true);
    setError(null);
    const body = new FormData();
    body.append("data", JSON.stringify({ jobOfferId: job.id, name, phone, email }));
    body.append("cv", cv, cv.name);
    if (letter) body.append("letter", letter, letter.name);

    try {
      const response = await fetch(`${API_URL}/job-applications`, { method: "POST", body });
      if (response.ok) {
        setSent(true);
      } else if (response.status === 429) {
        setError("Trop d’envois. Patientez quelques minutes avant de réessayer.");
      } else {
        const result = (await response.json().catch(() => null)) as { error?: string } | null;
        setError(response.status < 500 && result?.error ? result.error : "Votre candidature n’a pas pu être envoyée.");
      }
    } catch {
      setError("Votre candidature n’a pas pu être envoyée. Vérifiez votre connexion.");
    } finally {
      setSubmitting(false);
    }
  };

  if (sent) {
    return (
      <div className="mt-10 border-t border-line pt-8" role="status">
        <p className="font-display text-xl font-bold text-blue-night">Candidature envoyée</p>
        <p className="mt-2 text-sm text-muted">
          Merci {name}. Le cabinet a reçu votre dossier pour le poste « {job.title} » et vous contactera si votre profil est retenu.
        </p>
      </div>
    );
  }

  if (!open) {
    return (
      <div className="mt-10 border-t border-line pt-8">
        <button
          type="button"
          onClick={() => setOpen(true)}
          className="inline-block rounded-[3px] bg-gold px-8 py-4 text-base font-semibold text-blue-night transition hover:-translate-y-0.5 hover:shadow-lg"
        >
          Postuler à cette offre
        </button>
      </div>
    );
  }

  return (
    <form onSubmit={handleSubmit} className="mt-10 border-t border-line pt-8" aria-labelledby={`${id}-title`}>
      <h3 id={`${id}-title`} className="font-display mb-5 text-xl font-bold text-blue-night">
        Postuler à cette offre
      </h3>

      <div className="mb-4">
        <label htmlFor={`${id}-name`} className={labelClass}>
          Nom et prénom <span className="text-cabes-red">*</span>
        </label>
        <input id={`${id}-name`} required maxLength={120} autoComplete="name" value={name} onChange={(e) => setName(e.target.value)} className={inputClass} />
      </div>

      <div className="mb-4 grid grid-cols-1 gap-4 sm:grid-cols-2">
        <div>
          <label htmlFor={`${id}-phone`} className={labelClass}>
            Téléphone <span className="text-cabes-red">*</span>
          </label>
          <input id={`${id}-phone`} type="tel" required maxLength={40} autoComplete="tel" value={phone} onChange={(e) => setPhone(e.target.value)} className={inputClass} />
        </div>
        <div>
          <label htmlFor={`${id}-email`} className={labelClass}>
            Email <span className="text-cabes-red">*</span>
          </label>
          <input id={`${id}-email`} type="email" required maxLength={200} autoComplete="email" value={email} onChange={(e) => setEmail(e.target.value)} className={inputClass} />
        </div>
      </div>

      <FilePicker id={`${id}-cv`} label="CV" action="Téléverser votre CV" required file={cv} onChange={setCv} />
      <FilePicker id={`${id}-letter`} label="Lettre de motivation" action="Téléverser votre lettre de motivation" file={letter} onChange={setLetter} />

      <p className="mb-5 text-xs text-muted">
        Vos informations et documents sont transmis au cabinet, uniquement pour étudier votre candidature.
      </p>

      {error ? (
        <p role="alert" className="mb-4 text-sm text-cabes-red">
          {error} Vous pouvez aussi écrire à{" "}
          <a
            href={`mailto:${APPLICATION_EMAIL}?subject=${encodeURIComponent(`Candidature - ${job.title}`)}`}
            className="font-semibold underline"
          >
            {APPLICATION_EMAIL}
          </a>
          .
        </p>
      ) : null}

      <button
        type="submit"
        disabled={submitting}
        className="w-full rounded-[3px] bg-gold px-7 py-3.5 text-sm font-semibold text-blue-night transition duration-300 hover:brightness-105 disabled:cursor-not-allowed disabled:opacity-50"
      >
        {submitting ? "Envoi en cours..." : "Envoyer ma candidature"}
      </button>
    </form>
  );
}

function FilePicker({
  id,
  label,
  action,
  required = false,
  file,
  onChange,
}: {
  id: string;
  label: string;
  action: string;
  required?: boolean;
  file: File | null;
  onChange: (file: File | null) => void;
}) {
  const [problem, setProblem] = useState<string | null>(null);

  return (
    <div className="mb-4">
      <span className={labelClass}>
        {label}{" "}
        {required ? <span className="text-cabes-red">*</span> : <span className="tracking-normal normal-case">(facultatif)</span>}
      </span>
      <div className="flex items-center gap-3 border border-dashed border-line px-4 py-3 focus-within:border-blue">
        <label htmlFor={id} className="min-w-0 flex-1 cursor-pointer">
          <span className="block truncate text-sm font-semibold text-blue">{file ? file.name : action}</span>
          <span className="block text-xs text-muted">
            {file ? "Toucher pour changer de fichier" : `PDF ou Word, ${MAX_FILE_MB} Mo maximum`}
          </span>
        </label>
        <input
          id={id}
          type="file"
          accept=".pdf,.doc,.docx"
          className="sr-only"
          onChange={(e) => {
            const picked = e.target.files?.[0];
            e.target.value = "";
            if (!picked) return;
            const issue = fileProblem(picked);
            setProblem(issue);
            if (!issue) onChange(picked);
          }}
        />
        {file ? (
          <button
            type="button"
            onClick={() => onChange(null)}
            aria-label={`Retirer : ${label}`}
            className="text-sm font-semibold text-cabes-red hover:underline"
          >
            Retirer
          </button>
        ) : null}
      </div>
      {problem ? (
        <p role="alert" className="mt-1.5 text-xs text-cabes-red">
          {problem}
        </p>
      ) : null}
    </div>
  );
}
