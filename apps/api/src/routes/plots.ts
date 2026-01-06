import { Router, Response, NextFunction } from 'express';
import { plotSchema } from '@rwanda-farm-guide/shared';
import prisma from '../config/database';
import { authenticate, AuthRequest } from '../middleware/auth';
import { validate } from '../middleware/validate';
import { AppError } from '../middleware/errorHandler';

const router = Router();

/**
 * @swagger
 * /plots:
 *   get:
 *     summary: Get all plots for farmer
 *     tags: [Plots]
 *     responses:
 *       200:
 *         description: List of plots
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
        throw new AppError('Profile not found. Create a profile first.', 404);
      }

      const plots = await prisma.plot.findMany({
        where: { profileId: profile.id },
      });

      res.json({ success: true, data: plots });
    } catch (error) {
      next(error);
    }
  }
);

/**
 * @swagger
 * /plots:
 *   post:
 *     summary: Create a new plot
 *     tags: [Plots]
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             properties:
 *               areaHa:
 *                 type: number
 *               soilType:
 *                 type: string
 *               lastCrop:
 *                 type: string
 *     responses:
 *       201:
 *         description: Plot created
 */
router.post(
  '/',
  authenticate,
  validate(plotSchema),
  async (req: AuthRequest, res: Response, next: NextFunction) => {
    try {
      const profile = await prisma.farmerProfile.findUnique({
        where: { userId: req.user!.id },
      });

      if (!profile) {
        throw new AppError('Profile not found. Create a profile first.', 404);
      }

      const plot = await prisma.plot.create({
        data: {
          profileId: profile.id,
          ...req.body,
        },
      });

      res.status(201).json({ success: true, data: plot });
    } catch (error) {
      next(error);
    }
  }
);

/**
 * @swagger
 * /plots/{id}:
 *   delete:
 *     summary: Delete a plot
 *     tags: [Plots]
 *     parameters:
 *       - in: path
 *         name: id
 *         required: true
 *         schema:
 *           type: string
 *     responses:
 *       200:
 *         description: Plot deleted
 */
router.delete(
  '/:id',
  authenticate,
  async (req: AuthRequest, res: Response, next: NextFunction) => {
    try {
      const profile = await prisma.farmerProfile.findUnique({
        where: { userId: req.user!.id },
      });

      if (!profile) {
        throw new AppError('Profile not found', 404);
      }

      const plot = await prisma.plot.findFirst({
        where: { id: req.params.id, profileId: profile.id },
      });

      if (!plot) {
        throw new AppError('Plot not found', 404);
      }

      await prisma.plot.delete({ where: { id: req.params.id } });

      res.json({ success: true, message: 'Plot deleted' });
    } catch (error) {
      next(error);
    }
  }
);

export default router;
