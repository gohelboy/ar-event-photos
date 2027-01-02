import clsx from "clsx";

const TILTS = [-2.2, 1.6, -0.8, 2.4, -1.6, 0.9];
const MAGNETS = ["var(--color-red)", "var(--color-yellow)", "var(--color-blue)"];

// A photo print held up by a magnet. The index varies the tilt and the colour.
export default function Print({ photo, index = 0, className, imageClass, children }) {
  return (
    <span className={clsx("relative block", className)} style={{ rotate: `${TILTS[index % TILTS.length]}deg` }}>
      <span className="snap relative block" style={{ "--order": index }}>
        <img
          src={photo.thumb}
          alt=""
          width={photo.width}
          height={photo.height}
          className={clsx("print", imageClass)}
        />
        <span
          className="magnet absolute -top-2 left-1/2 -translate-x-1/2"
          style={{ "--magnet": MAGNETS[index % MAGNETS.length] }}
        />
        {children}
      </span>
    </span>
  );
}
