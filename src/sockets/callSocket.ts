import { Server, Socket } from 'socket.io';

// Registry: userId -> socketId (so we can route calls by userId)
const userSocketMap = new Map<string, string>();

export const setupCallSocket = (io: Server) => {
  io.on('connection', (socket: Socket) => {

    // ── Registration ────────────────────────────────────────────────────────
    // The client emits this right after connecting so we can route calls to them.
    socket.on('register_user', (userId: string) => {
      if (userId) {
        userSocketMap.set(userId, socket.id);
        console.log(`[Call] Registered user ${userId} -> socket ${socket.id}`);
      }
    });

    socket.on('disconnect', () => {
      // Remove the user from the map when they disconnect
      for (const [uid, sid] of userSocketMap.entries()) {
        if (sid === socket.id) {
          userSocketMap.delete(uid);
          console.log(`[Call] Unregistered user ${uid}`);
          break;
        }
      }
    });

    // ── WebRTC Signaling ─────────────────────────────────────────────────────

    // Caller → Callee: send offer + metadata
    socket.on('call_user', (data: {
      userToCall: string;   // userId of callee
      signalData: any;      // RTCSessionDescription (offer)
      from: string;         // userId of caller
      fromName: string;
      fromAvatar: string;
      callType: 'VOICE' | 'VIDEO';
    }) => {
      const calleeSocketId = userSocketMap.get(data.userToCall);
      console.log(`[Call] call_user -> userToCall=${data.userToCall}, callee socket=${calleeSocketId}`);
      if (calleeSocketId) {
        io.to(calleeSocketId).emit('incoming_call', {
          signal: data.signalData,
          from: data.from,
          fromName: data.fromName,
          fromAvatar: data.fromAvatar,
          callerSocketId: socket.id,
          callType: data.callType,
        });
      }
    });

    // Callee → Caller: send answer
    socket.on('answer_call', (data: { to: string; signal: any }) => {
      // 'to' can be either a socketId or a userId
      const targetSocket = userSocketMap.get(data.to) || data.to;
      io.to(targetSocket).emit('call_accepted', data.signal);
    });

    // ICE candidates exchange
    socket.on('ice_candidate', (data: { to: string; candidate: any }) => {
      const targetSocket = userSocketMap.get(data.to) || data.to;
      io.to(targetSocket).emit('ice_candidate', data.candidate);
    });

    // End / Decline call
    socket.on('end_call', (data: { to: string }) => {
      const targetSocket = userSocketMap.get(data.to) || data.to;
      io.to(targetSocket).emit('call_ended');
    });
  });
};
