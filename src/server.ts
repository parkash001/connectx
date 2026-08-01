import http from 'http';
import { Server } from 'socket.io';
import app from './app';
import { setupChatSocket } from './sockets/chatSocket';
import { setupCallSocket } from './sockets/callSocket';

const PORT = process.env.PORT || 4000;

const server = http.createServer(app);
const io = new Server(server, {
  cors: {
    origin: '*',
    methods: ['GET', 'POST']
  },
  // Raise buffer limit so videos/files (base64) aren't silently dropped.
  // Default is 1MB; 50MB accommodates most video clips and large files.
  maxHttpBufferSize: 50 * 1024 * 1024,
});

// Attach Socket Handlers
setupChatSocket(io);
setupCallSocket(io);

server.listen(PORT, () => {
  console.log(`[ConnectX Backend] Server listening on port ${PORT}`);
});
