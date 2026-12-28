"use client";

import { useEffect, useEffectEvent } from "react";
import { Photo } from "@/components/photo";
import { portraitOf, type Person } from "@/lib/rooms";
import { hasOfficePhotos } from "./office";

const OPENING_MS = 3200;

export function InterviewDoor({
  interviewer,
  onOpen,
}: {
  interviewer: Person;
  onOpen: () => void;
}) {
  const open = useEffectEvent(onOpen);
  useEffect(() => {
    const timer = setTimeout(() => open(), OPENING_MS);
    return () => clearTimeout(timer);
  }, []);

  return (
    <div className="door-opening">
      {hasOfficePhotos(interviewer) ? (
        <div className="door-photo">
          <Photo src="/rooms/interview_door.jpg" at="50% 50%" width={1920} first />
        </div>
      ) : (
        // Only Wanjiku was photographed in the office, so the closed door swings
        // open onto the chosen interviewer's own portrait instead.
        <div className="door-swing">
          <Photo src="/rooms/door_closed.jpg" at="50% 50%" width={1920} first />
          <div className="door-beyond">
            <Photo src={portraitOf(interviewer)} at="50% 18%" width={700} first />
          </div>
          <div className="door-leaf door-leaf-left">
            <Photo src="/rooms/door_closed.jpg" at="50% 50%" width={1920} first />
          </div>
          <div className="door-leaf door-leaf-right">
            <Photo src="/rooms/door_closed.jpg" at="50% 50%" width={1920} first />
          </div>
        </div>
      )}
      <div className="door-vignette" />

      <p className="door-chip">
        <span className="mono">ROOM 01</span>
        <span>Interviews · One-on-One</span>
        <span className="chip-line" aria-hidden="true">
          |
        </span>
        <span>{interviewer.name} is ready</span>
      </p>
      <div className="door-caption" role="status">
        <h1 className="display">Opening the interview office…</h1>
        <p>Stepping in. You will sit across from one interviewer. No audience.</p>
        <div className="door-progress" aria-hidden="true">
          <i style={{ animationDuration: `${OPENING_MS}ms` }} />
        </div>
      </div>
    </div>
  );
}
