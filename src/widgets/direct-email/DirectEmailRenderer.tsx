"use client";

import { CheckCircle2, Mail, Send, ShieldCheck, X } from "lucide-react";
import { useEffect, useState, type CSSProperties, type FormEvent } from "react";
import { createPortal } from "react-dom";
import { buildWidgetInlineStyle, type WidgetRendererProps } from "@/widgets/schema";
import type { DirectEmailProps } from "./schema";

export function DirectEmailRenderer({
  props,
  style,
  pageId,
  isPreview,
}: WidgetRendererProps<DirectEmailProps>) {
  const [modalOpen, setModalOpen] = useState(false);
  const [mounted, setMounted] = useState(false);

  const [senderName, setSenderName] = useState("");
  const [replyToEmail, setReplyToEmail] = useState("");
  const [message, setMessage] = useState("");
  const [honeypot, setHoneypot] = useState("");

  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [sentNotice, setSentNotice] = useState<string | null>(null);

  useEffect(() => {
    setMounted(true);
  }, []);

  useEffect(() => {
    if (!modalOpen) {
      return;
    }
    const handleKey = (event: KeyboardEvent) => {
      if (event.key === "Escape") {
        setModalOpen(false);
      }
    };
    window.addEventListener("keydown", handleKey);
    return () => window.removeEventListener("keydown", handleKey);
  }, [modalOpen]);

  const inlineStyle = buildWidgetInlineStyle(style);
  const cardStyle: CSSProperties = {
    backgroundColor: "var(--mp-surface-bg)",
    borderColor: "var(--mp-surface-border)",
    color: "var(--mp-fg)",
    ...inlineStyle,
  };

  const canDeliver = Boolean(pageId && pageId !== "editor-draft" && !isPreview);

  const handleOpen = () => {
    setError(null);
    setSentNotice(null);
    setModalOpen(true);
  };

  const handleSubmit = async (event: FormEvent) => {
    event.preventDefault();
    setError(null);

    if (props.requireName && !senderName.trim()) {
      setError("Please enter your name.");
      return;
    }

    if (!message.trim()) {
      setError("Please write a message.");
      return;
    }

    if (!canDeliver) {
      setSentNotice(
        "Draft preview only — publish your page to deliver messages to your inbox.",
      );
      return;
    }

    setSubmitting(true);
    try {
      const response = await fetch("/api/widgets/contact", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          pageId,
          senderName: senderName.trim(),
          replyToEmail: props.allowReplyTo ? replyToEmail.trim() : "",
          subject: props.modalTitle,
          message: message.trim(),
          honeypot,
        }),
      });

      const data = (await response.json().catch(() => ({}))) as {
        error?: string;
        message?: string;
      };

      if (!response.ok) {
        setError(data.error ?? "Could not send your message. Please try again.");
        return;
      }

      setSentNotice(data.message ?? "Your message has been delivered!");
      setSenderName("");
      setReplyToEmail("");
      setMessage("");
      setHoneypot("");
    } catch {
      setError("Network error while sending message.");
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <>
      <article
        className="flex h-full w-full flex-col justify-between gap-3 rounded-2xl border p-4 sm:p-5"
        style={cardStyle}
      >
        <div className="flex items-start justify-between gap-3">
          <div className="min-w-0">
            <div className="flex items-center gap-2">
              <span
                aria-hidden="true"
                className="inline-flex h-7 w-7 shrink-0 items-center justify-center rounded-xl border"
                style={{
                  backgroundColor: "var(--mp-pill-bg)",
                  borderColor: "var(--mp-pill-border)",
                  color: "var(--mp-accent)",
                }}
              >
                <Mail className="h-3.5 w-3.5" />
              </span>
              <h3 className="m-0 truncate text-sm font-bold tracking-tight sm:text-base">
                {props.modalTitle}
              </h3>
            </div>
            {props.description ? (
              <p
                className="m-0 mt-1.5 line-clamp-2 text-xs leading-relaxed"
                style={{ color: "var(--mp-muted-fg)" }}
              >
                {props.description}
              </p>
            ) : null}
          </div>
        </div>

        <button
          type="button"
          onClick={handleOpen}
          className="inline-flex w-full items-center justify-center gap-2 rounded-xl px-4 py-2.5 text-xs font-bold tracking-wide transition-transform hover:-translate-y-0.5 focus-visible:outline-2 focus-visible:outline-offset-2 sm:text-sm"
          style={{
            backgroundColor: "var(--mp-accent)",
            color: "var(--mp-accent-fg)",
          }}
        >
          <Send className="h-3.5 w-3.5" />
          <span>{props.buttonLabel}</span>
        </button>
      </article>

      {mounted && modalOpen
        ? createPortal(
            <div
              role="dialog"
              aria-modal="true"
              aria-labelledby="direct-email-dialog-title"
              className="fixed inset-0 z-[2000] flex items-center justify-center bg-black/55 p-4 backdrop-blur-xs"
              onClick={() => setModalOpen(false)}
            >
              <div
                onClick={(event) => event.stopPropagation()}
                className="relative w-full max-w-md rounded-3xl border border-stone-200 bg-white p-6 text-stone-900 shadow-2xl"
              >
                <div className="flex items-start justify-between gap-3">
                  <div>
                    <h2
                      id="direct-email-dialog-title"
                      className="m-0 text-lg font-bold tracking-tight text-stone-900"
                    >
                      {props.modalTitle}
                    </h2>
                    {props.description ? (
                      <p className="m-0 mt-1 text-xs leading-relaxed text-stone-600">
                        {props.description}
                      </p>
                    ) : null}
                  </div>
                  <button
                    type="button"
                    aria-label="Close contact dialog"
                    onClick={() => setModalOpen(false)}
                    className="rounded-full p-1.5 text-stone-500 hover:bg-stone-100 hover:text-stone-900"
                  >
                    <X className="h-4 w-4" />
                  </button>
                </div>

                {sentNotice ? (
                  <div className="mt-5 flex flex-col gap-4 rounded-2xl border border-emerald-200 bg-emerald-50 p-4 text-emerald-900">
                    <div className="flex items-start gap-2.5">
                      <CheckCircle2 className="mt-0.5 h-5 w-5 shrink-0 text-emerald-600" />
                      <p className="m-0 text-sm font-medium leading-relaxed">
                        {sentNotice}
                      </p>
                    </div>
                    <div className="flex justify-end gap-2">
                      <button
                        type="button"
                        onClick={() => setSentNotice(null)}
                        className="rounded-full border border-emerald-300 bg-white px-3.5 py-1.5 text-xs font-semibold text-emerald-900 hover:bg-emerald-100"
                      >
                        Send another
                      </button>
                      <button
                        type="button"
                        onClick={() => setModalOpen(false)}
                        className="rounded-full bg-stone-900 px-4 py-1.5 text-xs font-semibold text-white hover:bg-stone-800"
                      >
                        Done
                      </button>
                    </div>
                  </div>
                ) : (
                  <form onSubmit={handleSubmit} className="mt-4 flex flex-col gap-3">
                    {/* Visually hidden anti-bot honeypot */}
                    <div
                      aria-hidden="true"
                      style={{
                        position: "absolute",
                        left: "-9999px",
                        width: "1px",
                        height: "1px",
                        overflow: "hidden",
                        opacity: 0,
                        pointerEvents: "none",
                      }}
                    >
                      <label>
                        Website
                        <input
                          type="text"
                          name="website"
                          tabIndex={-1}
                          autoComplete="off"
                          value={honeypot}
                          onChange={(event) => setHoneypot(event.target.value)}
                        />
                      </label>
                    </div>

                    <label className="flex flex-col gap-1">
                      <span className="text-xs font-semibold text-stone-700">
                        Your Name{" "}
                        {props.requireName ? (
                          <span className="text-red-600">*</span>
                        ) : (
                          <span className="font-normal text-stone-400">
                            (optional)
                          </span>
                        )}
                      </span>
                      <input
                        type="text"
                        maxLength={80}
                        required={props.requireName}
                        value={senderName}
                        onChange={(event) => setSenderName(event.target.value)}
                        placeholder={
                          props.preset === "ask-anonymously"
                            ? "Anonymous"
                            : "Alex Rivera"
                        }
                        className="rounded-xl border border-stone-200 bg-stone-50 px-3 py-2 text-sm text-stone-900 outline-none focus:border-stone-500 focus:bg-white"
                      />
                    </label>

                    {props.allowReplyTo ? (
                      <label className="flex flex-col gap-1">
                        <span className="text-xs font-semibold text-stone-700">
                          Reply-To Email{" "}
                          <span className="font-normal text-stone-400">
                            (optional)
                          </span>
                        </span>
                        <input
                          type="email"
                          maxLength={160}
                          value={replyToEmail}
                          onChange={(event) => setReplyToEmail(event.target.value)}
                          placeholder="you@example.com"
                          className="rounded-xl border border-stone-200 bg-stone-50 px-3 py-2 text-sm text-stone-900 outline-none focus:border-stone-500 focus:bg-white"
                        />
                      </label>
                    ) : null}

                    <label className="flex flex-col gap-1">
                      <span className="text-xs font-semibold text-stone-700">
                        Message <span className="text-red-600">*</span>
                      </span>
                      <textarea
                        rows={4}
                        maxLength={2000}
                        required
                        value={message}
                        onChange={(event) => setMessage(event.target.value)}
                        placeholder={props.placeholder}
                        className="resize-y rounded-xl border border-stone-200 bg-stone-50 px-3 py-2 text-sm text-stone-900 outline-none focus:border-stone-500 focus:bg-white"
                      />
                    </label>

                    {error ? (
                      <p className="m-0 rounded-xl border border-red-200 bg-red-50 px-3 py-2 text-xs font-medium text-red-700">
                        {error}
                      </p>
                    ) : null}

                    <div className="mt-1 flex items-center justify-between gap-2">
                      <span className="inline-flex items-center gap-1 text-[11px] text-stone-500">
                        <ShieldCheck className="h-3.5 w-3.5 text-emerald-600" />
                        <span>Owner email stays private</span>
                      </span>

                      <button
                        type="submit"
                        disabled={submitting}
                        className="inline-flex items-center gap-1.5 rounded-full bg-stone-900 px-5 py-2 text-xs font-semibold text-white transition-colors hover:bg-stone-800 disabled:opacity-50"
                      >
                        <Send className="h-3.5 w-3.5" />
                        <span>{submitting ? "Sending…" : props.submitLabel}</span>
                      </button>
                    </div>
                  </form>
                )}
              </div>
            </div>,
            document.body,
          )
        : null}
    </>
  );
}
