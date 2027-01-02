import { X } from "lucide-react";
import { useEffect, useId, useRef } from "react";
import { IconButton } from "./Button.jsx";

// Uses the browser's own dialog: focus stays inside, and Escape closes it.
export default function Sheet({ open, title, onClose, children }) {
  const ref = useRef(null);
  const titleId = useId();

  useEffect(() => {
    if (!open) return undefined;
    const dialog = ref.current;
    dialog.showModal();
    document.documentElement.style.overflow = "hidden";
    return () => {
      document.documentElement.style.overflow = "";
      dialog.close();
    };
  }, [open]);

  return (
    <dialog
      ref={ref}
      className="sheet"
      aria-labelledby={titleId}
      onCancel={(event) => {
        event.preventDefault();
        onClose();
      }}
      onClose={() => open && onClose()}
      onClick={(event) => event.target === ref.current && onClose()}
    >
      {open ? (
        <div className="safe-bottom px-5 pt-3">
          <div className="mb-3 flex items-center justify-between gap-3">
            <h2 id={titleId} className="min-w-0 truncate py-1 text-2xl">{title}</h2>
            <IconButton label="Close" className="-mr-3 hover:bg-ink/10" onClick={onClose}>
              <X aria-hidden="true" />
            </IconButton>
          </div>
          {children}
        </div>
      ) : null}
    </dialog>
  );
}
