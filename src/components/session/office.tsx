import { Photo } from "@/components/photo";
import { portraitOf, type Person } from "@/lib/rooms";

/** Wanjiku is the only interviewer with signed-off photographs in the office. */
export const hasOfficePhotos = ({ id }: Person) => id === "wanjiku-mwangi";

/** The view across the desk: the interviewer greets, then listens. */
export function Office({ interviewer, listening }: { interviewer: Person; listening: boolean }) {
  if (!hasOfficePhotos(interviewer)) {
    const portrait = portraitOf(interviewer);
    return (
      <div className="office">
        <div className="office-blur">
          <Photo src={portrait} at="50% 20%" width={700} first />
        </div>
        <div className="office-portrait">
          <Photo src={portrait} at="50% 20%" width={900} first />
        </div>
        <div className="office-shade" />
      </div>
    );
  }
  // Both are loaded at the start, so the change still works without internet.
  return (
    <div className="office">
      <Photo src="/rooms/interview.jpg" at="50% 30%" width={1920} first />
      <div className="office-listening" data-shown={listening}>
        <Photo src="/rooms/interview_listening.jpg" at="50% 30%" width={1920} first />
      </div>
      <div className="office-shade" />
    </div>
  );
}
