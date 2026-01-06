import dotenv from 'dotenv';
dotenv.config();

import express from 'express';
import cors from 'cors';
import swaggerUi from 'swagger-ui-express';
import { swaggerSpec } from './config/swagger';
import { errorHandler } from './middleware/errorHandler';
import authRoutes from './routes/auth';
import farmProfileRoutes from './routes/farmProfile';
import plotRoutes from './routes/plots';
import seasonRoutes from './routes/seasons';
import recommendationRoutes from './routes/recommendations';
import taskPlanRoutes from './routes/taskPlans';
import notificationRoutes from './routes/notifications';
import adminRoutes from './routes/admin';
import investorRoutes from './routes/investor';
import farmerInvestmentsRoutes from './routes/farmerInvestments';
import budgetPlansRoutes from './routes/budgetPlans';

const app = express();
const PORT = process.env.PORT || 3001;

// Middleware
app.use(cors());
app.use(express.json());

// Swagger docs
app.use('/docs', swaggerUi.serve, swaggerUi.setup(swaggerSpec));

// Routes
app.use('/auth', authRoutes);
app.use('/farm-profile', farmProfileRoutes);
app.use('/plots', plotRoutes);
app.use('/seasons', seasonRoutes);
app.use('/recommendations', recommendationRoutes);
app.use('/task-plans', taskPlanRoutes);
app.use('/notifications', notificationRoutes);
app.use('/admin', adminRoutes);
app.use('/investor', investorRoutes);
app.use('/farmer-investments', farmerInvestmentsRoutes);
app.use('/budget-plans', budgetPlansRoutes);

// Health check
app.get('/health', (_, res) => {
  res.json({ status: 'ok', timestamp: new Date().toISOString() });
});

// Error handler
app.use(errorHandler);

app.listen(PORT, () => {
  console.log(`🚀 Rwanda Farm Guide API running on http://localhost:${PORT}`);
  console.log(`📚 API Docs available at http://localhost:${PORT}/docs`);
});

export default app;
