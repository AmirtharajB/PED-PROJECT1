import express from 'express';
import cors from 'cors';
import path from 'path';
import dotenv from 'dotenv';
import { getPool } from './config/db';
import routes from './routes/index';

dotenv.config();

const app = express();
const PORT = process.env.PORT || 5000;

app.use(cors({ origin: process.env.CLIENT_URL || 'http://localhost:3000', credentials: true }));
app.use(express.json());
app.use(express.urlencoded({ extended: true }));

// Serve uploaded files statically
app.use('/uploads', express.static(path.join(__dirname, '../uploads')));

app.use('/api', routes);
app.get('/health', (_req, res) => res.json({ status: 'ok', timestamp: new Date() }));

const start = async () => {
  try {
    await getPool();
    app.listen(PORT, () => console.log(`🚀 PED Backend running on port ${PORT}`));
  } catch (err) {
    console.error('❌ Failed to connect to DB:', err);
    process.exit(1);
  }
};
start();
