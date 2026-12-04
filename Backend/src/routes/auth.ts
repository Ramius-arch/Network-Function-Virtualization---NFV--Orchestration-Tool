import express from 'express';
import jwt from 'jsonwebtoken';
import { createUser, findUserByUsername, validatePassword } from '../models/user.js';
import logger from '../config/logger.js';
import { getJwtSecret } from '../config/env.js';

const router = express.Router();

router.post('/register', async (req, res) => {
  const { username, password } = req.body as { username?: unknown; password?: unknown };
  if (typeof username !== 'string' || typeof password !== 'string' || !username.trim() || !password) {
    return res.status(400).json({ message: 'Username and password are required' });
  }

  try {
    const cleanUsername = username.trim();
    const existingUser = await findUserByUsername(cleanUsername);
    if (existingUser) {
      return res.status(409).json({ message: 'User already exists' });
    }

    const newUser = await createUser(cleanUsername, password);
    logger.info(`User registered: ${newUser.username}`);
    res.status(201).json({ message: 'User registered successfully' });
  } catch (err: unknown) {
    const error = err as Error;
    logger.error(`Registration error: ${error.message}`);
    res.status(500).json({ message: 'Internal server error' });
  }
});

router.post('/login', async (req, res) => {
  const { username, password } = req.body as { username?: unknown; password?: unknown };
  if (typeof username !== 'string' || typeof password !== 'string' || !username.trim() || !password) {
    return res.status(400).json({ message: 'Username and password are required' });
  }

  try {
    const user = await findUserByUsername(username.trim());
    if (!user) {
      return res.status(401).json({ message: 'Invalid credentials' });
    }

    const isValidPassword = await validatePassword(password, user.passwordHash);
    if (!isValidPassword) {
      return res.status(401).json({ message: 'Invalid credentials' });
    }

    const token = jwt.sign({ id: user.id, username: user.username }, getJwtSecret(), { expiresIn: '1h' });
    logger.info(`User logged in: ${user.username}`);
    res.status(200).json({ token });
  } catch (err: unknown) {
    const error = err as Error;
    logger.error(`Login error: ${error.message}`);
    res.status(500).json({ message: 'Internal server error' });
  }
});

export default router;
