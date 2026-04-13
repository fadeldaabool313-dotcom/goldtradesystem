import dotenv from 'dotenv';
dotenv.config();

export const config = {
  port: parseInt(process.env.PORT || '5000', 10),
  nodeEnv: process.env.NODE_ENV || 'development',
  database: {
    url: process.env.DATABASE_URL || 'postgresql://postgres:postgres@localhost:5432/goldlock',
  },
  jwt: {
    secret: process.env.JWT_SECRET || 'goldlock_dev_secret',
    expiresIn: process.env.JWT_EXPIRES_IN || '7d',
  },
  metaApi: {
    token: process.env.META_API_TOKEN || '',
    accountId: process.env.META_API_ACCOUNT_ID || '',
  },
  clientUrl: process.env.CLIENT_URL || 'http://localhost:5173',
};
