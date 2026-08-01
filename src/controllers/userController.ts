import { Response } from 'express';
import { AuthRequest } from '../middleware/auth';
import { registeredUsers } from './authController';

export const searchUsers = async (req: AuthRequest, res: Response) => {
  const query = (req.query.q as string || '').toLowerCase().trim();
  const currentUserId = req.user?.userId;

  // Filter out self and search among registered users
  const availableUsers = registeredUsers.filter((u) => u.id !== currentUserId);

  if (!query) {
    return res.json({
      users: availableUsers.map((u) => ({
        id: u.id,
        customId: u.customId,
        username: u.username,
        email: u.email,
        displayName: u.displayName,
        avatarUrl: u.avatarUrl,
        status: u.status
      }))
    });
  }

  const results = availableUsers.filter(
    (u) =>
      u.username.toLowerCase().includes(query) ||
      u.displayName.toLowerCase().includes(query) ||
      u.customId.toLowerCase().includes(query) ||
      u.email.toLowerCase().includes(query)
  );

  return res.json({
    users: results.map((u) => ({
      id: u.id,
      customId: u.customId,
      username: u.username,
      email: u.email,
      displayName: u.displayName,
      avatarUrl: u.avatarUrl,
      status: u.status
    }))
  });
};
