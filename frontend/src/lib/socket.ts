"use client";

import { io, type Socket } from "socket.io-client";

let socket: Socket | null = null;

const SOCKET_URL =
  process.env.NEXT_PUBLIC_SOCKET_URL?.trim() ||
  process.env.NEXT_PUBLIC_API_URL ||
  "http://localhost:3000";

export function connectSocket() {
  if (!socket) {
    socket = io(SOCKET_URL, {
      autoConnect: false,
      // The session lives in an httpOnly cookie; the browser attaches it to the
      // handshake and the gateway authenticates from it.
      withCredentials: true,
    });
  }
  if (!socket.connected) socket.connect();
  return socket;
}

export function disconnectSocket() {
  socket?.disconnect();
  socket = null;
}
