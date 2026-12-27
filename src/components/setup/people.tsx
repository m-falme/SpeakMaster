"use client";

import { useId } from "react";
import { useNotice } from "@/components/notice";
import { Photo } from "@/components/photo";
import { notBuiltYet } from "@/lib/later";
import { FOURTH_PANELLIST, portraitOf, type Person } from "@/lib/rooms";

type Surprise = { tag: string; about: string };

type PeopleProps = {
  people: readonly Person[];
  selected: readonly string[];
  /** One person across the desk, or several around the table. */
  choose: "one" | "several";
  layout?: "interview" | "board";
  chair?: { id: string; badge: string };
  surprise: Surprise;
  /** Surprise Me sits on top of the current choice, which is kept underneath. */
  surprised: boolean;
  onSurprise: (surprised: boolean) => void;
  onPick: (id: string) => void;
};

export function People({
  people,
  selected,
  choose,
  layout,
  chair,
  surprise,
  surprised,
  onSurprise,
  onPick,
}: PeopleProps) {
  const name = useId();
  const notify = useNotice();
  const type = choose === "one" ? "radio" : "checkbox";

  return (
    <div className={layout ? `people people-${layout}` : "people"}>
      {people.map((person) => (
        <div key={person.id} className="person">
          <label>
            <input
              type={type}
              name={name}
              className="choice-input"
              checked={!surprised && selected.includes(person.id)}
              onChange={() => onPick(person.id)}
            />
            {person.id === chair?.id && <span className="chair-badge">{chair.badge}</span>}
            {person.id === FOURTH_PANELLIST.id ? (
              <NoPortrait />
            ) : (
              <span className="portrait">
                <Photo src={portraitOf(person)} at="50% 18%" width={300} />
              </span>
            )}
            <span className="person-text">
              <b>{person.name}</b>
              <small>{person.role}</small>
              <span className={`tone tone-${person.tone}`}>{person.tag}</span>
              <span>{person.about}</span>
            </span>
          </label>
          {person.id !== FOURTH_PANELLIST.id && (
            <button
              type="button"
              className="voice-btn"
              aria-label={`Preview Voice: ${person.name}`}
              onClick={() => notify(notBuiltYet("voicePreview"))}
            >
              ▶ Preview Voice
            </button>
          )}
        </div>
      ))}

      <div className="person person-surprise">
        <label>
          <input
            type={type}
            name={name}
            className="choice-input"
            checked={surprised}
            onChange={(event) => onSurprise(event.target.checked)}
          />
          <NoPortrait />
          <span className="person-text">
            <b>Surprise Me</b>
            <small>Picked for you</small>
            <span className="tone">{surprise.tag}</span>
            <span>{surprise.about}</span>
          </span>
        </label>
      </div>
    </div>
  );
}

/** The question mark shown when nobody in particular has been chosen. */
function NoPortrait() {
  return (
    <span className="portrait portrait-unknown" aria-hidden="true">
      <span className="display">?</span>
    </span>
  );
}
