"use client";

import { useEffect, useRef, useState, type ChangeEvent } from "react";
import { notBuiltYet } from "@/lib/later";
import {
  checkTextFile,
  loadItem,
  MAX_TEXT_LENGTH,
  removeItem,
  saveItem,
  type LocalItem,
  type LocalItemKind,
} from "@/lib/local-items";

const STORAGE_PROBLEM =
  "This browser did not allow local storage, so nothing was saved. Private windows can cause this.";

type Message = { text: string; error?: boolean };

/** Paste or upload text that is kept in this browser and can be removed. */
export function LocalText({
  scope,
  kind,
  title,
  placeholder,
}: {
  scope: string;
  kind: LocalItemKind;
  title: string;
  placeholder: string;
}) {
  const [saved, setSaved] = useState<LocalItem | null>(null);
  const [editing, setEditing] = useState(false);
  const [draft, setDraft] = useState("");
  const [message, setMessage] = useState<Message | null>(null);
  const filePicker = useRef<HTMLInputElement>(null);

  useEffect(() => {
    let current = true;
    loadItem(scope, kind).then(
      (item) => current && setSaved(item),
      () => current && setMessage({ text: STORAGE_PROBLEM, error: true }),
    );
    return () => {
      current = false;
    };
  }, [scope, kind]);

  const fail = (text: string) => setMessage({ text, error: true });

  async function save(text: string, fileName: string | null) {
    if (!text.trim()) return fail("There is no text to save yet.");
    if (text.trim().length > MAX_TEXT_LENGTH) return fail("This text is too long to save.");
    try {
      setSaved(await saveItem(scope, kind, { text, fileName }));
      setEditing(false);
      setDraft("");
      setMessage({ text: "Saved in this browser." });
    } catch {
      fail(STORAGE_PROBLEM);
    }
  }

  async function readFile(event: ChangeEvent<HTMLInputElement>) {
    const file = event.target.files?.[0];
    event.target.value = ""; // So the same file can be chosen again.
    if (!file) return;

    const check = checkTextFile(file);
    if (check === "pdf") {
      return fail(`${notBuiltYet("pdfText")} Paste the text or choose a .txt file for now.`);
    }
    if (check === "unsupported") return fail("Choose a .txt file, or paste the text.");
    if (check === "too-large") return fail("This file is too large. Paste the part that matters.");
    try {
      await save(await file.text(), file.name);
    } catch {
      fail("This file could not be read. Try pasting the text.");
    }
  }

  async function remove() {
    try {
      await removeItem(scope, kind);
      setSaved(null);
      setMessage({ text: "Removed from this browser." });
    } catch {
      fail("This could not be removed. Try again.");
    }
  }

  return (
    <div className="material" role="group" aria-label={title}>
      <div className="material-head">
        <h3>{title}</h3>
        <span>Upload or paste</span>
      </div>

      {saved && !editing ? (
        <>
          <div className="file-row">
            <span className="file-icon file-icon-text" aria-hidden="true">
              TXT
            </span>
            <div>
              <b>{saved.fileName ?? "Pasted text"}</b>
              {saved.text.length.toLocaleString("en-GB")} characters
            </div>
            <span className="file-saved" aria-hidden="true">
              ✓
            </span>
          </div>
          <div className="material-actions">
            <button
              type="button"
              className="link-btn"
              aria-label={`Replace ${title}`}
              onClick={() => {
                setDraft(saved.text);
                setEditing(true);
                setMessage(null);
              }}
            >
              Replace
            </button>
            <button
              type="button"
              className="link-btn"
              aria-label={`Remove ${title}`}
              onClick={remove}
            >
              Remove
            </button>
          </div>
        </>
      ) : (
        <>
          <textarea
            className="text-area"
            rows={4}
            aria-label={`${title} text`}
            placeholder={placeholder}
            value={draft}
            onChange={(event) => setDraft(event.target.value)}
          />
          <div className="material-actions">
            <button type="button" className="mini-btn" onClick={() => save(draft, null)}>
              Save
            </button>
            <button type="button" className="link-btn" onClick={() => filePicker.current?.click()}>
              Choose file
            </button>
            {editing && (
              <button
                type="button"
                className="link-btn"
                onClick={() => {
                  setEditing(false);
                  setDraft("");
                  setMessage(null);
                }}
              >
                Cancel
              </button>
            )}
          </div>
        </>
      )}

      <input
        ref={filePicker}
        type="file"
        accept=".txt,.pdf,text/plain,application/pdf"
        aria-label={`Choose a file for ${title}`}
        hidden
        onChange={readFile}
      />
      <div role="status">
        {message && (
          <p className="material-message" data-error={message.error ?? false}>
            {message.text}
          </p>
        )}
      </div>
    </div>
  );
}

/** The settled privacy wording. Keep it exactly as written. */
export function LocalTextNote() {
  return (
    <p className="note note-local note-gap">
      Saved in this browser, not in your account. To tailor this session, the text is sent to the
      coaching service.
    </p>
  );
}
