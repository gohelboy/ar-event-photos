import { useQuery } from "@tanstack/react-query";
import { LogOut, Plus } from "lucide-react";
import { useEffect, useState } from "react";
import { Link, useOutletContext } from "react-router-dom";
import { listEvents } from "../api/events.js";
import BrandMark from "../components/BrandMark.jsx";
import Button, { buttonClass, IconButton } from "../components/Button.jsx";
import InstallApp from "../components/InstallApp.jsx";
import { STATUS, typeOf } from "../eventTypes.js";
import SamplePrints from "./SamplePrints.jsx";

const SEARCH_FROM = 9;
const PILE = ["-rotate-4", "rotate-3 translate-y-1", "-rotate-2"];

const NewEventLink = ({ className }) => (
  <Link to="/new" className={buttonClass("primary", className)}><Plus aria-hidden="true" /> New event</Link>
);

// Each event is a little door, dressed like its own page.
function EventDoor({ event }) {
  const photos = event.photos.slice(0, event.photos.length > 2 ? 3 : 2);
  return (
    <li>
      <Link
        to={`/admin/${event.id}`}
        data-look={typeOf(event.type).id}
        className={`group relative flex h-full min-h-68 flex-col overflow-hidden rounded-2xl bg-enamel px-3 pb-4 min-[380px]:px-4 text-ink inset-ring-2 inset-ring-ink/15 transition-transform duration-200 hover:-translate-y-1 sm:min-h-76 ${event.live ? "" : "saturate-40"}`}
      >
        <span className="decor -mx-3 block min-[380px]:-mx-4 shrink-0 [--decor-height:56px]" />
        <span className="flex flex-1 items-center justify-center py-4">
          {photos.map((photo, index) => (
            <span key={photo.id} className={`relative -mx-1.5 transition-transform duration-200 group-hover:rotate-0 ${PILE[index]}`}>
              <img src={photo.thumb} alt="" className="print h-24 w-19 border-4 object-cover sm:h-28 sm:w-22" />
              <span className="magnet absolute -top-2 left-1/2 -translate-x-1/2 [--pin-size:22px]" />
            </span>
          ))}
        </span>
        <span className="line-clamp-3 font-display text-base leading-[1.15] font-extrabold wrap-break-word hyphens-auto [font-synthesis:none] [hyphenate-limit-chars:10] min-[340px]:text-lg min-[380px]:text-xl sm:text-2xl">
          {event.name}
        </span>
        <span className="mt-1 leading-snug text-soft">{STATUS[event.status]}</span>
      </Link>
    </li>
  );
}

function FirstEvent() {
  return (
    <section className="my-auto grid items-center gap-x-14 gap-y-8 py-8 lg:grid-cols-[26rem_1fr]">
      <div>
        <h1 className="text-[clamp(2.5rem,11vw,3.75rem)]">Make your photos play</h1>
        <ol className="mt-5 grid max-w-[36ch] list-decimal gap-2.5 pl-6 text-lg">
          <li>Add the photos you will print, and one video.</li>
          <li>Put the QR code where guests can see it.</li>
          <li>They point a phone at a photo, and the video plays on it.</li>
        </ol>
        <NewEventLink className="mt-7 max-sm:hidden sm:w-72" />
      </div>
      <SamplePrints className="order-first h-[27dvh] max-lg:short:hidden lg:order-none lg:h-[min(540px,70dvh)]" />
    </section>
  );
}

export default function EventList() {
  const { onSignOut } = useOutletContext();
  const [search, setSearch] = useState("");
  const query = useQuery({ queryKey: ["events"], queryFn: listEvents, staleTime: 0 });
  useEffect(() => {
    document.title = "Your events";
  }, []);

  const events = query.data || [];
  const term = search.trim().toLowerCase();
  const shown = events.filter((event) => event.name.toLowerCase().includes(term));

  return (
    <div className="flex min-h-dvh flex-col">
      <header className="page safe-top flex items-center justify-between gap-2">
        <BrandMark />
        <div className="flex shrink-0 items-center gap-1">
          <InstallApp />
          <IconButton label="Sign out" className="-mr-3 hover:bg-enamel-deep" onClick={onSignOut}>
            <LogOut aria-hidden="true" />
          </IconButton>
        </div>
      </header>
      <main className="page flex flex-1 flex-col pb-10">
        {query.isSuccess && !events.length ? (
          <FirstEvent />
        ) : (
          <>
            <div className="mt-9 flex flex-wrap items-center justify-between gap-4">
              <h1 className="text-[clamp(2.5rem,10vw,3.75rem)]">Your events</h1>
              <div className={`flex gap-4 max-sm:w-full ${events.length < SEARCH_FROM ? "max-sm:hidden" : ""}`}>
                {events.length >= SEARCH_FROM ? (
                  <input
                    type="search"
                    aria-label="Find an event"
                    placeholder="Find an event"
                    value={search}
                    onChange={(event) => setSearch(event.target.value)}
                    className="field sm:w-56"
                  />
                ) : null}
                <NewEventLink className="max-sm:hidden" />
              </div>
            </div>
            {query.isLoading ? <p role="status" className="mt-6 text-lg text-soft">Opening…</p> : null}
            {query.error ? (
              <div className="mt-6 grid justify-items-start gap-4">
                <p role="alert" className="text-lg font-bold">{query.error.message}</p>
                <Button variant="secondary" onClick={() => query.refetch()}>Try again</Button>
              </div>
            ) : null}
            <ul className="mt-6 grid grid-cols-2 gap-4 sm:grid-cols-3 sm:gap-5 lg:grid-cols-4">
              {shown.map((event) => <EventDoor key={event.id} event={event} />)}
            </ul>
            {events.length && !shown.length ? <p>No event is called “{search.trim()}”.</p> : null}
          </>
        )}
      </main>
      <div className="safe-bottom sticky bottom-0 bg-enamel-deep pt-4 sm:hidden">
        <div className="page"><NewEventLink className="w-full" /></div>
      </div>
    </div>
  );
}
