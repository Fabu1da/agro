import { Router, Request, Response, NextFunction } from 'express';
import {
  farmerProfileSchema,
  updateFarmerProfileSchema,
} from '@rwanda-farm-guide/shared';
import prisma from '../config/database';
import { authenticate, AuthRequest } from '../middleware/auth';
import { validate } from '../middleware/validate';
import { AppError } from '../middleware/errorHandler';

const router = Router();

/**
 * @swagger
 * /farm-profile:
 *   get:
 *     summary: Get farmer's profile
 *     tags: [Farm Profile]
 *     responses:
 *       200:
 *         description: Farmer profile
 *       404:
 *         description: Profile not found
 */
router.get(
  '/',
  authenticate,
  async (req: AuthRequest, res: Response, next: NextFunction) => {
    try {
      const profile = await prisma.farmerProfile.findUnique({
        where: { userId: req.user!.id },
        include: { plots: true },
      });

      if (!profile) {
        throw new AppError('Profile not found', 404);
      }

      res.json({ success: true, data: profile });
    } catch (error) {
      next(error);
    }
  }
);

/**
 * @swagger
 * /farm-profile:
 *   post:
 *     summary: Create farmer profile
 *     tags: [Farm Profile]
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             $ref: '#/components/schemas/FarmerProfile'
 *     responses:
 *       201:
 *         description: Profile created
 *       400:
 *         description: Profile already exists
 */
router.post(
  '/',
  authenticate,
  validate(farmerProfileSchema),
  async (req: AuthRequest, res: Response, next: NextFunction) => {
    try {
      const existingProfile = await prisma.farmerProfile.findUnique({
        where: { userId: req.user!.id },
      });

      if (existingProfile) {
        throw new AppError('Profile already exists', 400);
      }

      const profile = await prisma.farmerProfile.create({
        data: {
          userId: req.user!.id,
          ...req.body,
        },
      });

      res.status(201).json({ success: true, data: profile });
    } catch (error) {
      next(error);
    }
  }
);

/**
 * @swagger
 * /farm-profile:
 *   put:
 *     summary: Update farmer profile
 *     tags: [Farm Profile]
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             $ref: '#/components/schemas/FarmerProfile'
 *     responses:
 *       200:
 *         description: Profile updated
 *       404:
 *         description: Profile not found
 */
router.put(
  '/',
  authenticate,
  validate(updateFarmerProfileSchema),
  async (req: AuthRequest, res: Response, next: NextFunction) => {
    try {
      const existingProfile = await prisma.farmerProfile.findUnique({
        where: { userId: req.user!.id },
      });

      if (!existingProfile) {
        throw new AppError('Profile not found', 404);
      }

      const profile = await prisma.farmerProfile.update({
        where: { userId: req.user!.id },
        data: req.body,
      });

      res.json({ success: true, data: profile });
    } catch (error) {
      next(error);
    }
  }
);

export default router;
