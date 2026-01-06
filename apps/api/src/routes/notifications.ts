import { Router, Response, NextFunction } from 'express';
import prisma from '../config/database';
import { authenticate, AuthRequest } from '../middleware/auth';
import { AppError } from '../middleware/errorHandler';

const router = Router();

/**
 * @swagger
 * /notifications/upcoming:
 *   get:
 *     summary: Get upcoming notifications for farmer
 *     tags: [Notifications]
 *     responses:
 *       200:
 *         description: List of upcoming notifications
 */
router.get(
  '/upcoming',
  authenticate,
  async (req: AuthRequest, res: Response, next: NextFunction) => {
    try {
      const notifications = await prisma.notificationLog.findMany({
        where: {
          userId: req.user!.id,
          status: 'QUEUED',
          scheduledFor: { gte: new Date() },
        },
        orderBy: { scheduledFor: 'asc' },
        take: 50,
      });

      res.json({ success: true, data: notifications });
    } catch (error) {
      next(error);
    }
  }
);

/**
 * @swagger
 * /notifications:
 *   get:
 *     summary: Get all notifications for farmer
 *     tags: [Notifications]
 *     parameters:
 *       - in: query
 *         name: status
 *         schema:
 *           type: string
 *           enum: [QUEUED, SENT, FAILED]
 *     responses:
 *       200:
 *         description: List of notifications
 */
router.get(
  '/',
  authenticate,
  async (req: AuthRequest, res: Response, next: NextFunction) => {
    try {
      const status = req.query.status as string | undefined;

      const notifications = await prisma.notificationLog.findMany({
        where: {
          userId: req.user!.id,
          ...(status ? { status: status as 'QUEUED' | 'SENT' | 'FAILED' } : {}),
        },
        orderBy: { scheduledFor: 'desc' },
        include: { advisory: true, taskPlan: true },
      });

      res.json({ success: true, data: notifications });
    } catch (error) {
      next(error);
    }
  }
);

/**
 * @swagger
 * /notifications/{id}/mark-sent:
 *   post:
 *     summary: Mark notification as sent
 *     tags: [Notifications]
 *     parameters:
 *       - in: path
 *         name: id
 *         required: true
 *         schema:
 *           type: string
 *     responses:
 *       200:
 *         description: Notification marked as sent
 */
router.post(
  '/:id/mark-sent',
  authenticate,
  async (req: AuthRequest, res: Response, next: NextFunction) => {
    try {
      const notification = await prisma.notificationLog.findFirst({
        where: { id: req.params.id, userId: req.user!.id },
      });

      if (!notification) {
        throw new AppError('Notification not found', 404);
      }

      const updated = await prisma.notificationLog.update({
        where: { id: req.params.id },
        data: {
          status: 'SENT',
          sentAt: new Date(),
        },
      });

      res.json({ success: true, data: updated });
    } catch (error) {
      next(error);
    }
  }
);

/**
 * @swagger
 * /notifications/{id}/mark-failed:
 *   post:
 *     summary: Mark notification as failed
 *     tags: [Notifications]
 *     parameters:
 *       - in: path
 *         name: id
 *         required: true
 *         schema:
 *           type: string
 *     responses:
 *       200:
 *         description: Notification marked as failed
 */
router.post(
  '/:id/mark-failed',
  authenticate,
  async (req: AuthRequest, res: Response, next: NextFunction) => {
    try {
      const notification = await prisma.notificationLog.findFirst({
        where: { id: req.params.id, userId: req.user!.id },
      });

      if (!notification) {
        throw new AppError('Notification not found', 404);
      }

      const updated = await prisma.notificationLog.update({
        where: { id: req.params.id },
        data: { status: 'FAILED' },
      });

      res.json({ success: true, data: updated });
    } catch (error) {
      next(error);
    }
  }
);

export default router;
