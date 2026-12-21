const EVENT_ID = /^[a-z0-9-]{8,80}$/;

export function readRoute(pathname = window.location.pathname) {
  const guest = pathname.match(/^\/e\/([^/]+)\/?$/);
  if (guest && EVENT_ID.test(guest[1])) {
    return { name: "guest", eventId: guest[1] };
  }

  const adminEvent = pathname.match(/^\/admin\/([^/]+)\/?$/);
  if (adminEvent && EVENT_ID.test(adminEvent[1])) {
    return { name: "admin-event", eventId: adminEvent[1] };
  }

  return { name: "admin" };
}

export function go(path) {
  window.history.pushState({}, "", path);
  window.dispatchEvent(new PopStateEvent("popstate"));
}
