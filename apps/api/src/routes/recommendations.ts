import { Router, Response, NextFunction } from 'express';
import { RecommendedCrop } from '@rwanda-farm-guide/shared';
import prisma from '../config/database';
import { authenticate, AuthRequest } from '../middleware/auth';
import { AppError } from '../middleware/errorHandler';

const router = Router();

// Task templates for each crop
const TASK_TEMPLATES = [
  {
    weekNumber: 1,
    taskName: 'Land Preparation',
    instructions:
      'Clear the field, plow and harrow. Add organic matter if available.',
  },
  {
    weekNumber: 2,
    taskName: 'Planting',
    instructions:
      'Plant seeds at recommended spacing and depth. Apply basal fertilizer.',
  },
  {
    weekNumber: 3,
    taskName: 'First Weeding',
    instructions:
      'Remove weeds around young plants. Be careful not to damage roots.',
  },
  {
    weekNumber: 4,
    taskName: 'Fertilizer Application',
    instructions:
      'Apply top-dressing fertilizer (urea/NPK) as recommended for your crop.',
  },
  {
    weekNumber: 6,
    taskName: 'Pest Monitoring',
    instructions:
      'Scout for pests and diseases. Take action if threshold is exceeded.',
  },
  {
    weekNumber: 8,
    taskName: 'Second Weeding',
    instructions:
      'Remove any remaining weeds. Hill up soil around plants if needed.',
  },
];

/**
 * @swagger
 * /recommendations/generate:
 *   post:
 *     summary: Generate seasonal recommendations for farmer
 *     tags: [Recommendations]
 *     requestBody:
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             properties:
 *               planStartDate:
 *                 type: string
 *                 format: date-time
 *     responses:
 *       200:
 *         description: Recommendations generated
 *       404:
 *         description: Profile or season not found
 */
router.post(
  '/generate',
  authenticate,
  async (req: AuthRequest, res: Response, next: NextFunction) => {
    try {
      // Get farmer's profile
      const profile = await prisma.farmerProfile.findUnique({
        where: { userId: req.user!.id },
      });

      if (!profile) {
        throw new AppError('Profile not found. Create a profile first.', 404);
      }

      // Get current season
      const today = new Date();
      const monthDay = `${String(today.getMonth() + 1).padStart(
        2,
        '0'
      )}-${String(today.getDate()).padStart(2, '0')}`;

      const seasons = await prisma.season.findMany();
      let currentSeason = null;

      for (const season of seasons) {
        const start = season.startMonthDay;
        const end = season.endMonthDay;

        if (start <= end) {
          if (monthDay >= start && monthDay <= end) {
            currentSeason = season;
            break;
          }
        } else {
          if (monthDay >= start || monthDay <= end) {
            currentSeason = season;
            break;
          }
        }
      }

      if (!currentSeason) {
        throw new AppError('No active season found', 404);
      }

      // Get crop rules for region and season
      const cropRules = await prisma.cropRule.findMany({
        where: {
          seasonId: currentSeason.id,
          region: profile.region,
          recommended: true,
        },
        include: { crop: true },
        orderBy: { riskLevel: 'asc' },
        take: 5,
      });

      if (cropRules.length === 0) {
        throw new AppError(
          'No crop recommendations found for your region and season',
          404
        );
      }

      // Build recommended crops
      const topCrops: RecommendedCrop[] = cropRules.map((rule) => ({
        cropId: rule.cropId,
        cropName: rule.crop.name,
        variety: rule.crop.variety || undefined,
        riskLevel: rule.riskLevel as 'LOW' | 'MEDIUM' | 'HIGH',
        daysToMaturity: rule.crop.daysToMaturity,
        notes: rule.notes || undefined,
      }));

      // Create recommendation
      const recommendation = await prisma.recommendation.create({
        data: {
          profileId: profile.id,
          seasonId: currentSeason.id,
          topCrops: topCrops,
          confidence: 0.85,
        },
        include: { season: true },
      });

      // Generate task plans for each recommended crop
      const planStartDate = req.body?.planStartDate
        ? new Date(req.body.planStartDate)
        : new Date();

      for (const crop of topCrops) {
        const harvestWeek = Math.ceil(crop.daysToMaturity / 7);

        // Create standard tasks
        for (const template of TASK_TEMPLATES) {
          const dueDate = new Date(planStartDate);
          dueDate.setDate(dueDate.getDate() + (template.weekNumber - 1) * 7);

          await prisma.taskPlan.create({
            data: {
              recommendationId: recommendation.id,
              cropId: crop.cropId,
              weekNumber: template.weekNumber,
              taskName: template.taskName,
              instructions: template.instructions,
              dueDate,
            },
          });

          // Create notification for this task
          await prisma.notificationLog.create({
            data: {
              userId: req.user!.id,
              channel: 'IN_APP',
              status: 'QUEUED',
              message: `${crop.cropName}: ${template.taskName} - ${template.instructions}`,
              scheduledFor: dueDate,
            },
          });
        }

        // Add harvest task
        const harvestDate = new Date(planStartDate);
        harvestDate.setDate(harvestDate.getDate() + crop.daysToMaturity);

        await prisma.taskPlan.create({
          data: {
            recommendationId: recommendation.id,
            cropId: crop.cropId,
            weekNumber: harvestWeek,
            taskName: 'Harvest',
            instructions: `Harvest ${crop.cropName}. Expected maturity: ${crop.daysToMaturity} days from planting.`,
            dueDate: harvestDate,
          },
        });

        await prisma.notificationLog.create({
          data: {
            userId: req.user!.id,
            channel: 'IN_APP',
            status: 'QUEUED',
            message: `${crop.cropName}: Time to harvest! Your crop should be ready.`,
            scheduledFor: harvestDate,
          },
        });
      }

      // Fetch complete recommendation with tasks
      const fullRecommendation = await prisma.recommendation.findUnique({
        where: { id: recommendation.id },
        include: {
          season: true,
          taskPlans: {
            include: { crop: true },
            orderBy: [{ cropId: 'asc' }, { weekNumber: 'asc' }],
          },
        },
      });

      res.json({ success: true, data: fullRecommendation });
    } catch (error) {
      next(error);
    }
  }
);

/**
 * @swagger
 * /recommendations/latest:
 *   get:
 *     summary: Get latest recommendation for farmer
 *     tags: [Recommendations]
 *     responses:
 *       200:
 *         description: Latest recommendation
 */
router.get(
  '/latest',
  authenticate,
  async (req: AuthRequest, res: Response, next: NextFunction) => {
    try {
      const profile = await prisma.farmerProfile.findUnique({
        where: { userId: req.user!.id },
      });

      if (!profile) {
        throw new AppError('Profile not found', 404);
      }

      const recommendation = await prisma.recommendation.findFirst({
        where: { profileId: profile.id },
        orderBy: { createdAt: 'desc' },
        include: {
          season: true,
          taskPlans: {
            include: { crop: true },
            orderBy: [{ cropId: 'asc' }, { weekNumber: 'asc' }],
          },
        },
      });

      res.json({ success: true, data: recommendation });
    } catch (error) {
      next(error);
    }
  }
);

/**
 * @swagger
 * /recommendations:
 *   get:
 *     summary: Get all recommendations for farmer
 *     tags: [Recommendations]
 *     responses:
 *       200:
 *         description: List of recommendations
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

      const recommendations = await prisma.recommendation.findMany({
        where: { profileId: profile.id },
        orderBy: { createdAt: 'desc' },
        include: { season: true },
      });

      res.json({ success: true, data: recommendations });
    } catch (error) {
      next(error);
    }
  }
);

/**
 * @swagger
 * /recommendations/{id}:
 *   delete:
 *     summary: Delete a recommendation and its task plans
 *     tags: [Recommendations]
 *     parameters:
 *       - in: path
 *         name: id
 *         required: true
 *         schema:
 *           type: string
 *     responses:
 *       200:
 *         description: Recommendation deleted
 *       404:
 *         description: Recommendation not found
 */
router.delete(
  '/:id',
  authenticate,
  async (req: AuthRequest, res: Response, next: NextFunction) => {
    try {
      const { id } = req.params;

      const profile = await prisma.farmerProfile.findUnique({
        where: { userId: req.user!.id },
      });

      if (!profile) {
        throw new AppError('Profile not found', 404);
      }

      // Find the recommendation and verify ownership
      const recommendation = await prisma.recommendation.findFirst({
        where: { id, profileId: profile.id },
      });

      if (!recommendation) {
        throw new AppError('Recommendation not found', 404);
      }

      // Delete associated task plans first (this will cascade to notifications via relation)
      await prisma.taskPlan.deleteMany({
        where: { recommendationId: id },
      });

      // Delete the recommendation
      await prisma.recommendation.delete({
        where: { id },
      });

      res.json({
        success: true,
        message: 'Recommendation deleted successfully',
      });
    } catch (error) {
      next(error);
    }
  }
);

// =========== CROP CONFIRMATION ENDPOINTS ===========

/**
 * @swagger
 * /recommendations/{id}/confirmations:
 *   get:
 *     summary: Get crop confirmations for a recommendation
 *     tags: [Recommendations]
 */
router.get(
  '/:id/confirmations',
  authenticate,
  async (req: AuthRequest, res: Response, next: NextFunction) => {
    try {
      const { id } = req.params;

      const profile = await prisma.farmerProfile.findUnique({
        where: { userId: req.user!.id },
      });

      if (!profile) {
        throw new AppError('Profile not found', 404);
      }

      const recommendation = await prisma.recommendation.findFirst({
        where: { id, profileId: profile.id },
        include: {
          cropConfirmations: {
            include: {
              crop: true,
            },
          },
        },
      });

      if (!recommendation) {
        throw new AppError('Recommendation not found', 404);
      }

      res.json({
        success: true,
        data: recommendation.cropConfirmations,
      });
    } catch (error) {
      next(error);
    }
  }
);

/**
 * @swagger
 * /recommendations/{id}/confirm-crops:
 *   post:
 *     summary: Confirm crop selections for a recommendation
 *     tags: [Recommendations]
 */
router.post(
  '/:id/confirm-crops',
  authenticate,
  async (req: AuthRequest, res: Response, next: NextFunction) => {
    try {
      const { id } = req.params;
      const { crops } = req.body; // Array of { cropId, allocatedHa, notes? }

      if (!crops || !Array.isArray(crops) || crops.length === 0) {
        throw new AppError('Please select at least one crop', 400);
      }

      const profile = await prisma.farmerProfile.findUnique({
        where: { userId: req.user!.id },
      });

      if (!profile) {
        throw new AppError('Profile not found', 404);
      }

      const recommendation = await prisma.recommendation.findFirst({
        where: { id, profileId: profile.id },
      });

      if (!recommendation) {
        throw new AppError('Recommendation not found', 404);
      }

      // Get farm size
      const farmSizeHa = profile.farmSizeHa;

      // Determine max crops allowed based on farm size
      let maxCrops = 1;
      if (farmSizeHa >= 2) {
        maxCrops = 3;
      } else if (farmSizeHa >= 1) {
        maxCrops = 2;
      }

      if (crops.length > maxCrops) {
        throw new AppError(
          `Your farm size (${farmSizeHa} ha) allows maximum ${maxCrops} crop(s)`,
          400
        );
      }

      // Calculate total allocated hectares
      const totalAllocatedHa = crops.reduce(
        (sum: number, c: any) => sum + (c.allocatedHa || 0),
        0
      );

      if (totalAllocatedHa > farmSizeHa) {
        throw new AppError(
          `Total allocated area (${totalAllocatedHa} ha) exceeds farm size (${farmSizeHa} ha)`,
          400
        );
      }

      // Get crop details to check minimum requirements
      const cropIds = crops.map((c: any) => c.cropId);
      const cropDetails = await prisma.crop.findMany({
        where: { id: { in: cropIds } },
        include: {
          compatibleWith: { include: { companionCrop: true } },
          compatibleAs: { include: { primaryCrop: true } },
        },
      });

      // Validate each crop's minimum hectares
      for (const crop of crops) {
        const cropInfo = cropDetails.find((c) => c.id === crop.cropId);
        if (!cropInfo) {
          throw new AppError(`Crop not found: ${crop.cropId}`, 400);
        }
        if (crop.allocatedHa < cropInfo.minHaRequired) {
          throw new AppError(
            `${cropInfo.name} requires minimum ${cropInfo.minHaRequired} ha, you allocated ${crop.allocatedHa} ha`,
            400
          );
        }
      }

      // Check crop compatibility if multiple crops selected
      if (crops.length > 1) {
        const compatibilityIssues: string[] = [];

        for (let i = 0; i < cropIds.length; i++) {
          for (let j = i + 1; j < cropIds.length; j++) {
            const crop1 = cropDetails.find((c) => c.id === cropIds[i]);
            const crop2 = cropDetails.find((c) => c.id === cropIds[j]);

            if (!crop1 || !crop2) continue;

            // Check if crops are compatible (either direction)
            const isCompatible =
              crop1.compatibleWith.some(
                (c) => c.companionCropId === crop2.id
              ) ||
              crop1.compatibleAs.some((c) => c.primaryCropId === crop2.id) ||
              crop2.compatibleWith.some(
                (c) => c.companionCropId === crop1.id
              ) ||
              crop2.compatibleAs.some((c) => c.primaryCropId === crop1.id);

            // For small farms (< 1ha), crops MUST be compatible for intercropping
            if (farmSizeHa < 1 && !isCompatible) {
              compatibilityIssues.push(
                `${crop1.name} and ${crop2.name} cannot be grown together on small farms`
              );
            }
          }
        }

        if (compatibilityIssues.length > 0) {
          throw new AppError(compatibilityIssues.join('. '), 400);
        }
      }

      // Delete existing confirmations for this recommendation
      await prisma.cropConfirmation.deleteMany({
        where: { recommendationId: id },
      });

      // Create new confirmations
      const confirmations = await Promise.all(
        crops.map((crop: any) =>
          prisma.cropConfirmation.create({
            data: {
              recommendationId: id,
              cropId: crop.cropId,
              allocatedHa: crop.allocatedHa,
              notes: crop.notes,
            },
            include: { crop: true },
          })
        )
      );

      res.json({
        success: true,
        data: confirmations,
        message: `Successfully confirmed ${confirmations.length} crop(s)`,
      });
    } catch (error) {
      next(error);
    }
  }
);

/**
 * @swagger
 * /recommendations/crop-compatibility:
 *   get:
 *     summary: Get crop compatibility information
 *     tags: [Recommendations]
 */
router.get(
  '/crop-compatibility',
  authenticate,
  async (req: AuthRequest, res: Response, next: NextFunction) => {
    try {
      const compatibilities = await prisma.cropCompatibility.findMany({
        include: {
          primaryCrop: true,
          companionCrop: true,
        },
      });

      res.json({
        success: true,
        data: compatibilities,
      });
    } catch (error) {
      next(error);
    }
  }
);

/**
 * @swagger
 * /recommendations/farm-limits:
 *   get:
 *     summary: Get crop limits based on farmer's farm size
 *     tags: [Recommendations]
 */
router.get(
  '/farm-limits',
  authenticate,
  async (req: AuthRequest, res: Response, next: NextFunction) => {
    try {
      const profile = await prisma.farmerProfile.findUnique({
        where: { userId: req.user!.id },
      });

      if (!profile) {
        throw new AppError('Profile not found', 404);
      }

      const farmSizeHa = profile.farmSizeHa;

      // Determine max crops allowed based on farm size
      let maxCrops = 1;
      let recommendation = 'single crop recommended';

      if (farmSizeHa >= 2) {
        maxCrops = 3;
        recommendation = 'up to 3 crops with intercropping';
      } else if (farmSizeHa >= 1) {
        maxCrops = 2;
        recommendation = 'up to 2 compatible crops';
      } else if (farmSizeHa >= 0.5) {
        maxCrops = 1;
        recommendation = 'focus on one main crop';
      }

      res.json({
        success: true,
        data: {
          farmSizeHa,
          maxCrops,
          recommendation,
          requiresCompatibilityCheck: farmSizeHa < 1,
        },
      });
    } catch (error) {
      next(error);
    }
  }
);

export default router;
