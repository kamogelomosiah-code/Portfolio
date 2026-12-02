import { useEffect, useState } from "react";
import { motion, useReducedMotion } from "motion/react";
import { ArrowLeft, Sparkles, Copy, Check, Printer, RotateCcw, WifiOff } from "lucide-react";
import { MarkdownRenderer } from "./MarkdownRenderer";
import { craftCvLocally, type CvInput } from "../lib/cvTemplate";

const DRAFT_KEY = "cv_builder_draft";
const EMPTY: CvInput = { name: "", role: "", email: "", phone: "", location: "", summary: "", experience: "", education: "", skills: "", extras: "" };

/**
 * AI CV builder: a visitor types their own details in plain words and gets a clean CV back.
 * Hugging Face writes it when the server is reachable; otherwise a tidy template is built on the device.
 */
export default function CvBuilderPage({ onBackToChat }: { onBackToChat: () => void }) {
  const reduceMotion = useReducedMotion();
  const [form, setForm] = useState<CvInput>(() => {
    try { return { ...EMPTY, ...JSON.parse(localStorage.getItem(DRAFT_KEY) || "{}") }; } catch { return EMPTY; }
  });
  const [cv, setCv] = useState("");
  const [busy, setBusy] = useState(false);
  const [note, setNote] = useState("");
  const [error, setError] = useState("");
  const [copied, setCopied] = useState(false);

  useEffect(() => {
    try { localStorage.setItem(DRAFT_KEY, JSON.stringify(form)); } catch {}
  }, [form]);

  const set = (k: keyof CvInput) => (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement>) => setForm((f) => ({ ...f, [k]: e.target.value }));
  const ready = form.name.trim() && (form.experience?.trim() || form.education?.trim() || form.skills?.trim());

  async function craft() {
    if (!ready || busy) return;
    setBusy(true); setError(""); setNote("");
    try {
      if (navigator.onLine === false) throw new Error("offline");
      const res = await fetch("/api/cv/craft", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(form),
        signal: AbortSignal.timeout(60_000),
      });
      const data = await res.json().catch(() => null);
      if (!res.ok) { setError(data?.error || "Something went wrong. Please try again."); return; }
      setCv(String(data.cv || ""));
      setNote(data.ai ? "Written by AI from your details. Check every fact before you send it." : "Built from your details (the AI is resting right now). You can try again later for a polished version.");
    } catch {
      setCv(craftCvLocally(form));
      setNote("You're offline, so this was built on your device. Try again online for an AI-polished version.");
    } finally {
      setBusy(false);
      setTimeout(() => document.getElementById("cv-result")?.scrollIntoView({ behavior: reduceMotion ? "auto" : "smooth", block: "start" }), 60);
    }
  }

  async function copy() {
    try { await navigator.clipboard.writeText(cv); setCopied(true); setTimeout(() => setCopied(false), 1600); } catch {}
  }

  const field = (k: keyof CvInput, label: string, placeholder: string, opts: { multi?: boolean; rows?: number; type?: string; auto?: string } = {}) => (
    <label className="block">
      <span className="mb-1.5 block text-xs font-medium text-on-surface-variant">{label}</span>
      {opts.multi ? (
        <textarea className="md-field resize-y" rows={opts.rows || 4} value={form[k] || ""} onChange={set(k)} placeholder={placeholder} />
      ) : (
        <input className="md-field" type={opts.type || "text"} autoComplete={opts.auto} value={form[k] || ""} onChange={set(k)} placeholder={placeholder} />
      )}
    </label>
  );

  return (
    <div className="flex h-full w-full flex-col bg-background text-on-background">
      <header className="flex h-16 shrink-0 items-center gap-2 border-b border-outline-variant bg-background/90 px-2 backdrop-blur sm:px-4 print:hidden">
        <button type="button" onClick={onBackToChat} aria-label="Back to chat" className="md-state flex h-10 w-10 cursor-pointer items-center justify-center rounded-full border-0 bg-transparent text-on-surface-variant">
          <ArrowLeft size={20} />
        </button>
        <h1 className="text-base font-semibold">Build your CV</h1>
      </header>

      <div className="flex-1 overflow-y-auto pb-32">
        <div className="mx-auto w-full max-w-2xl px-4 py-6 sm:py-10">
          <motion.section
            initial={reduceMotion ? false : { opacity: 0, y: 8 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.3, ease: [0.2, 0, 0, 1] }}
            className="print:hidden"
          >
            <span className="inline-flex items-center gap-1.5 rounded-full bg-primary-container px-3 py-1 text-xs font-medium text-on-primary-container">
              <Sparkles size={13} /> Free AI tool
            </span>
            <h2 className="mt-3 text-2xl font-semibold tracking-tight sm:text-3xl">A clean CV in a minute</h2>
            <p className="mt-2 text-sm leading-relaxed text-on-surface-variant">
              Write in plain words, one line per job or course. The AI tidies the wording and layout, and only uses what you give it.
              Your draft stays on this device.
            </p>

            <div className="mt-6 space-y-6">
              <div className="rounded-3xl bg-surface-container-low p-4 sm:p-5">
                <h3 className="mb-3 text-sm font-semibold">You</h3>
                <div className="grid gap-3 sm:grid-cols-2">
                  {field("name", "Full name *", "Thandi Nkosi", { auto: "name" })}
                  {field("role", "Job you want", "Junior data analyst")}
                  {field("email", "Email", "thandi@example.com", { type: "email", auto: "email" })}
                  {field("phone", "Phone", "071 234 5678", { type: "tel", auto: "tel" })}
                </div>
                <div className="mt-3 grid gap-3">
                  {field("location", "Town or city", "Johannesburg")}
                  {field("summary", "A few words about you", "Detail-minded, love turning messy numbers into clear answers…", { multi: true, rows: 3 })}
                </div>
              </div>

              <div className="rounded-3xl bg-surface-container-low p-4 sm:p-5">
                <h3 className="mb-3 text-sm font-semibold">Your story</h3>
                <div className="grid gap-3">
                  {field("experience", "Experience", "Cashier, Pick n Pay, 2022–2024: handled cash-ups, trained 3 new staff\nVolunteer tutor, 2021: maths for grade 10s", { multi: true, rows: 5 })}
                  {field("education", "Education", "BCom Information Systems, University of Johannesburg, 2025\nMatric, Soweto High, 2020", { multi: true, rows: 3 })}
                  {field("skills", "Skills (commas between)", "Excel, SQL, customer service, teamwork")}
                  {field("extras", "Extras (optional)", "Languages, certificates, driver's licence…", { multi: true, rows: 2 })}
                </div>
              </div>
            </div>

            {error && <p role="alert" className="mt-4 rounded-2xl bg-error-container px-4 py-3 text-sm text-on-error-container">{error}</p>}

            <div className="mt-6 flex flex-wrap items-center gap-2">
              <button
                type="button"
                onClick={craft}
                disabled={!ready || busy}
                data-testid="cv-craft"
                className="md-state inline-flex h-12 cursor-pointer items-center gap-2 rounded-full border-0 bg-primary px-6 text-sm font-semibold text-on-primary shadow-[var(--md-elevation-1)] disabled:cursor-not-allowed disabled:opacity-40"
              >
                {busy ? <span className="h-4 w-4 animate-spin rounded-full border-2 border-on-primary/40 border-t-on-primary" /> : <Sparkles size={17} />}
                {busy ? "Writing your CV…" : cv ? "Write it again" : "Write my CV"}
              </button>
              {(cv || Object.values(form).some(Boolean)) && (
                <button
                  type="button"
                  onClick={() => { setForm(EMPTY); setCv(""); setNote(""); }}
                  className="md-state inline-flex h-12 cursor-pointer items-center gap-2 rounded-full border border-outline-variant bg-transparent px-5 text-sm font-medium text-on-surface-variant"
                >
                  <RotateCcw size={15} /> Start over
                </button>
              )}
              {!ready && <span className="text-xs text-on-surface-variant">Add your name and one of experience, education or skills.</span>}
            </div>
          </motion.section>

          {cv && (
            <motion.section
              id="cv-result"
              data-testid="cv-result"
              initial={reduceMotion ? false : { opacity: 0, y: 12 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.35, ease: [0.2, 0, 0, 1] }}
              className="mt-10 scroll-mt-20"
            >
              <div className="mb-3 flex flex-wrap items-center justify-between gap-2 print:hidden">
                <p className="flex items-center gap-1.5 text-xs text-on-surface-variant">
                  {note.startsWith("You're offline") && <WifiOff size={13} />}
                  {note}
                </p>
                <div className="flex gap-2">
                  <button type="button" onClick={copy} className="md-state inline-flex h-10 cursor-pointer items-center gap-1.5 rounded-full border-0 bg-secondary-container px-4 text-xs font-medium text-on-secondary-container">
                    {copied ? <Check size={14} /> : <Copy size={14} />} {copied ? "Copied" : "Copy"}
                  </button>
                  <button type="button" onClick={() => window.print()} className="md-state inline-flex h-10 cursor-pointer items-center gap-1.5 rounded-full border-0 bg-secondary-container px-4 text-xs font-medium text-on-secondary-container">
                    <Printer size={14} /> Save as PDF
                  </button>
                </div>
              </div>
              <article className="rounded-3xl border border-outline-variant bg-surface p-6 shadow-[var(--md-elevation-1)] sm:p-10 print:border-0 print:p-0 print:shadow-none">
                <MarkdownRenderer content={cv} />
              </article>
            </motion.section>
          )}
        </div>
      </div>
    </div>
  );
}
