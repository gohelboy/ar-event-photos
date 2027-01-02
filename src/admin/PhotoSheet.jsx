import { useMutation } from "@tanstack/react-query";
import { useEffect, useState } from "react";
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
  const [sure, setSure] = useState(false);
  useEffect(() => setSure(false), [photo?.id]);
  const remove = useMutation({
    mutationFn: () => deletePhoto(eventId, photo.id),
    onSuccess: (event) => {
      onClose();
      save(event);
      toast("Photo removed");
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
          {sure ? (
            <>
              <p className="mt-5 font-bold">Remove it? Prints of this photo will stop playing the video.</p>
              <div className="mt-3 grid grid-cols-2 gap-2.5">
                <Button variant="secondary" onClick={() => setSure(false)}>Keep it</Button>
                <Button disabled={remove.isPending} onClick={() => remove.mutate()}>
                  {remove.isPending ? "Removing…" : "Remove"}
                </Button>
              </div>
            </>
          ) : (
            <Button variant="secondary" className="mt-5 w-full" onClick={() => setSure(true)}>Remove this photo</Button>
          )}
        </>
      ) : null}
    </Sheet>
  );
}
