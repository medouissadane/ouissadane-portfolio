"use client";

import { forwardRef, useCallback, useEffect, useRef, useState } from "react";
import { BLUSH, eyePair } from "@/components/pixo/faces";
import { TYPE_MS } from "@/content/script";
import { Answers, BUDGETS, CONTACT, ContactStep, SERVICES, STEPS, contactLine, mailLink, whatsappLink } from "@/content/contact";
import { SOCIALS } from "@/content/socials";

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;

/** The conversation's state, shared by PIXO's face (the question) and the panel under it (the answers). */
export function useContactChat() {
  const [step, setStep] = useState<ContactStep>("name");
  const [answers, setAnswers] = useState<Answers>({ name: "", service: "", budget: "", email: "", message: "" });
  const [error, setError] = useState(false);
  const [sent, setSent] = useState(false);
  /** the visitor answered something: from now on, each new question takes the keyboard focus */
  const touched = useRef(false);

  const next = useCallback(
    (patch: Partial<Answers>) => {
      touched.current = true;
      const a = { ...answers, ...patch };
      setAnswers(a);
      if (step === "email" && !EMAIL_RE.test(a.email.trim())) return setError(true);
      setError(false);
      setSent(false);
      // the next empty answer (after an edit from the summary, that is the summary again)
      const empty = STEPS.find((k) => k !== "done" && !a[k as keyof Answers].trim());
      setStep(empty ?? "done");
    },
    [answers, step]
  );
  const goTo = useCallback((s: ContactStep) => {
    touched.current = true;
    setError(false);
    setSent(false);
    setStep(s);
  }, []);
  const back = useCallback(() => goTo(STEPS[Math.max(0, STEPS.indexOf(step) - 1)]), [goTo, step]);

  const line = contactLine(step, answers, { error, sent });
  return { step, answers, setAnswers, error, sent, setSent, next, goTo, back, line, touched };
}
export type ContactChat = ReturnType<typeof useContactChat>;

/** PIXO's face during the contact: his eyes, and the question typed under them (inside the 3D screen). */
export function ContactScreen({ chat, active }: { chat: ContactChat; active: boolean }) {
  const { say, face } = chat.line;
  const [n, setN] = useState(0);
  useEffect(() => {
    if (!active) return;
    setN(0);
    const t0 = performance.now();
    const id = window.setInterval(() => {
      const k = Math.floor((performance.now() - t0) / TYPE_MS);
      setN(Math.min(say.length, k));
      if (k >= say.length) clearInterval(id);
    }, 30);
    return () => clearInterval(id);
  }, [say, active]);
  const typing = n < say.length;
  // a blink while he types, his face once the line is out
  const shown = typing && n % 14 < 2 ? "blink" : face;

  return (
    <div className={`ctalk ${active ? "on" : ""}`} aria-hidden="true">
      <div className="talk-inner">
        <div className="talk-eyes">
          {eyePair(shown).map((map, e) => (
            <div key={e} className="talk-eye-wrap">
              <div className="talk-eye">
                {map.join("").split("").map((c, k) => (
                  <i key={k} className={c === "#" ? "on" : ""} />
                ))}
              </div>
              {BLUSH[shown] && <span className="talk-blush" />}
            </div>
          ))}
        </div>
        <p className="talk-line">
          <span>{say.slice(0, n)}</span>
          <span className={`talk-caret ${typing ? "is-typing" : ""}`}>_</span>
        </p>
      </div>
    </div>
  );
}

const ORDER: Exclude<ContactStep, "done">[] = ["name", "service", "budget", "email", "message"];
const LABEL: Record<Exclude<ContactStep, "done">, string> = { name: "Name", service: "Service", budget: "Budget", email: "Email", message: "Message" };

/**
 * CH 05, under PIXO's face: the answer to his question (a text field, or quick buttons), then a summary
 * and two ways to send it. Experience places it (--ctop: where his screen ends) and fades it in (data-active).
 */
export const ContactPanel = forwardRef<HTMLDivElement, { chat: ContactChat }>(function ContactPanel({ chat }, ref) {
  const { step, answers, next, goTo, back, error, sent, setSent, line, touched } = chat;
  const [draft, setDraft] = useState("");
  const field = useRef<HTMLInputElement & HTMLTextAreaElement>(null);
  const first = useRef<HTMLButtonElement>(null);
  const firstLink = useRef<HTMLAnchorElement>(null);

  // each question starts from its saved answer; the focus follows the questions once the visitor has started
  useEffect(() => {
    if (step === "name" || step === "email" || step === "message") setDraft(answers[step]);
    if (!touched.current) return;
    const id = window.setTimeout(() => (field.current ?? first.current ?? firstLink.current)?.focus({ preventScroll: true }), 60);
    return () => clearTimeout(id);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [step]);

  const at = step === "done" ? ORDER.length : ORDER.indexOf(step);
  const submit = (e: React.FormEvent) => {
    e.preventDefault();
    if (step !== "name" && step !== "email" && step !== "message") return;
    if (!draft.trim()) return field.current?.focus();
    next({ [step]: draft });
  };

  return (
    <div ref={ref} className="contact" aria-labelledby="contact-title">
      <div className="contact-box">
        <header className="contact-head">
          <h2 id="contact-title" className="contact-title">
            <span className="contact-ch">CH 05 ·</span> Start a project
          </h2>
          <ol className="contact-dots" aria-label={`Question ${Math.min(at + 1, ORDER.length)} of ${ORDER.length}`}>
            {ORDER.map((s, i) => (
              <li key={s} className={i < at ? "is-done" : i === at ? "is-now" : ""} />
            ))}
          </ol>
          {at > 0 && (
            <button type="button" className="contact-back" onClick={back}>
              ← Back
            </button>
          )}
        </header>

        {/* what PIXO asks on his screen, for screen readers */}
        <p className="sr-only" aria-live="polite">
          PIXO: {line.say}
        </p>

        {(step === "name" || step === "email" || step === "message") && (
          <form className="contact-form" onSubmit={submit} noValidate>
            <label className="sr-only" htmlFor="contact-field">
              {line.say}
            </label>
            {step === "message" ? (
              <textarea
                id="contact-field"
                ref={field}
                className="contact-input contact-area"
                rows={3}
                value={draft}
                placeholder="A logo for my café, a website for…"
                onChange={(e) => setDraft(e.target.value)}
                onKeyDown={(e) => {
                  if (e.key === "Enter" && (e.ctrlKey || e.metaKey)) submit(e);
                }}
              />
            ) : (
              <input
                id="contact-field"
                ref={field}
                className="contact-input"
                type={step === "email" ? "email" : "text"}
                autoComplete={step === "email" ? "email" : "name"}
                inputMode={step === "email" ? "email" : undefined}
                value={draft}
                placeholder={step === "email" ? "you@example.com" : "Your name"}
                aria-invalid={error || undefined}
                aria-describedby={error ? "contact-error" : undefined}
                onChange={(e) => setDraft(e.target.value)}
              />
            )}
            <button type="submit" className="px-btn px-btn-primary contact-next">
              Next ⏎
            </button>
            {error && (
              <p id="contact-error" className="contact-error">
                That email doesn&apos;t look right. Check it?
              </p>
            )}
          </form>
        )}

        {(step === "service" || step === "budget") && (
          <div className="contact-chips" role="group" aria-label={line.say}>
            {(step === "service" ? SERVICES : BUDGETS).map((o, i) => (
              <button key={o} ref={i === 0 ? first : undefined} type="button" className="contact-chip" aria-pressed={answers[step] === o} onClick={() => next({ [step]: o })}>
                {o}
              </button>
            ))}
          </div>
        )}

        {step === "done" && (
          <div className="contact-done">
            <dl className="contact-sum">
              {ORDER.map((s) => (
                <div key={s} className={`contact-row contact-row-${s}`}>
                  <dt>{LABEL[s]}</dt>
                  <dd>{answers[s]}</dd>
                  <button type="button" className="contact-edit" onClick={() => goTo(s)} aria-label={`Edit ${LABEL[s].toLowerCase()}`}>
                    Edit
                  </button>
                </div>
              ))}
            </dl>
            <div className="contact-send">
              <a ref={firstLink} className="px-btn px-btn-primary contact-wa" href={whatsappLink(answers)} target="_blank" rel="noopener noreferrer" onClick={() => setSent(true)}>
                Send on WhatsApp
              </a>
              <a className="px-btn contact-mail" href={mailLink(answers)} onClick={() => setSent(true)}>
                Send by email
              </a>
            </div>
            {sent && <p className="contact-note">
                Nothing opened? Write to <a href={`mailto:${CONTACT.email}`}>{CONTACT.email}</a>
              </p>}
          </div>
        )}

        {/* always there, whatever the step: my socials */}
        <nav className="contact-socials" aria-label="Find me on">
          <span className="contact-socials-label">Or find me on</span>
          <ul>
            {SOCIALS.map((s) => (
              <li key={s.id}>
                <a href={s.href} target="_blank" rel="noopener noreferrer" style={{ ["--c" as string]: s.color }} aria-label={`${s.name}: ${s.handle}`} title={`${s.name} · ${s.handle}`}>
                  <svg viewBox={s.box} aria-hidden="true">
                    <path d={s.path} />
                  </svg>
                </a>
              </li>
            ))}
          </ul>
        </nav>
      </div>
    </div>
  );
});
