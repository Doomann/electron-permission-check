import dotenv from 'dotenv';
import path from 'path';

process.env = { ...process.env, ...dotenv.config({ path: path.join(__dirname, '../../../electron.env') }).parsed };

export default {
  THIRD_PARTY_DOMAIN: process.env.THIRD_PARTY_DOMAIN,
  ALLOW_OPEN_BROWSER: process.env.ALLOW_OPEN_BROWSER === 'true',
  LOCAL_SERVER_PORT: parseInt(process.env.LOCAL_SERVER_PORT || '8765'),
  WIDTH: parseInt(process.env.WIDTH || '1280'),
  HEIGHT: parseInt(process.env.HEIGHT || '720'),
  ENABLE_DEVTOOLS: process.env.ENABLE_DEVTOOLS === 'true',
};
