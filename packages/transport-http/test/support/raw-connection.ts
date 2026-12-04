import { connect, type Socket } from 'node:net';

/** A plain socket to a TCP port on 127.0.0.1 or a Unix socket path, written `text` at once; nothing is parsed. */
export interface RawConnection {
  readonly socket: Socket;
  /** Everything received so far, as latin1 text. */
  received(): string;
  write(text: string): void;
  /** Resolves with what was received once `done` accepts it, or when the socket closed first. */
  until(done: (received: string) => boolean): Promise<string>;
  /** Resolves when the socket has closed, for whatever reason (errors are swallowed). */
  readonly closed: Promise<void>;
}

export function rawConnection(target: number | string, text?: string): RawConnection {
  const socket =
    typeof target === 'number' ? connect({ port: target, host: '127.0.0.1' }) : connect(target);
  let received = '';
  const watchers = new Set<() => void>();
  socket.setEncoding('latin1');
  socket.on('data', (chunk: string) => {
    received += chunk;
    for (const watcher of [...watchers]) watcher();
  });
  socket.on('error', () => {});
  const closed = new Promise<void>((resolve) => {
    socket.once('close', () => {
      resolve();
      for (const watcher of [...watchers]) watcher();
    });
  });
  const connection: RawConnection = {
    socket,
    received: () => received,
    write: (more) => {
      socket.write(more, 'latin1');
    },
    until: (done) =>
      new Promise((resolve) => {
        const check = () => {
          if (done(received) || socket.closed) {
            watchers.delete(check);
            resolve(received);
          }
        };
        watchers.add(check);
        check();
      }),
    closed,
  };
  if (text !== undefined) connection.write(text);
  return connection;
}
