import { useMutation, useQuery } from "@tanstack/react-query";
import { toast } from "sonner";
import { getGuestUrl } from "../api/events.js";
import Button, { buttonClass } from "../components/Button.jsx";
import Sheet from "../components/Sheet.jsx";
import { makeSign, qrDataUrl } from "../media/qr.js";

function save(blob, name) {
  const url = URL.createObjectURL(blob);
  const link = document.createElement("a");
  link.href = url;
  link.download = name;
  link.click();
  setTimeout(() => URL.revokeObjectURL(url), 10_000);
}

export const useGuestLink = (eventId) =>
  useQuery({
    queryKey: ["guest-url", eventId],
    queryFn: async () => {
      const url = await getGuestUrl(eventId);
      return { url, qr: await qrDataUrl(url) };
    },
    staleTime: Infinity,
  });

export default function ShareSheet({ open, event, onClose }) {
  const link = useGuestLink(event.id);
  const url = link.data?.url || "";
  const sign = useMutation({
    mutationFn: () => makeSign(event, url),
    onSuccess: (blob) => save(blob, `${event.name.replace(/[^\p{L}\p{N}]+/gu, "-")}-sign.png`),
    onError: () => toast("The sign could not be made. Try again."),
  });
  const copy = () =>
    navigator.clipboard.writeText(url).then(
      () => toast("Link copied"),
      () => toast("Press and hold the link to copy it."),
    );
  const share = () =>
    navigator.share({ title: event.name, url }).catch((error) => error.name === "AbortError" || copy());

  return (
    <Sheet open={open} title="Let guests scan this" onClose={onClose}>
      {link.error ? <p role="alert">{link.error.message}</p> : null}
      {url.startsWith("http://") ? (
        <p className="mb-4 rounded-lg bg-yellow p-3 text-[#10312b]">
          Phone cameras need a secure link. Start both apps with <code>npm run dev:https</code> and open the https address.
        </p>
      ) : null}
      <div className="mx-auto aspect-square w-[min(100%,46dvh)]">
        {link.data ? <img src={link.data.qr} alt={`QR code for ${event.name}`} className="size-full" /> : null}
      </div>
      <p className="text-center text-base break-all text-soft select-all">{url}</p>
      <div className="mt-5 grid gap-2.5">
        <div className="grid grid-cols-2 gap-2.5">
          <Button onClick={navigator.share ? share : copy} disabled={!url}>{navigator.share ? "Send link" : "Copy link"}</Button>
          <a className={buttonClass("secondary")} href={`/e/${event.id}`} target="_blank" rel="noreferrer">Try it</a>
        </div>
        <Button variant="secondary" disabled={!url || sign.isPending} onClick={() => sign.mutate()}>
          {sign.isPending ? "Making the sign…" : "Download a table sign"}
        </Button>
      </div>
    </Sheet>
  );
}
