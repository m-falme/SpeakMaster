import Image from "next/image";

/**
 * A photograph that fills its frame, cropped as on the signed-off screens.
 * The frame must be positioned. The words beside it say what it shows, so the
 * photograph itself is decorative.
 */
export function Photo({
  src,
  at,
  width,
  first = false,
}: {
  src: string;
  /** Which part of the photograph stays in view, as a CSS `object-position`. */
  at: string;
  /** How wide the photograph is drawn, in CSS pixels, before cropping. */
  width: number;
  /** True for the main picture on a page, so it loads straight away. */
  first?: boolean;
}) {
  return (
    <Image
      fill
      alt=""
      className="photo"
      src={src}
      sizes={`${width}px`}
      style={{ objectPosition: at }}
      preload={first}
    />
  );
}
