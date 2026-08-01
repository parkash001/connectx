import { Request, Response } from 'express';
import bcrypt from 'bcrypt';
import jwt from 'jsonwebtoken';

const JWT_SECRET = process.env.JWT_SECRET || 'connectx_super_secret_jwt_key';

// Real store of registered users (populated via sign up or login)
export interface RegisteredUser {
  id: string;
  customId: string;
  username: string;
  email: string;
  passwordHash: string;
  displayName: string;
  avatarUrl: string;
  status: string;
  createdAt: Date;
}

export const registeredUsers: RegisteredUser[] = [];

export const register = async (req: Request, res: Response) => {
  try {
    const { username, email, password, displayName } = req.body;

    if (!username || !email || !password) {
      return res.status(400).json({ message: 'Username, email, and password are required' });
    }

    const cleanUsername = username.startsWith('@') ? username.toLowerCase() : `@${username.toLowerCase()}`;

    const existingUser = registeredUsers.find(
      (u) => u.username.toLowerCase() === cleanUsername || u.email.toLowerCase() === email.toLowerCase()
    );

    if (existingUser) {
      return res.status(400).json({ message: 'User with this username or email already exists' });
    }

    const hashedPassword = await bcrypt.hash(password, 10);
    const customId = `CX${Math.floor(100000 + Math.random() * 900000)}`;

    const newUser: RegisteredUser = {
      id: `user_${Date.now()}_${Math.random().toString(36).substring(2, 7)}`,
      customId,
      username: cleanUsername,
      email: email.toLowerCase(),
      passwordHash: hashedPassword,
      displayName: displayName || username,
      avatarUrl: `https://api.dicebear.com/7.x/avataaars/svg?seed=${cleanUsername}`,
      status: 'ONLINE',
      createdAt: new Date()
    };

    registeredUsers.push(newUser);

    const token = jwt.sign(
      { userId: newUser.id, username: newUser.username },
      JWT_SECRET,
      { expiresIn: '7d' }
    );

    return res.status(201).json({
      message: 'User registered successfully',
      token,
      user: {
        id: newUser.id,
        customId: newUser.customId,
        username: newUser.username,
        email: newUser.email,
        displayName: newUser.displayName,
        avatarUrl: newUser.avatarUrl,
        status: newUser.status
      }
    });
  } catch (error) {
    return res.status(500).json({ message: 'Error registering user', error });
  }
};

export const login = async (req: Request, res: Response) => {
  try {
    const { emailOrUsername, password } = req.body;
    const input = (emailOrUsername || '').toLowerCase();
    const cleanInput = input.startsWith('@') ? input : `@${input}`;

    let user = registeredUsers.find(
      (u) => u.email.toLowerCase() === input || u.username.toLowerCase() === input || u.username.toLowerCase() === cleanInput
    );

    if (!user) {
      return res.status(401).json({ message: 'User not found. Please sign up first!' });
    }

    const isValidPassword = await bcrypt.compare(password, user.passwordHash);
    if (!isValidPassword) {
      return res.status(401).json({ message: 'Invalid credentials' });
    }

    const token = jwt.sign(
      { userId: user.id, username: user.username },
      JWT_SECRET,
      { expiresIn: '7d' }
    );

    return res.json({
      message: 'Login successful',
      token,
      user: {
        id: user.id,
        customId: user.customId,
        username: user.username,
        email: user.email,
        displayName: user.displayName,
        avatarUrl: user.avatarUrl,
        status: user.status
      }
    });
  } catch (error) {
    return res.status(500).json({ message: 'Error logging in', error });
  }
};

export const me = async (req: Request & { user?: any }, res: Response) => {
  const current = registeredUsers.find((u) => u.id === req.user?.userId || u.username === req.user?.username);
  if (current) {
    return res.json({
      user: {
        id: current.id,
        customId: current.customId,
        username: current.username,
        email: current.email,
        displayName: current.displayName,
        avatarUrl: current.avatarUrl,
        status: current.status
      }
    });
  }
  return res.json({ user: req.user });
};
