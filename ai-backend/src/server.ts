import 'dotenv/config'; // ← .env dosyasını diğer tüm import'lardan ÖNCE yükle
import express, { Request, Response } from 'express';
import cors from 'cors';
import ttsRoutes from './routes/tts';
import aiRoutes from './routes/ai';
import datasetRoutes from './routes/dataset';

const app = express();
const PORT = process.env.PORT || 3001;

// Middleware
app.use(cors()); // Tüm originlere açık (geliştirme aşaması)
app.use(express.json());

// Routes
app.use('/api', ttsRoutes);
app.use('/api', aiRoutes);
app.use('/api', datasetRoutes);

// Health check / kök route
app.get('/', (_req: Request, res: Response) => {
  res.json({
    status: 'ok',
    message: 'AI Microservice is running!',
    timestamp: new Date().toISOString(),
  });
});

// Sunucuyu başlat
app.listen(PORT, () => {
  console.log(`🚀 AI Microservice is running on http://localhost:${PORT}`);
});
