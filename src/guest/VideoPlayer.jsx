import { X } from "lucide-react";
import { useEffect, useRef } from "react";
import { play } from "../ar/player.js";
import { IconButton } from "../components/Button.jsx";

// Shows the same video the camera uses, so it carries on from where it was.
export default function VideoPlayer({ player, onClose }) {
  const dialog = useRef(null);
  const stage = useRef(null);

  useEffect(() => {
    const element = dialog.current;
    stage.current.append(player);
    player.controls = true;
    element.showModal();
    play(player);
    return () => {
      player.pause();
      player.controls = false;
      document.body.append(player);
      element.close();
    };
  }, [player]);

  return (
    <dialog
      ref={dialog}
      aria-label="Event video"
      className="player m-0 size-full max-h-none max-w-none bg-black"
      onCancel={(event) => {
        event.preventDefault();
        onClose();
      }}
    >
      <div ref={stage} className="absolute inset-0 pb-[env(safe-area-inset-bottom)]" />
      <div className="safe-top absolute top-0 left-4">
        <IconButton label="Close video" className="bg-black/70 text-white" onClick={onClose}>
          <X aria-hidden="true" />
        </IconButton>
      </div>
    </dialog>
  );
}
