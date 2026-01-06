import { Router, Request, Response, NextFunction } from 'express';
import prisma from '../config/database';
import { AppError } from '../middleware/errorHandler';

const router = Router();

/**
 * @swagger
 * /seasons:
 *   get:
 *     summary: Get all seasons
 *     tags: [Seasons]
 *     security: []
 *     responses:
 *       200:
 *         description: List of seasons
 */
router.get('/', async (_req: Request, res: Response, next: NextFunction) => {
  try {
    const seasons = await prisma.season.findMany();
    res.json({ success: true, data: seasons });
  } catch (error) {
    next(error);
  }
});

/**
 * @swagger
 * /seasons/current:
 *   get:
 *     summary: Get current season based on date
 *     tags: [Seasons]
 *     security: []
 *     responses:
 *       200:
 *         description: Current season
 *       404:
 *         description: No season found for current date
 */
router.get(
  '/current',
  async (_req: Request, res: Response, next: NextFunction) => {
    try {
      const today = new Date();
      const monthDay = `${String(today.getMonth() + 1).padStart(
        2,
        '0'
      )}-${String(today.getDate()).padStart(2, '0')}`;

      const seasons = await prisma.season.findMany();

      // Find the current season by checking if today's date falls within the range
      let currentSeason = null;
      for (const season of seasons) {
        const start = season.startMonthDay;
        const end = season.endMonthDay;

        // Handle seasons that span year boundary (e.g., Oct-Jan)
        if (start <= end) {
          // Normal range (e.g., Mar-Jun)
          if (monthDay >= start && monthDay <= end) {
            currentSeason = season;
            break;
          }
        } else {
          // Spans year boundary (e.g., Oct-Jan)
          if (monthDay >= start || monthDay <= end) {
            currentSeason = season;
            break;
          }
        }
      }

      if (!currentSeason) {
        throw new AppError('No season found for current date', 404);
      }

      res.json({ success: true, data: currentSeason });
    } catch (error) {
      next(error);
    }
  }
);

export default router;
