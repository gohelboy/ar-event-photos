import { ImagePlus, Play } from "lucide-react";
import FileButton from "../components/FileButton.jsx";
import { VIDEO_TYPES } from "../media/prepareVideo.js";
import { PHOTO_TYPES } from "../media/resizePhoto.js";

const BLANKS = ["-rotate-4", "rotate-2 translate-y-1", "rotate-5 max-[360px]:hidden"];

// Blank prints, already pinned up and waiting for a picture.
export function EmptyPrints({ onFiles, children }) {
  return (
    <FileButton accept={PHOTO_TYPES} multiple onFiles={onFiles} className="group mt-4 block w-fit rounded-lg">
      <span className="flex gap-4 pt-1 pl-1">
        {BLANKS.map((tilt, index) => (
          <span key={tilt} className={`relative ${tilt}`}>
            <span className="print grid h-30 w-24 place-items-center bg-[#dfe7e4] text-[#10312b] transition-transform duration-200 group-hover:-translate-y-1">
              {index ? null : <ImagePlus size={34} aria-hidden="true" />}
            </span>
            <span className="magnet absolute -top-2 left-1/2 -translate-x-1/2" />
          </span>
        ))}
      </span>
      <span className="mt-5 block text-lg font-bold underline underline-offset-4">Add photos</span>
      <span className="block text-soft">{children}</span>
    </FileButton>
  );
}

export function EmptyVideo({ onFiles }) {
  return (
    <FileButton accept={VIDEO_TYPES} onFiles={onFiles} className="group mt-3 flex w-fit items-center gap-5 rounded-lg">
      <span className="print grid h-24 w-38 shrink-0 place-items-center bg-[#10312b] text-white">
        <Play size={36} fill="currentColor" strokeWidth={0} className="transition-transform duration-200 group-hover:scale-115" aria-hidden="true" />
      </span>
      <span>
        <span className="block text-lg font-bold underline underline-offset-4">Choose the video</span>
        <span className="block text-soft">One video for every photo.</span>
      </span>
    </FileButton>
  );
}
