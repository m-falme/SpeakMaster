"use client";

import { useState } from "react";
import { useNotice } from "@/components/notice";
import type { Person } from "@/lib/rooms";
import { resizeSeats, toggleSeat, type SeatRules } from "@/lib/seats";

/** Who sits around the table, within the room's limits. */
export function useSeats({
  people,
  rules,
  noun,
}: {
  people: readonly Person[];
  rules: SeatRules;
  /** Plural and lower case, such as "judges". */
  noun: string;
}) {
  const notify = useNotice();
  const everyone = people.map(({ id }) => id);
  const [selected, setSelected] = useState<string[]>(everyone.slice(0, rules.initial));
  const [surprised, setSurprised] = useState(false);
  const { min, max, chairId } = rules;

  function pick(id: string) {
    // Leaving Surprise Me brings back the earlier choice.
    if (surprised) {
      setSurprised(false);
      if (selected.includes(id)) return;
    }
    const change = toggleSeat(selected, id, rules);
    setSelected(change.selected);
    if (change.refused === "chair") {
      const chair = people.find((person) => person.id === chairId);
      notify(`${chair?.name} chairs this session, so that seat stays filled.`);
    } else if (change.refused) {
      notify(
        min === max
          ? `This room always seats ${min} ${noun}.`
          : `This room seats ${min} to ${max} ${noun}.`,
      );
    }
  }

  return {
    selected,
    surprised,
    pick,
    setSurprised,
    resize: (count: number) => {
      setSurprised(false);
      setSelected(resizeSeats(selected, count, everyone, chairId));
    },
  };
}
