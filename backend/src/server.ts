import express from 'express';
import cors from 'cors';
import { env } from './config/env';
import statusRouter from './routes/status';
import authRouter from './routes/authRoutes';
import { runMigrations } from './services/tableService';
import { notFound, errorHandler } from './middleware/errorHandler';
import menuRouter from './routes/menuRoutes';
import { seedDatabase } from './services/seedService';
import accountRouter from './routes/accountRoutes';
import orderRouter from './routes/orderRoutes';


const app = express();


app.set('trust proxy', 1);


app.use(cors({ origin: env.clientOrigin}));
app.use(express.json({ limit: '50kb' }));

app.use('/api', statusRouter);
app.use('/api/auth', authRouter);
app.use('/api', menuRouter);
app.use('/api', accountRouter);
app.use('/api/orders', orderRouter);

app.use(notFound);
app.use(errorHandler);

async function startServer() {
  try {
    console.log('Setting up database tables...');
    await runMigrations();

    console.log('Seeding the menu...');
    await seedDatabase();

    app.listen(env.port, () => {
      console.log(`EatsByYou API running on port ${env.port}`);
    });
  } catch (error) {
    console.log('Failed to start the server:', error);
    process.exit(1);
  }
}

startServer();