import jwt from 'jsonwebtoken';

const JWT_SECRET = process.env.JWT_SECRET || 'bloomguard_super_secret_jwt_key_2026';
const JWT_REFRESH_SECRET = process.env.JWT_REFRESH_SECRET || 'bloomguard_super_secret_refresh_key_2026';

export const generateAccessToken = (
  userId: string,
  role: string = 'user',
  name?: string,
  avatar?: string
) => {
  return jwt.sign({ id: userId, role, name, avatar }, JWT_SECRET, { expiresIn: '7d' });
};

export const generateRefreshToken = (userId: string) => {
  return jwt.sign({ id: userId }, JWT_REFRESH_SECRET, { expiresIn: '30d' });
};

export const verifyAccessToken = (token: string) => {
  return jwt.verify(token, JWT_SECRET) as {
    id: string;
    role: string;
    name?: string;
    avatar?: string;
  };
};
