/** Kanal zur nativen App (siehe src-tauri/src/bridge.rs im App-Repo). */
export interface BridgeMessage {
  v?: number;
  type: string;
  id?: string;
  [key: string]: unknown;
}

export interface BridgeHandlers {
  onMessage: (message: BridgeMessage) => void;
  onStatus: (connected: boolean) => void;
}

export interface BridgeConnection {
  send: (message: BridgeMessage) => void;
  close: () => void;
}

// Der Kopplungscode kommt aus der Oberfläche (nicht aus dem Quellcode), damit
// eine fremd gehostete Extension den lokalen Server nicht übernehmen kann.
const DEFAULT_BRIDGE_URL = "wss://owlbear.flaschengeist.dev/bridge/relay";
const BRIDGE_URL_KEY = "forbidden-lands-bridge-url";
const RETRY_MS = 3000;

/**
 * Adresse der App-Bridge. Standard ist der WSS-Relay (erreichbar auch im
 * Chrome); lokal lässt sich hier `ws://localhost:47823` eintragen. Rolle und
 * Kopplungscode hängt die Verbindung selbst an.
 */
export const bridgeUrl = (): string =>
  localStorage.getItem(BRIDGE_URL_KEY) || DEFAULT_BRIDGE_URL;

export const setBridgeUrl = (url: string): void => {
  localStorage.setItem(BRIDGE_URL_KEY, url.trim());
};

/** Verbindet mit dem Kopplungscode, meldet Status und verbindet neu. */
export const connectBridge = (
  token: string,
  handlers: BridgeHandlers
): BridgeConnection => {
  let socket: WebSocket | undefined;
  let retry: ReturnType<typeof setTimeout> | undefined;
  let closed = false;

  const open = () => {
    if (closed) return;
    // Der WSS-Relay ordnet App und Extension über Rolle + Kopplungscode per
    // Query zu; der lokale Loopback-Server ignoriert die Parameter.
    const url = new URL(bridgeUrl());
    url.searchParams.set("role", "client");
    url.searchParams.set("token", token);
    const ws = new WebSocket(url.toString());
    socket = ws;
    ws.onopen = () => ws.send(JSON.stringify({ v: 1, type: "hello", token }));
    ws.onmessage = event => {
      const message = JSON.parse(String(event.data)) as BridgeMessage;
      if (message.type === "ready") handlers.onStatus(true);
      // Das Relay meldet, ob die App (Gegenseite) da/weg ist.
      else if (message.type === "peer")
        handlers.onStatus(message.connected === true);
      else handlers.onMessage(message);
    };
    ws.onerror = () => ws.close();
    ws.onclose = () => {
      handlers.onStatus(false);
      if (!closed) retry = setTimeout(open, RETRY_MS);
    };
  };

  open();

  return {
    send: message => {
      if (socket?.readyState === WebSocket.OPEN)
        socket.send(JSON.stringify({ v: 1, ...message }));
    },
    close: () => {
      closed = true;
      if (retry) clearTimeout(retry);
      socket?.close();
    }
  };
};
