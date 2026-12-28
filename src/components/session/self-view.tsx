"use client";

/** The user's own camera, mirrored. It is only shown, never recorded or analysed. */
export function SelfView({ stream }: { stream: MediaStream }) {
  return (
    <video
      ref={(video) => {
        if (video && video.srcObject !== stream) video.srcObject = stream;
      }}
      autoPlay
      muted
      playsInline
      aria-label="Your camera self-view"
    />
  );
}
