import { useMutation, useQueryClient } from "@tanstack/react-query";
import { useState } from "react";
import { useNavigate } from "react-router-dom";
import { toast } from "sonner";
import { deleteEvent, updateEvent } from "../api/events.js";
import Button from "../components/Button.jsx";
import Sheet from "../components/Sheet.jsx";
import { typeOf } from "../eventTypes.js";
import TypePicker from "./TypePicker.jsx";

const onError = (error) => toast(error.message);

function Settings({ event, save, onClose, deleting, setDeleting }) {
  const navigate = useNavigate();
  const queryClient = useQueryClient();
  const [name, setName] = useState(event.name);
  const [type, setType] = useState(typeOf(event.type).id);
  const [message, setMessage] = useState(event.message);
  const update = useMutation({
    mutationFn: (changes) => updateEvent(event.id, changes),
    onSuccess: (next, changes) => {
      save(next);
      toast(changes.live === undefined ? "Saved" : next.live ? "Guests can open this event again" : "Paused. Guests can't open it until you resume.");
      onClose();
    },
    onError,
  });
  const remove = useMutation({
    mutationFn: () => deleteEvent(event.id),
    onSuccess: () => {
      queryClient.removeQueries({ queryKey: ["events"] });
      toast("Event deleted");
      navigate("/", { replace: true });
    },
    onError,
  });

  if (deleting) {
    return (
      <>
        <p className="text-lg">
          This deletes the photos, the video, and the page guests open. The QR code stops working. You can't undo it.
        </p>
        <div className="mt-6 grid gap-2.5">
          <Button disabled={remove.isPending} onClick={() => remove.mutate()}>
            {remove.isPending ? "Deleting…" : `Delete ${event.name}`}
          </Button>
          <Button variant="secondary" onClick={() => setDeleting(false)}>Keep it</Button>
        </div>
      </>
    );
  }
  return (
    <>
      <form
        className="grid gap-2"
        onSubmit={(submit) => {
          submit.preventDefault();
          update.mutate({ name, type, message });
        }}
      >
        <label htmlFor="event-name" className="font-bold">Event name</label>
        <input id="event-name" value={name} onChange={(change) => setName(change.target.value)} maxLength={80} required pattern=".*\S.*" className="field" />
        <div className="mt-3"><TypePicker value={type} onChange={setType} /></div>
        <label htmlFor="event-message" className="mt-3 font-bold">Note to guests, if you like</label>
        <textarea
          id="event-message"
          value={message}
          onChange={(change) => setMessage(change.target.value)}
          maxLength={200}
          rows={3}
          placeholder={typeOf(type).note}
          className="field"
        />
        <Button type="submit" className="mt-3" disabled={update.isPending}>{update.isPending ? "Saving…" : "Save"}</Button>
      </form>
      <p className="mt-6 text-soft">
        {event.live
          ? "Pausing closes the guest page for now. Nothing is deleted."
          : "This event is paused, so guests can't open it."}
      </p>
      <div className="mt-3 grid grid-cols-2 gap-2.5">
        <Button variant="secondary" disabled={update.isPending} onClick={() => update.mutate({ live: !event.live })}>
          {event.live ? "Pause" : "Resume"}
        </Button>
        <Button variant="secondary" onClick={() => setDeleting(true)}>Delete</Button>
      </div>
    </>
  );
}

export default function SettingsSheet({ open, event, save, onClose }) {
  const [deleting, setDeleting] = useState(false);
  const close = () => {
    setDeleting(false);
    onClose();
  };
  return (
    <Sheet open={open} title={deleting ? "Delete this event?" : "Event settings"} onClose={close}>
      <Settings event={event} save={save} onClose={close} deleting={deleting} setDeleting={setDeleting} />
    </Sheet>
  );
}
