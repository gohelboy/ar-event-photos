import { useEffect, useState } from "react";
import { Link, useNavigate, useOutletContext } from "react-router-dom";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { CalendarDays, ChevronRight, ImagePlus, Plus, Video } from "lucide-react";
import { toast } from "sonner";
import AdminShell from "../components/AdminShell.jsx";
import Button from "../components/Button.jsx";
import StatusBadge from "../components/StatusBadge.jsx";
import { createEvent, listEvents } from "../api/events.js";
import { queryKeys } from "../api/queries.js";
import { formatEventDate, photoCountLabel } from "../lib/format.js";
import { setPageMeta } from "../lib/seo.js";

function EventThumbnails({ photos }) {
  const preview = photos.slice(0, 3);
  if (!preview.length) {
    return (
      <div className="grid h-24 place-items-center rounded-2xl bg-paper-2 text-muted sm:h-36">
        <ImagePlus size={28} aria-hidden="true" />
      </div>
    );
  }

  return (
    <div className="grid h-24 grid-cols-3 gap-2 sm:h-36">
      {preview.map((photo, index) => (
        <img
          key={photo.id}
          src={photo.url}
          alt=""
          width={photo.width || 320}
          height={photo.height || 240}
          loading="lazy"
          decoding="async"
          className={`h-24 w-full rounded-2xl object-cover sm:h-36 ${preview.length === 1 ? "col-span-3" : ""} ${preview.length === 2 && index === 0 ? "col-span-2" : ""}`}
        />
      ))}
    </div>
  );
}

export default function EventList() {
  const { onLogout } = useOutletContext();
  const navigate = useNavigate();
  const queryClient = useQueryClient();
  const [name, setName] = useState("");
  const eventsQuery = useQuery({
    queryKey: queryKeys.events,
    queryFn: listEvents,
  });
  const create = useMutation({
    mutationFn: createEvent,
    onSuccess: (created) => {
      queryClient.invalidateQueries({ queryKey: queryKeys.events });
      toast.success("Event created");
      navigate(`/admin/${created.id}`);
    },
    onError: (error) => toast.error(error.message),
  });

  useEffect(() => {
    setPageMeta({
      title: "Events · AR Photo Magnet",
      description:
        "Create an event, add photos and one video, then share a guest QR code.",
      robots: "noindex,nofollow",
      path: "/",
    });
  }, []);

  const events = eventsQuery.data?.events || [];

  const onCreate = (event) => {
    event.preventDefault();
    if (!name.trim() || create.isPending) return;
    create.mutate(name);
  };

  return (
    <AdminShell onLogout={onLogout} title="Events">
      <div className="flex flex-col gap-5 lg:flex-row lg:items-end lg:justify-between">
        <div className="min-w-0">
          <p className="text-sm font-semibold uppercase tracking-[0.18em] text-copper">
            Studio
          </p>
          <h1 className="font-display mt-2 text-4xl sm:text-5xl">Events</h1>
          <p className="mt-3 max-w-xl text-muted">
            Create an event, add photos and one video, then share the QR code
            with guests.
          </p>
        </div>
        <form
          className="surface flex w-full flex-col gap-3 p-4 sm:flex-row sm:items-end lg:max-w-xl"
          onSubmit={onCreate}
        >
          <label className="grid flex-1 gap-2 text-sm font-medium">
            Event name
            <input
              name="eventName"
              value={name}
              onChange={(event) => setName(event.target.value)}
              placeholder="Wedding reception…"
              maxLength={80}
              autoComplete="off"
              className="min-h-12 rounded-2xl border border-line bg-paper px-4"
            />
          </label>
          <Button
            type="submit"
            className="w-full sm:w-auto"
            disabled={!name.trim() || create.isPending}
          >
            <Plus size={16} aria-hidden="true" />
            {create.isPending ? "Creating…" : "Create event"}
          </Button>
        </form>
      </div>

      {eventsQuery.isLoading ? (
        <div className="mt-6 grid gap-4 md:grid-cols-2">
          {[0, 1].map((item) => (
            <div
              key={item}
              className="h-48 animate-pulse rounded-3xl bg-paper-2"
            />
          ))}
        </div>
      ) : null}

      {eventsQuery.error ? (
        <p className="mt-6 text-danger" aria-live="polite">
          {eventsQuery.error.message}
        </p>
      ) : null}

      {!eventsQuery.isLoading && !events.length ? (
        <section className="surface mt-6 border-dashed px-5 py-12 text-center">
          <ImagePlus
            className="mx-auto text-copper"
            size={36}
            aria-hidden="true"
          />
          <h2 className="font-display mt-4 text-3xl">No events yet</h2>
          <p className="mx-auto mt-3 max-w-md text-muted">
            Create the first event to upload photos, add a video, and generate a
            guest QR code.
          </p>
        </section>
      ) : null}

      <section className="mt-6 grid gap-3 md:grid-cols-2 md:gap-4">
        {events.map((item) => (
          <Link
            key={item.id}
            to={`/admin/${item.id}`}
            className="surface p-4 text-ink no-underline transition-[background-color] duration-150 hover:bg-paper"
          >
            <EventThumbnails photos={item.photos || []} />
            <div className="mt-4 flex items-start justify-between gap-3">
              <div className="min-w-0">
                <h2 className="font-display break-words text-2xl">
                  {item.name}
                </h2>
                <p className="mt-2 flex flex-wrap items-center gap-x-3 gap-y-1 text-sm text-muted">
                  <span className="inline-flex items-center gap-1">
                    <CalendarDays size={14} aria-hidden="true" />
                    {formatEventDate(item.createdAt)}
                  </span>
                  <span className="inline-flex items-center gap-1">
                    <ImagePlus size={14} aria-hidden="true" />
                    {photoCountLabel((item.photos || []).length)}
                  </span>
                  <span className="inline-flex items-center gap-1">
                    <Video size={14} aria-hidden="true" />
                    {item.video ? "Video added" : "No video"}
                  </span>
                </p>
              </div>
              <div className="flex items-center gap-2">
                <StatusBadge
                  ready={item.ready}
                  readyLabel="Ready"
                  pendingLabel="Setup"
                />
                <ChevronRight
                  className="text-muted md:hidden"
                  size={18}
                  aria-hidden="true"
                />
              </div>
            </div>
          </Link>
        ))}
      </section>
    </AdminShell>
  );
}
