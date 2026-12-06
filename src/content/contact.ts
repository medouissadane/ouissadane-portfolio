import type { Face } from "@/components/pixo/faces";

/**
 * Where the visitor's message goes. There is no server: the two buttons open WhatsApp or the mail app
 * with the message already written from the answers.
 * The real number (0690937699 in Morocco) and address.
 */
export const CONTACT = {
  /** international format, digits only, no "+" or spaces (e.g. Morocco: 2126XXXXXXXX) */
  whatsapp: "212690937699",
  email: "mohammedouissadane@gmail.com",
};

export const SERVICES = ["Branding", "YouTube thumbnails", "Posters & Print", "Web & UI", "Something else"] as const;
export const BUDGETS = ["Under 5,000 MAD", "5k – 15k MAD", "15k – 30k MAD", "30k+ MAD", "Not sure yet"] as const;

/** PIXO's reaction to the service, before he asks for the budget (keep it short: it is typed on his face) */
export const SERVICE_REPLY: Record<string, string> = {
  Branding: "A new brand!",
  "YouTube thumbnails": "Clicks! I love clicks.",
  "Posters & Print": "Paper! Smells nice.",
  "Web & UI": "A website! Beep.",
  "Something else": "Ooh, a mystery.",
};

export type ContactStep = "name" | "service" | "budget" | "email" | "message" | "done";
export const STEPS: ContactStep[] = ["name", "service", "budget", "email", "message", "done"];

export type Answers = { name: string; service: string; budget: string; email: string; message: string };

/** What PIXO types on his screen at each step, and the face he makes. */
export function contactLine(step: ContactStep, a: Answers, extra: { error?: boolean; sent?: boolean }): { say: string; face: Face } {
  const name = a.name.trim().split(/\s+/)[0]?.slice(0, 14) || "friend";
  if (extra.sent) return { say: "Sent! My human will reply soon.", face: "excited" };
  if (extra.error) return { say: "Hmm, that email looks broken.", face: "surprised" };
  switch (step) {
    case "name":
      return { say: "A new project? What's your name?", face: "happy" };
    case "service":
      return { say: `Hi ${name}! What do you need?`, face: "happy" };
    case "budget":
      return { say: `${SERVICE_REPLY[a.service] ?? "Nice!"} What's the budget?`, face: "thinking" };
    case "email":
      return { say: "Your email, so my human can reply?", face: "wink" };
    case "message":
      return { say: "Last one: tell me about it.", face: "idle" };
    case "done":
      return { say: "All set! Send it my way:", face: "proud" };
  }
}

/** The message, written from the answers. */
export function contactMessage(a: Answers) {
  return [`Hi! I'm ${a.name.trim()}.`, `Service: ${a.service}`, `Budget: ${a.budget}`, `Email: ${a.email.trim()}`, "", a.message.trim()].join("\n");
}

export const whatsappLink = (a: Answers) => `https://wa.me/${CONTACT.whatsapp}?text=${encodeURIComponent(contactMessage(a))}`;
export const mailLink = (a: Answers) =>
  `mailto:${CONTACT.email}?subject=${encodeURIComponent(`New project: ${a.service} (${a.name.trim()})`)}&body=${encodeURIComponent(contactMessage(a))}`;
