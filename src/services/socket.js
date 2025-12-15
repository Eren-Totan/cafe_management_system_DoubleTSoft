import io from 'socket.io-client';

const SOCKET_URL = 'https://cafe-management-system-doubletsoft.onrender.com';
export const socket = io(SOCKET_URL);
