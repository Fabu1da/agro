import { Router, Request, Response, NextFunction } from 'express';
import {
  seasonSchema,
  cropSchema,
  cropRuleSchema,
  advisorySchema,
  UserRole,
} from '@rwanda-farm-guide/shared';
import prisma from '../config/database';
import { authenticate, AuthRequest, requireRole } from '../middleware/auth';
import { validate } from '../middleware/validate';
import { AppError } from '../middleware/errorHandler';

const router = Router();

// Apply admin authentication to all routes
router.use(authenticate);
router.use(requireRole(UserRole.ADMIN));

// ============ SEASONS CRUD ============

/**
 * @swagger
 * /admin/seasons:
 *   get:
 *     summary: Get all seasons (Admin)
 *     tags: [Admin - Seasons]
 *     responses:
 *       200:
 *         description: List of seasons
 */
router.get(
  '/seasons',
  async (_req: Request, res: Response, next: NextFunction) => {
    try {
      const seasons = await prisma.season.findMany();
      res.json({ success: true, data: seasons });
    } catch (error) {
      next(error);
    }
  }
);

/**
 * @swagger
 * /admin/seasons:
 *   post:
 *     summary: Create season (Admin)
 *     tags: [Admin - Seasons]
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             $ref: '#/components/schemas/Season'
 *     responses:
 *       201:
 *         description: Season created
 */
router.post(
  '/seasons',
  validate(seasonSchema),
  async (req: Request, res: Response, next: NextFunction) => {
    try {
      const season = await prisma.season.create({ data: req.body });
      res.status(201).json({ success: true, data: season });
    } catch (error) {
      next(error);
    }
  }
);

/**
 * @swagger
 * /admin/seasons/{id}:
 *   put:
 *     summary: Update season (Admin)
 *     tags: [Admin - Seasons]
 *     parameters:
 *       - in: path
 *         name: id
 *         required: true
 *         schema:
 *           type: string
 *     responses:
 *       200:
 *         description: Season updated
 */
router.put(
  '/seasons/:id',
  validate(seasonSchema.partial()),
  async (req: Request, res: Response, next: NextFunction) => {
    try {
      const season = await prisma.season.update({
        where: { id: req.params.id },
        data: req.body,
      });
      res.json({ success: true, data: season });
    } catch (error) {
      next(error);
    }
  }
);

/**
 * @swagger
 * /admin/seasons/{id}:
 *   delete:
 *     summary: Delete season (Admin)
 *     tags: [Admin - Seasons]
 *     parameters:
 *       - in: path
 *         name: id
 *         required: true
 *         schema:
 *           type: string
 *     responses:
 *       200:
 *         description: Season deleted
 */
router.delete(
  '/seasons/:id',
  async (req: Request, res: Response, next: NextFunction) => {
    try {
      await prisma.season.delete({ where: { id: req.params.id } });
      res.json({ success: true, message: 'Season deleted' });
    } catch (error) {
      next(error);
    }
  }
);

// ============ CROPS CRUD ============

/**
 * @swagger
 * /admin/crops:
 *   get:
 *     summary: Get all crops (Admin)
 *     tags: [Admin - Crops]
 *     responses:
 *       200:
 *         description: List of crops
 */
router.get(
  '/crops',
  async (_req: Request, res: Response, next: NextFunction) => {
    try {
      const crops = await prisma.crop.findMany();
      res.json({ success: true, data: crops });
    } catch (error) {
      next(error);
    }
  }
);

/**
 * @swagger
 * /admin/crops:
 *   post:
 *     summary: Create crop (Admin)
 *     tags: [Admin - Crops]
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             $ref: '#/components/schemas/Crop'
 *     responses:
 *       201:
 *         description: Crop created
 */
router.post(
  '/crops',
  validate(cropSchema),
  async (req: Request, res: Response, next: NextFunction) => {
    try {
      const crop = await prisma.crop.create({ data: req.body });
      res.status(201).json({ success: true, data: crop });
    } catch (error) {
      next(error);
    }
  }
);

/**
 * @swagger
 * /admin/crops/{id}:
 *   put:
 *     summary: Update crop (Admin)
 *     tags: [Admin - Crops]
 *     parameters:
 *       - in: path
 *         name: id
 *         required: true
 *         schema:
 *           type: string
 *     responses:
 *       200:
 *         description: Crop updated
 */
router.put(
  '/crops/:id',
  validate(cropSchema.partial()),
  async (req: Request, res: Response, next: NextFunction) => {
    try {
      const crop = await prisma.crop.update({
        where: { id: req.params.id },
        data: req.body,
      });
      res.json({ success: true, data: crop });
    } catch (error) {
      next(error);
    }
  }
);

/**
 * @swagger
 * /admin/crops/{id}:
 *   delete:
 *     summary: Delete crop (Admin)
 *     tags: [Admin - Crops]
 *     parameters:
 *       - in: path
 *         name: id
 *         required: true
 *         schema:
 *           type: string
 *     responses:
 *       200:
 *         description: Crop deleted
 */
router.delete(
  '/crops/:id',
  async (req: Request, res: Response, next: NextFunction) => {
    try {
      await prisma.crop.delete({ where: { id: req.params.id } });
      res.json({ success: true, message: 'Crop deleted' });
    } catch (error) {
      next(error);
    }
  }
);

// ============ CROP RULES CRUD ============

/**
 * @swagger
 * /admin/crop-rules:
 *   get:
 *     summary: Get all crop rules (Admin)
 *     tags: [Admin - Crop Rules]
 *     responses:
 *       200:
 *         description: List of crop rules
 */
router.get(
  '/crop-rules',
  async (_req: Request, res: Response, next: NextFunction) => {
    try {
      const rules = await prisma.cropRule.findMany({
        include: { crop: true, season: true },
      });
      res.json({ success: true, data: rules });
    } catch (error) {
      next(error);
    }
  }
);

/**
 * @swagger
 * /admin/crop-rules:
 *   post:
 *     summary: Create crop rule (Admin)
 *     tags: [Admin - Crop Rules]
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             properties:
 *               seasonId:
 *                 type: string
 *               region:
 *                 type: string
 *               cropId:
 *                 type: string
 *               recommended:
 *                 type: boolean
 *               riskLevel:
 *                 type: string
 *                 enum: [LOW, MEDIUM, HIGH]
 *               notes:
 *                 type: string
 *     responses:
 *       201:
 *         description: Crop rule created
 */
router.post(
  '/crop-rules',
  validate(cropRuleSchema),
  async (req: Request, res: Response, next: NextFunction) => {
    try {
      const rule = await prisma.cropRule.create({
        data: req.body,
        include: { crop: true, season: true },
      });
      res.status(201).json({ success: true, data: rule });
    } catch (error) {
      next(error);
    }
  }
);

/**
 * @swagger
 * /admin/crop-rules/{id}:
 *   put:
 *     summary: Update crop rule (Admin)
 *     tags: [Admin - Crop Rules]
 *     parameters:
 *       - in: path
 *         name: id
 *         required: true
 *         schema:
 *           type: string
 *     responses:
 *       200:
 *         description: Crop rule updated
 */
router.put(
  '/crop-rules/:id',
  validate(cropRuleSchema.partial()),
  async (req: Request, res: Response, next: NextFunction) => {
    try {
      const rule = await prisma.cropRule.update({
        where: { id: req.params.id },
        data: req.body,
        include: { crop: true, season: true },
      });
      res.json({ success: true, data: rule });
    } catch (error) {
      next(error);
    }
  }
);

/**
 * @swagger
 * /admin/crop-rules/{id}:
 *   delete:
 *     summary: Delete crop rule (Admin)
 *     tags: [Admin - Crop Rules]
 *     parameters:
 *       - in: path
 *         name: id
 *         required: true
 *         schema:
 *           type: string
 *     responses:
 *       200:
 *         description: Crop rule deleted
 */
router.delete(
  '/crop-rules/:id',
  async (req: Request, res: Response, next: NextFunction) => {
    try {
      await prisma.cropRule.delete({ where: { id: req.params.id } });
      res.json({ success: true, message: 'Crop rule deleted' });
    } catch (error) {
      next(error);
    }
  }
);

// ============ ADVISORIES CRUD ============

/**
 * @swagger
 * /admin/advisories:
 *   get:
 *     summary: Get all advisories (Admin)
 *     tags: [Admin - Advisories]
 *     responses:
 *       200:
 *         description: List of advisories
 */
router.get(
  '/advisories',
  async (_req: Request, res: Response, next: NextFunction) => {
    try {
      const advisories = await prisma.advisory.findMany({
        orderBy: { issuedAt: 'desc' },
      });
      res.json({ success: true, data: advisories });
    } catch (error) {
      next(error);
    }
  }
);

/**
 * @swagger
 * /admin/advisories:
 *   post:
 *     summary: Create advisory (Admin)
 *     tags: [Admin - Advisories]
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             $ref: '#/components/schemas/Advisory'
 *     responses:
 *       201:
 *         description: Advisory created
 */
router.post(
  '/advisories',
  validate(advisorySchema),
  async (req: AuthRequest, res: Response, next: NextFunction) => {
    try {
      const advisory = await prisma.advisory.create({
        data: {
          ...req.body,
          adminUserId: req.user!.id,
        },
      });
      res.status(201).json({ success: true, data: advisory });
    } catch (error) {
      next(error);
    }
  }
);

/**
 * @swagger
 * /admin/advisories/{id}:
 *   put:
 *     summary: Update advisory (Admin)
 *     tags: [Admin - Advisories]
 *     parameters:
 *       - in: path
 *         name: id
 *         required: true
 *         schema:
 *           type: string
 *     responses:
 *       200:
 *         description: Advisory updated
 */
router.put(
  '/advisories/:id',
  validate(advisorySchema.partial()),
  async (req: Request, res: Response, next: NextFunction) => {
    try {
      const advisory = await prisma.advisory.update({
        where: { id: req.params.id },
        data: req.body,
      });
      res.json({ success: true, data: advisory });
    } catch (error) {
      next(error);
    }
  }
);

/**
 * @swagger
 * /admin/advisories/{id}:
 *   delete:
 *     summary: Delete advisory (Admin)
 *     tags: [Admin - Advisories]
 *     parameters:
 *       - in: path
 *         name: id
 *         required: true
 *         schema:
 *           type: string
 *     responses:
 *       200:
 *         description: Advisory deleted
 */
router.delete(
  '/advisories/:id',
  async (req: Request, res: Response, next: NextFunction) => {
    try {
      await prisma.advisory.delete({ where: { id: req.params.id } });
      res.json({ success: true, message: 'Advisory deleted' });
    } catch (error) {
      next(error);
    }
  }
);

/**
 * @swagger
 * /admin/advisories/{id}/publish:
 *   post:
 *     summary: Publish advisory and notify farmers (Admin)
 *     tags: [Admin - Advisories]
 *     parameters:
 *       - in: path
 *         name: id
 *         required: true
 *         schema:
 *           type: string
 *     responses:
 *       200:
 *         description: Advisory published
 */
router.post(
  '/advisories/:id/publish',
  async (req: Request, res: Response, next: NextFunction) => {
    try {
      const advisory = await prisma.advisory.findUnique({
        where: { id: req.params.id },
      });

      if (!advisory) {
        throw new AppError('Advisory not found', 404);
      }

      if (advisory.publishedAt) {
        throw new AppError('Advisory already published', 400);
      }

      // Update advisory as published
      const updated = await prisma.advisory.update({
        where: { id: req.params.id },
        data: { publishedAt: new Date() },
      });

      // Find farmers in the target region (or all if no region specified)
      const profiles = await prisma.farmerProfile.findMany({
        where: advisory.region ? { region: advisory.region } : {},
        select: { userId: true },
      });

      // Create notifications for each farmer
      const notifications = profiles.map((profile) => ({
        userId: profile.userId,
        channel: 'IN_APP' as const,
        status: 'QUEUED' as const,
        message: `[${advisory.type}] ${advisory.title}: ${advisory.content}`,
        scheduledFor: new Date(),
        relatedAdvisoryId: advisory.id,
      }));

      if (notifications.length > 0) {
        await prisma.notificationLog.createMany({ data: notifications });
      }

      res.json({
        success: true,
        data: updated,
        message: `Advisory published. ${notifications.length} farmers notified.`,
      });
    } catch (error) {
      next(error);
    }
  }
);

// ============ DASHBOARD STATS ============

/**
 * @swagger
 * /admin/stats:
 *   get:
 *     summary: Get admin dashboard stats
 *     tags: [Admin]
 *     responses:
 *       200:
 *         description: Dashboard statistics
 */
router.get(
  '/stats',
  async (_req: Request, res: Response, next: NextFunction) => {
    try {
      const [
        totalFarmers,
        totalProfiles,
        totalRecommendations,
        pendingNotifications,
        totalAdvisories,
      ] = await Promise.all([
        prisma.user.count({ where: { role: 'FARMER' } }),
        prisma.farmerProfile.count(),
        prisma.recommendation.count(),
        prisma.notificationLog.count({ where: { status: 'QUEUED' } }),
        prisma.advisory.count(),
      ]);

      res.json({
        success: true,
        data: {
          totalFarmers,
          totalProfiles,
          totalRecommendations,
          pendingNotifications,
          totalAdvisories,
        },
      });
    } catch (error) {
      next(error);
    }
  }
);

export default router;
