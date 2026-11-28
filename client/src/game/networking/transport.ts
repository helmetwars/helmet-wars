import type { ClientMessage, ServerMessage } from '@helmet-wars/shared';

/** An open line to a game server, however it travels. */
export interface Link {
  send(message: ClientMessage): void;
  /** Closes on purpose; `onclose` is not called. */
  close(): void;
  onmessage: (message: ServerMessage) => void;
  onclose: () => void;
}

export type Transport = (address: string) => Promise<Link | null>;

const SOCKET_MS = 3500;
const REQUEST_MS = 8000;
/** Pauses between web requests: while a match runs, and while only waiting in a room. */
const BUSY_MS = 30;
const IDLE_MS = 350;

/** A WebSocket: the quickest way, when the network lets it through. */
export const socketTransport: Transport = (address) =>
  new Promise((resolve) => {
    let socket: WebSocket;
    try {
      socket = new WebSocket(address);
    } catch {
      return resolve(null);
    }
    const link: Link = {
      send: (message) => socket.readyState === WebSocket.OPEN && socket.send(JSON.stringify(message)),
      close: () => {
        socket.onmessage = socket.onclose = socket.onerror = null;
        socket.close();
      },
      onmessage: () => {},
      onclose: () => {},
    };
    const fail = () => {
      clearTimeout(timer);
      link.close();
      resolve(null);
    };
    const timer = setTimeout(fail, SOCKET_MS);
    socket.onerror = socket.onclose = fail;
    socket.onopen = () => {
      clearTimeout(timer);
      socket.onmessage = (e) => link.onmessage(JSON.parse(String(e.data)) as ServerMessage);
      socket.onerror = null;
      socket.onclose = () => link.onclose();
      resolve(link);
    };
  });

/**
 * Ordinary web requests, for networks and proxies that block WebSockets. One request is in flight at
 * a time, carrying what you have to say and bringing back what is waiting for you.
 */
export const requestTransport: Transport = async (address) => {
  const base = `${address.replace(/^ws/, 'http')}/http`;
  const post = (path: string, body: string, ms = REQUEST_MS) =>
    // Plain text needs no permission check first when the server is on another address.
    fetch(`${base}/${path}`, { method: 'POST', body, headers: { 'content-type': 'text/plain' }, cache: 'no-store', signal: AbortSignal.timeout(ms) });
  let id: string;
  try {
    const response = await post('open', '', 6000);
    id = ((await response.json()) as { id?: string }).id ?? '';
    if (!response.ok || !id) return null;
  } catch {
    return null;
  }

  const outbox: ClientMessage[] = [];
  let closed = false;
  let wake = () => {};
  let busyUntil = 0;
  const link: Link = {
    send: (message) => {
      if (closed) return;
      outbox.push(message);
      // Far behind: old movement is worthless, everything else is kept.
      if (outbox.length > 60) outbox.splice(outbox.findIndex((m) => m.t === 'input'), 1);
      wake();
    },
    close: () => {
      if (closed) return;
      closed = true;
      // A parting word, such as leaving the room, still goes.
      if (outbox.length) void post(`x/${id}`, JSON.stringify(outbox.splice(0))).catch(() => {});
      wake();
    },
    onmessage: () => {},
    onclose: () => {},
  };
  const pause = (ms: number) => new Promise<void>((resolve) => setTimeout(resolve, ms));

  void (async () => {
    let failures = 0;
    // Let the caller attach its listeners first.
    await pause(0);
    while (!closed) {
      const batch = outbox.splice(0);
      try {
        const response = await post(`x/${id}`, JSON.stringify(batch));
        if (response.status === 410) break;
        if (!response.ok) throw new Error(String(response.status));
        const messages = (await response.json()) as ServerMessage[];
        failures = 0;
        for (const message of messages) {
          if (closed) return;
          if (message.t === 'state') busyUntil = Date.now() + 2000;
          link.onmessage(message);
        }
      } catch {
        outbox.unshift(...batch);
        if (++failures >= 3) break;
        await pause(500);
      }
      if (closed) return;
      await pause(BUSY_MS);
      if (!outbox.length && Date.now() > busyUntil) {
        await Promise.race([pause(IDLE_MS), new Promise<void>((resolve) => (wake = resolve))]);
      }
    }
    if (closed) return;
    closed = true;
    link.onclose();
  })();
  return link;
};

/** Tried in this order. */
export const TRANSPORTS: readonly Transport[] = [socketTransport, requestTransport];
