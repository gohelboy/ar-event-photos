import { useMutation } from "@tanstack/react-query";
import { toast } from "sonner";
import { deletePhoto } from "../api/events.js";
import Button from "../components/Button.jsx";
import Sheet from "../components/Sheet.jsx";

const ADVICE = {
  good: "Phones will find this photo easily.",
  fair: "Phones should find this photo. Print it clearly and keep it in good light.",
  poor: "Phones will struggle with this photo, because it has large plain areas. Choose one with more detail.",
};

export default function PhotoSheet({ eventId, photo, save, onClose }) {
  const remove = useMutation({
    mutationFn: () => deletePhoto(eventId, photo.id),
    onSuccess: (event) => {
      onClose();
      save(event);
    },
    onError: (error) => toast(error.message),
  });
  return (
    <Sheet open={Boolean(photo)} title={photo?.name} onClose={onClose}>
      {photo ? (
        <>
          <img
            src={photo.url}
            alt={photo.name}
            width={photo.width}
            height={photo.height}
            className="mx-auto max-h-[52dvh] w-auto"
          />
          <p className="mt-4">{ADVICE[photo.quality] || "Still getting this photo ready."}</p>
          <Button variant="secondary" className="mt-5 w-full" disabled={remove.isPending} onClick={() => remove.mutate()}>
            {remove.isPending ? "Removing…" : "Remove this photo"}
          </Button>
        </>
      ) : null}
    </Sheet>
  );
}
