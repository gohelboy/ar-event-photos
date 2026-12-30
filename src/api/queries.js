export const queryKeys = {
  session: ["admin-session"],
  events: ["events"],
  event: (id) => ["event", id],
  guestEvent: (id) => ["guest-event", id],
  host: ["host"],
};
