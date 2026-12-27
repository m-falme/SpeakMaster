"use client";

import { useRef, useState, type KeyboardEvent } from "react";
import { BOARD_ROLE_CARDS } from "@/lib/rooms";

type Tab = { name: string; points: readonly { title: string; text: string }[] };

const TABS: readonly Tab[] = [
  {
    name: "How a Boardroom Flows",
    points: [
      {
        title: "The agenda sets the order",
        text: "A board meeting follows a written agenda. Each item is marked for a decision, for discussion, or for noting. You do not jump ahead of the item on the table.",
      },
      {
        title: "Items for decision",
        text: "The board is asked to approve, decline, or defer something, such as a budget or a partnership. Say your view, give the reason, and let the chair close it.",
      },
      {
        title: "Items for discussion",
        text: "No vote yet. Directors test the idea, ask what is missing, and hear other views before anyone commits.",
      },
      {
        title: "Items for noting",
        text: "Information only. You acknowledge it. You do not reopen a settled point unless something important has changed.",
      },
    ],
  },
  {
    name: "Etiquette & Phrases That Work",
    points: [
      {
        title: "Asking to speak",
        text: "Wait for a pause and speak through the chair: “Chair, may I add a point on the budget?”",
      },
      {
        title: "Disagreeing politely",
        text: "Challenge the idea, not the person: “I see it differently. My concern is the delivery date.”",
      },
      {
        title: "Asking for clarity",
        text: "Ask one short question at a time: “What happens if the funding arrives late?”",
      },
      {
        title: "Closing an item",
        text: "Say what was agreed before moving on: “So we approve the budget, and we review the risks next month.”",
      },
    ],
  },
  {
    name: "What Each Role Does",
    points: BOARD_ROLE_CARDS.map(({ title, aside, about }) => ({
      title: aside ? `${title} ${aside}` : title,
      text: about,
    })),
  },
];

export function BeginnerBriefing() {
  const dialog = useRef<HTMLDialogElement>(null);
  const tabs = useRef<HTMLDivElement>(null);
  const [current, setCurrent] = useState(0);

  function onKeyDown(event: KeyboardEvent) {
    const last = TABS.length - 1;
    const target = {
      ArrowRight: current === last ? 0 : current + 1,
      ArrowLeft: current === 0 ? last : current - 1,
      Home: 0,
      End: last,
    }[event.key];
    if (target === undefined) return;
    event.preventDefault();
    setCurrent(target);
    tabs.current?.querySelectorAll("button")[target]?.focus();
  }

  return (
    <>
      <button type="button" className="briefing-btn" onClick={() => dialog.current?.showModal()}>
        New to boardrooms? Open Beginner Briefing
      </button>

      <dialog
        ref={dialog}
        className="briefing"
        aria-labelledby="briefing-title"
        onClick={(event) => {
          // A click on the dimmed area lands on the dialog element itself.
          if (event.target === dialog.current) dialog.current.close();
        }}
      >
        <div className="briefing-head">
          <p className="eyebrow">Optional · Beginner Briefing</p>
          <h2 className="display" id="briefing-title">
            New to boardrooms?
          </h2>
          <p>A short guide in plain English. It never opens unless you ask for it.</p>
        </div>

        <div
          className="briefing-tabs"
          role="tablist"
          aria-labelledby="briefing-title"
          ref={tabs}
          onKeyDown={onKeyDown}
        >
          {TABS.map(({ name }, index) => (
            <button
              key={name}
              type="button"
              role="tab"
              id={`briefing-tab-${index}`}
              aria-controls="briefing-panel"
              aria-selected={index === current}
              tabIndex={index === current ? 0 : -1}
              onClick={() => setCurrent(index)}
            >
              {name}
            </button>
          ))}
        </div>

        <div
          className="briefing-body"
          role="tabpanel"
          id="briefing-panel"
          aria-labelledby={`briefing-tab-${current}`}
        >
          {TABS[current].points.map(({ title, text }) => (
            <div key={title}>
              <h3>{title}</h3>
              <p>{text}</p>
            </div>
          ))}
        </div>

        <div className="briefing-foot">
          <span>Three tabs: {TABS.map(({ name }) => name).join(" · ")}</span>
          <button
            type="button"
            className="btn btn-primary"
            onClick={() => dialog.current?.close()}
          >
            Got It — Close Briefing
          </button>
        </div>
      </dialog>
    </>
  );
}
