import { Server, Socket } from 'socket.io';
import { activeMessagesStore, activeChatsStore } from '../controllers/chatController';

export const setupChatSocket = (io: Server) => {
  io.on('connection', (socket: Socket) => {
    console.log(`[Socket] Connected: ${socket.id}`);

    socket.on('join_room', (roomId: string) => {
      socket.join(roomId);
    });

    socket.on('send_message', (data: { roomId: string; message: any }) => {
      const { roomId, message } = data;

      // Save to active message history
      if (!activeMessagesStore[roomId]) {
        activeMessagesStore[roomId] = [];
      }
      activeMessagesStore[roomId].push(message);

      // Update chat thread last message
      const chat = activeChatsStore.find((c) => c.id === roomId);
      if (chat) {
        const type = message.type || 'TEXT';
        if (type === 'IMAGE') chat.lastMessage = '📷 Photo';
        else if (type === 'VIDEO') chat.lastMessage = '🎬 Video';
        else if (type === 'FILE') chat.lastMessage = `📎 ${message.fileName || 'File'}`;
        else chat.lastMessage = message.text || '';
        chat.lastMessageTimestamp = new Date().toISOString();
      }

      // Broadcast to room
      io.to(roomId).emit('new_message', message);
    });

    socket.on('typing', (data: { roomId: string; username: string }) => {
      socket.to(data.roomId).emit('user_typing', data);
    });

    socket.on('stop_typing', (data: { roomId: string }) => {
      socket.to(data.roomId).emit('user_stop_typing', data);
    });

    socket.on('disconnect', () => {
      console.log(`[Socket] Disconnected: ${socket.id}`);
    });
  });
};
