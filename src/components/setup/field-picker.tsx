"use client";

import { Fragment, useId, useState } from "react";
import { Arrow } from "@/components/arrow";
import {
  areas,
  branches,
  pathForArea,
  pathParts,
  specialisms,
  type FieldChoice,
  type FieldPath,
} from "@/lib/fields";
import { MAX_FIELD_LENGTH } from "@/lib/profile";

const OTHER = "other";

/** Browse the short list of fields, or type any other one. */
export function FieldPicker({
  choice,
  onChange,
  label,
  placeholder,
  invalid,
  showPath = false,
}: {
  choice: FieldChoice;
  onChange: (choice: FieldChoice) => void;
  /** What the typed answer is, for screen readers. */
  label: string;
  placeholder: string;
  invalid: boolean;
  showPath?: boolean;
}) {
  const name = useId();
  const [typed, setTyped] = useState(choice.mode === "type" ? choice.text : "");
  const [cameFromList, setCameFromList] = useState(false);
  const { path } = choice;

  function typeFreely(fromList: boolean) {
    setCameFromList(fromList);
    onChange({ mode: "type", path, text: typed });
  }

  function browse(next: FieldPath) {
    onChange({ mode: "browse", path: next });
  }

  function level(options: readonly string[], pick: (value: string) => FieldPath) {
    return {
      onChange: (event: React.ChangeEvent<HTMLSelectElement>) => {
        const { value } = event.target;
        if (value === OTHER) typeFreely(true);
        else browse(pick(value));
      },
      children: (
        <>
          {options.map((option) => (
            <option key={option}>{option}</option>
          ))}
          <option value={OTHER}>Other (type freely)</option>
        </>
      ),
    };
  }

  const area = level(areas(), pathForArea);
  const branch = level(branches(path.area), (value) => ({
    ...path,
    branch: value,
    specialism: "",
  }));
  const specialism = level(specialisms(path.area, path.branch), (value) => ({
    ...path,
    specialism: value,
  }));

  return (
    <>
      <div className="segments">
        <label>
          <input
            type="radio"
            className="choice-input"
            name={name}
            checked={choice.mode === "browse"}
            onChange={() => browse(path)}
          />
          Browse Hierarchy
        </label>
        <label>
          <input
            type="radio"
            className="choice-input"
            name={name}
            checked={choice.mode === "type"}
            onChange={() => typeFreely(false)}
          />
          Type Freely
        </label>
      </div>

      {choice.mode === "browse" ? (
        <div className="levels">
          <select className="select" aria-label="Area" value={path.area} onChange={area.onChange}>
            {area.children}
          </select>
          <select
            className="select"
            aria-label="Branch"
            value={path.branch}
            onChange={branch.onChange}
          >
            {branch.children}
          </select>
          <select
            className={path.specialism ? "select" : "select select-empty"}
            aria-label="Specialism, optional"
            value={path.specialism}
            onChange={specialism.onChange}
          >
            <option value="">Any specialism (optional)</option>
            {specialism.children}
          </select>
        </div>
      ) : (
        <textarea
          className="text-area"
          rows={1}
          maxLength={MAX_FIELD_LENGTH}
          aria-label={label}
          aria-invalid={invalid}
          placeholder={placeholder}
          // Only after "Other" in a list, so arrow keys on the tabs keep focus.
          autoFocus={cameFromList}
          value={choice.text}
          onChange={(event) => {
            setTyped(event.target.value);
            onChange({ mode: "type", path, text: event.target.value });
          }}
        />
      )}

      {showPath && choice.mode === "browse" && (
        <p className="path-line">
          Interviewing for:{" "}
          <b>
            {pathParts(path).map((part, index) => (
              <Fragment key={index}>
                {index > 0 && (
                  <>
                    {" "}
                    <Arrow label="→" />{" "}
                  </>
                )}
                {part}
              </Fragment>
            ))}
          </b>
        </p>
      )}
    </>
  );
}
