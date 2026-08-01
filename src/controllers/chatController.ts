import { Response } from 'express';
import { AuthRequest } from '../middleware/auth';
import { registeredUsers } from './authController';

export interface ChatThread {
  id: string;
  isGroup: boolean;
  participants: string[]; // [userId1, userId2]
  lastMessage: string;
  lastMessageTimestamp: string;
  unreadCount: number;
}

export const activeChatsStore: ChatThread[] = [];
export const activeMessagesStore: Record<string, any[]> = {};

export const getChats = async (req: AuthRequest, res: Response) => {
  const currentUserId = req.user?.userId;
  const currentUsername = req.user?.username;

  // Find user ID from registeredUsers
  const me = registeredUsers.find(
    (u) => u.id === currentUserId || u.username.toLowerCase() === (currentUsername || '').toLowerCase()
  );

  const myId = me?.id || currentUserId;

  // Filter chats where current user is a participant
  const userChats = activeChatsStore.filter(
    (c) => c.participants.includes(myId!) || (me && c.participants.includes(me.username))
  );

  // Format each chat thread so the header/avatar shows the OTHER participant
  const formattedChats = userChats.map((c) => {
    const otherId = c.participants.find((id) => id !== myId && id !== me?.username);
    const otherUser = registeredUsers.find(
      (u) => u.id === otherId || u.username.toLowerCase() === (otherId || '').toLowerCase()
    );

    return {
      id: c.id,
      isGroup: c.isGroup,
      targetUserId: otherUser?.id || otherId,
      name: otherUser ? otherUser.displayName : (otherId || 'User'),
      username: otherUser ? otherUser.username : (otherId || '@user'),
      avatarUrl: otherUser
        ? otherUser.avatarUrl
        : `https://api.dicebear.com/7.x/avataaars/svg?seed=${otherId || 'user'}`,
      lastMessage: c.lastMessage,
      lastMessageTimestamp: c.lastMessageTimestamp,
      unreadCount: c.unreadCount,
      onlineStatus: otherUser?.status || 'ONLINE'
    };
  });

  return res.json({ chats: formattedChats });
};

export const getMessages = async (req: AuthRequest, res: Response) => {
  const { chatId } = req.params;
  const messages = activeMessagesStore[chatId] || [];
  return res.json({ messages });
};

export const createChat = async (req: AuthRequest, res: Response) => {
  const currentUserId = req.user?.userId;
  const currentUsername = req.user?.username;
  const { targetUserId, username } = req.body;

  const me = registeredUsers.find(
    (u) => u.id === currentUserId || u.username.toLowerCase() === (currentUsername || '').toLowerCase()
  );
  const myId = me?.id || currentUserId || currentUsername;

  const searchInput = (username || '').toLowerCase();
  const cleanInput = searchInput.startsWith('@') ? searchInput : `@${searchInput}`;

  // Find target user from registeredUsers
  let targetUser = registeredUsers.find(
    (u) => u.id === targetUserId || u.username.toLowerCase() === searchInput || u.username.toLowerCase() === cleanInput
  );

  if (!targetUser) {
    if (!username) {
      return res.status(400).json({ message: 'Target user not specified or not found.' });
    }

    targetUser = {
      id: `user_${Date.now()}_${Math.random().toString(36).substring(2, 6)}`,
      customId: `CX${Math.floor(100000 + Math.random() * 900000)}`,
      username: cleanInput,
      email: `${cleanInput.replace('@', '')}@connectx.app`,
      passwordHash: '',
      displayName: cleanInput.replace('@', ''),
      avatarUrl: `https://api.dicebear.com/7.x/avataaars/svg?seed=${cleanInput}`,
      status: 'ONLINE',
      createdAt: new Date()
    };
    registeredUsers.push(targetUser);
  }

  // Check if chat already exists between these 2 participants
  let existingChat = activeChatsStore.find(
    (c) => c.participants.includes(myId!) && c.participants.includes(targetUser!.id)
  );

  if (!existingChat) {
    existingChat = {
      id: `chat_${Date.now()}_${Math.random().toString(36).substring(2, 6)}`,
      isGroup: false,
      participants: [myId!, targetUser.id],
      lastMessage: 'Chat started. Say hi! 👋',
      lastMessageTimestamp: new Date().toISOString(),
      unreadCount: 0
    };
    activeChatsStore.unshift(existingChat);
    activeMessagesStore[existingChat.id] = [];
  }

  return res.status(201).json({
    chat: {
      id: existingChat.id,
      isGroup: existingChat.isGroup,
      targetUserId: targetUser.id,
      name: targetUser.displayName,
      username: targetUser.username,
      avatarUrl: targetUser.avatarUrl,
      lastMessage: existingChat.lastMessage,
      lastMessageTimestamp: existingChat.lastMessageTimestamp,
      unreadCount: existingChat.unreadCount,
      onlineStatus: targetUser.status
    }
  });
};
