import { Router, Response, NextFunction } from 'express';
import prisma from '../config/database';
import { authenticate, AuthRequest } from '../middleware/auth';
import { AppError } from '../middleware/errorHandler';

const router = Router();

/**
 * @swagger
 * /task-plans:
 *   get:
 *     summary: Get task plans for a recommendation
 *     tags: [Task Plans]
 *     parameters:
 *       - in: query
 *         name: recommendationId
 *         schema:
 *           type: string
 *     responses:
 *       200:
 *         description: List of task plans
 */
router.get(
  '/',
  authenticate,
  async (req: AuthRequest, res: Response, next: NextFunction) => {
    try {
      const profile = await prisma.farmerProfile.findUnique({
        where: { userId: req.user!.id },
      });

      if (!profile) {
        throw new AppError('Profile not found', 404);
      }

      const recommendationId = req.query.recommendationId as string | undefined;

      let taskPlans;
      if (recommendationId) {
        // Verify the recommendation belongs to this farmer
        const recommendation = await prisma.recommendation.findFirst({
          where: { id: recommendationId, profileId: profile.id },
        });

        if (!recommendation) {
          throw new AppError('Recommendation not found', 404);
        }

        taskPlans = await prisma.taskPlan.findMany({
          where: { recommendationId },
          include: { crop: true },
          orderBy: [{ dueDate: 'asc' }],
        });
      } else {
        // Get all task plans for farmer
        taskPlans = await prisma.taskPlan.findMany({
          where: {
            recommendation: { profileId: profile.id },
          },
          include: {
            crop: true,
            recommendation: { include: { season: true } },
          },
          orderBy: [{ dueDate: 'asc' }],
        });
      }

      res.json({ success: true, data: taskPlans });
    } catch (error) {
      next(error);
    }
  }
);

/**
 * @swagger
 * /task-plans/upcoming:
 *   get:
 *     summary: Get upcoming tasks for the next 7 days
 *     tags: [Task Plans]
 *     responses:
 *       200:
 *         description: List of upcoming task plans
 */
router.get(
  '/upcoming',
  authenticate,
  async (req: AuthRequest, res: Response, next: NextFunction) => {
    try {
      const profile = await prisma.farmerProfile.findUnique({
        where: { userId: req.user!.id },
      });

      if (!profile) {
        throw new AppError('Profile not found', 404);
      }

      const now = new Date();
      const nextWeek = new Date(now.getTime() + 7 * 24 * 60 * 60 * 1000);

      const taskPlans = await prisma.taskPlan.findMany({
        where: {
          recommendation: { profileId: profile.id },
          dueDate: {
            gte: now,
            lte: nextWeek,
          },
        },
        include: { crop: true },
        orderBy: [{ dueDate: 'asc' }],
      });

      res.json({ success: true, data: taskPlans });
    } catch (error) {
      next(error);
    }
  }
);

export default router;
