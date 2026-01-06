import { Router, Response, NextFunction } from 'express';
import prisma from '../config/database';
import { authenticate, AuthRequest } from '../middleware/auth';
import { AppError } from '../middleware/errorHandler';

const router = Router();

// Middleware to check farmer role
const requireFarmer = (req: AuthRequest, res: Response, next: NextFunction) => {
  if (req.user?.role !== 'FARMER') {
    throw new AppError('Access denied. Farmer role required.', 403);
  }
  next();
};

/**
 * @swagger
 * /budget-plans:
 *   get:
 *     summary: Get all budget plans for the farmer
 *     tags: [Budget Plans]
 */
router.get(
  '/',
  authenticate,
  requireFarmer,
  async (req: AuthRequest, res: Response, next: NextFunction) => {
    try {
      const farmerProfile = await prisma.farmerProfile.findUnique({
        where: { userId: req.user!.id },
      });

      if (!farmerProfile) {
        throw new AppError('Farmer profile not found', 404);
      }

      const plans = await prisma.budgetPlan.findMany({
        where: { farmerId: farmerProfile.id },
        include: {
          season: true,
          items: true,
          commitments: {
            include: {
              investor: {
                include: {
                  user: { select: { name: true, email: true } },
                },
              },
            },
          },
        },
        orderBy: { createdAt: 'desc' },
      });

      // Calculate funding progress for each plan
      const plansWithProgress = plans.map((plan) => {
        const totalCommitted = plan.commitments
          .filter((c) => c.status !== 'CANCELLED')
          .reduce((sum, c) => sum + c.amount, 0);
        const fundingPercent = (totalCommitted / plan.totalAmount) * 100;

        return {
          ...plan,
          totalCommitted,
          fundingPercent: Math.min(fundingPercent, 100),
          remainingAmount: Math.max(plan.totalAmount - totalCommitted, 0),
        };
      });

      res.json({ success: true, data: plansWithProgress });
    } catch (error) {
      next(error);
    }
  }
);

/**
 * @swagger
 * /budget-plans/{id}:
 *   get:
 *     summary: Get single budget plan details
 *     tags: [Budget Plans]
 */
router.get(
  '/:id',
  authenticate,
  async (req: AuthRequest, res: Response, next: NextFunction) => {
    try {
      const { id } = req.params;

      const plan = await prisma.budgetPlan.findUnique({
        where: { id },
        include: {
          season: true,
          items: true,
          farmer: {
            include: {
              user: { select: { name: true, email: true, phone: true } },
            },
          },
          commitments: {
            include: {
              investor: {
                include: {
                  user: { select: { name: true, email: true } },
                },
              },
            },
          },
        },
      });

      if (!plan) {
        throw new AppError('Budget plan not found', 404);
      }

      // Calculate funding progress
      const totalCommitted = plan.commitments
        .filter((c) => c.status !== 'CANCELLED')
        .reduce((sum, c) => sum + c.amount, 0);
      const fundingPercent = (totalCommitted / plan.totalAmount) * 100;

      res.json({
        success: true,
        data: {
          ...plan,
          totalCommitted,
          fundingPercent: Math.min(fundingPercent, 100),
          remainingAmount: Math.max(plan.totalAmount - totalCommitted, 0),
        },
      });
    } catch (error) {
      next(error);
    }
  }
);

/**
 * @swagger
 * /budget-plans:
 *   post:
 *     summary: Create a new budget plan
 *     tags: [Budget Plans]
 */
router.post(
  '/',
  authenticate,
  requireFarmer,
  async (req: AuthRequest, res: Response, next: NextFunction) => {
    try {
      const { seasonId, title, description, items } = req.body;

      const farmerProfile = await prisma.farmerProfile.findUnique({
        where: { userId: req.user!.id },
      });

      if (!farmerProfile) {
        throw new AppError('Farmer profile not found', 404);
      }

      // Calculate total amount from items
      const totalAmount = items.reduce(
        (sum: number, item: any) => sum + item.amount * (item.quantity || 1),
        0
      );

      const plan = await prisma.budgetPlan.create({
        data: {
          farmerId: farmerProfile.id,
          seasonId,
          title,
          description,
          totalAmount,
          status: 'DRAFT',
          items: {
            create: items.map((item: any) => ({
              category: item.category,
              description: item.description,
              amount: item.amount,
              quantity: item.quantity || 1,
              unitPrice: item.unitPrice,
              notes: item.notes,
            })),
          },
        },
        include: {
          season: true,
          items: true,
        },
      });

      res.status(201).json({ success: true, data: plan });
    } catch (error) {
      next(error);
    }
  }
);

/**
 * @swagger
 * /budget-plans/{id}:
 *   put:
 *     summary: Update a budget plan (only if DRAFT)
 *     tags: [Budget Plans]
 */
router.put(
  '/:id',
  authenticate,
  requireFarmer,
  async (req: AuthRequest, res: Response, next: NextFunction) => {
    try {
      const { id } = req.params;
      const { title, description, items } = req.body;

      const farmerProfile = await prisma.farmerProfile.findUnique({
        where: { userId: req.user!.id },
      });

      if (!farmerProfile) {
        throw new AppError('Farmer profile not found', 404);
      }

      const existing = await prisma.budgetPlan.findFirst({
        where: { id, farmerId: farmerProfile.id },
      });

      if (!existing) {
        throw new AppError('Budget plan not found', 404);
      }

      if (existing.status !== 'DRAFT') {
        throw new AppError('Can only edit plans in DRAFT status', 400);
      }

      // Calculate new total
      const totalAmount = items
        ? items.reduce(
            (sum: number, item: any) =>
              sum + item.amount * (item.quantity || 1),
            0
          )
        : existing.totalAmount;

      // Delete old items and create new ones
      if (items) {
        await prisma.budgetItem.deleteMany({ where: { planId: id } });
      }

      const plan = await prisma.budgetPlan.update({
        where: { id },
        data: {
          title: title || existing.title,
          description: description ?? existing.description,
          totalAmount,
          ...(items && {
            items: {
              create: items.map((item: any) => ({
                category: item.category,
                description: item.description,
                amount: item.amount,
                quantity: item.quantity || 1,
                unitPrice: item.unitPrice,
                notes: item.notes,
              })),
            },
          }),
        },
        include: {
          season: true,
          items: true,
        },
      });

      res.json({ success: true, data: plan });
    } catch (error) {
      next(error);
    }
  }
);

/**
 * @swagger
 * /budget-plans/{id}/submit:
 *   post:
 *     summary: Submit budget plan for investor review
 *     tags: [Budget Plans]
 */
router.post(
  '/:id/submit',
  authenticate,
  requireFarmer,
  async (req: AuthRequest, res: Response, next: NextFunction) => {
    try {
      const { id } = req.params;

      const farmerProfile = await prisma.farmerProfile.findUnique({
        where: { userId: req.user!.id },
      });

      if (!farmerProfile) {
        throw new AppError('Farmer profile not found', 404);
      }

      const existing = await prisma.budgetPlan.findFirst({
        where: { id, farmerId: farmerProfile.id },
        include: { items: true },
      });

      if (!existing) {
        throw new AppError('Budget plan not found', 404);
      }

      if (existing.status !== 'DRAFT') {
        throw new AppError('Plan is already submitted', 400);
      }

      if (existing.items.length === 0) {
        throw new AppError('Cannot submit empty budget plan', 400);
      }

      const plan = await prisma.budgetPlan.update({
        where: { id },
        data: {
          status: 'SUBMITTED',
          submittedAt: new Date(),
        },
        include: {
          season: true,
          items: true,
        },
      });

      // Notify all investors about the new plan
      const investors = await prisma.investorProfile.findMany({
        select: { userId: true },
      });

      const farmerUser = await prisma.user.findUnique({
        where: { id: req.user!.id },
        select: { name: true },
      });

      await Promise.all(
        investors.map((inv) =>
          prisma.notificationLog.create({
            data: {
              userId: inv.userId,
              title: 'New Budget Plan Available',
              message: `${
                farmerUser?.name || 'A farmer'
              } has submitted a budget plan "${
                plan.title
              }" requesting $${plan.totalAmount.toLocaleString()} USD for ${
                plan.season.name
              }.`,
              type: 'GENERAL',
            },
          })
        )
      );

      res.json({
        success: true,
        data: plan,
        message: 'Budget plan submitted to investors',
      });
    } catch (error) {
      next(error);
    }
  }
);

/**
 * @swagger
 * /budget-plans/{id}:
 *   delete:
 *     summary: Delete a budget plan (only if DRAFT)
 *     tags: [Budget Plans]
 */
router.delete(
  '/:id',
  authenticate,
  requireFarmer,
  async (req: AuthRequest, res: Response, next: NextFunction) => {
    try {
      const { id } = req.params;

      const farmerProfile = await prisma.farmerProfile.findUnique({
        where: { userId: req.user!.id },
      });

      if (!farmerProfile) {
        throw new AppError('Farmer profile not found', 404);
      }

      const existing = await prisma.budgetPlan.findFirst({
        where: { id, farmerId: farmerProfile.id },
      });

      if (!existing) {
        throw new AppError('Budget plan not found', 404);
      }

      if (existing.status !== 'DRAFT') {
        throw new AppError('Can only delete plans in DRAFT status', 400);
      }

      await prisma.budgetPlan.delete({ where: { id } });

      res.json({ success: true, message: 'Budget plan deleted' });
    } catch (error) {
      next(error);
    }
  }
);

/**
 * @swagger
 * /budget-plans/categories:
 *   get:
 *     summary: Get expense categories for budget items
 *     tags: [Budget Plans]
 */
router.get(
  '/categories/list',
  authenticate,
  async (_req: AuthRequest, res: Response) => {
    const categories = [
      { value: 'SEEDS', label: 'Seeds', icon: '🌱' },
      { value: 'FERTILIZER', label: 'Fertilizer', icon: '🧪' },
      { value: 'PESTICIDES', label: 'Pesticides', icon: '🐛' },
      { value: 'LABOR', label: 'Labor', icon: '👷' },
      { value: 'EQUIPMENT', label: 'Equipment', icon: '🔧' },
      { value: 'IRRIGATION', label: 'Irrigation', icon: '💧' },
      { value: 'TRANSPORT', label: 'Transport', icon: '🚚' },
      { value: 'OTHER', label: 'Other', icon: '📦' },
    ];

    res.json({ success: true, data: categories });
  }
);

/**
 * @swagger
 * /budget-plans/progress:
 *   get:
 *     summary: Get progress tracking - planned vs actual spending by category
 *     tags: [Budget Plans]
 */
router.get(
  '/progress/tracking',
  authenticate,
  requireFarmer,
  async (req: AuthRequest, res: Response, next: NextFunction) => {
    try {
      const farmerProfile = await prisma.farmerProfile.findUnique({
        where: { userId: req.user!.id },
      });

      if (!farmerProfile) {
        throw new AppError('Farmer profile not found', 404);
      }

      // Get all active/funded budget plans
      const budgetPlans = await prisma.budgetPlan.findMany({
        where: {
          farmerId: farmerProfile.id,
          status: {
            in: ['ACTIVE', 'FULLY_FUNDED', 'PARTIALLY_FUNDED', 'COMPLETED'],
          },
        },
        include: {
          season: true,
          items: true,
          commitments: {
            where: { status: { in: ['CONFIRMED', 'DISBURSED'] } },
          },
        },
        orderBy: { createdAt: 'desc' },
      });

      // Get all fund allocations and expenses
      const fundAllocations = await prisma.fundAllocation.findMany({
        where: {
          farmerId: farmerProfile.id,
          status: { in: ['DISBURSED', 'COMPLETED'] },
        },
        include: {
          expenses: true,
        },
      });

      // Aggregate planned spending by category
      const plannedByCategory: Record<string, number> = {};
      const categories = [
        'SEEDS',
        'FERTILIZER',
        'PESTICIDES',
        'LABOR',
        'EQUIPMENT',
        'IRRIGATION',
        'TRANSPORT',
        'OTHER',
      ];

      categories.forEach((cat) => {
        plannedByCategory[cat] = 0;
      });

      budgetPlans.forEach((plan) => {
        plan.items.forEach((item) => {
          const amount = item.amount * item.quantity;
          plannedByCategory[item.category] =
            (plannedByCategory[item.category] || 0) + amount;
        });
      });

      // Aggregate actual spending by category
      const actualByCategory: Record<string, number> = {};
      categories.forEach((cat) => {
        actualByCategory[cat] = 0;
      });

      fundAllocations.forEach((allocation) => {
        allocation.expenses.forEach((expense) => {
          actualByCategory[expense.category] =
            (actualByCategory[expense.category] || 0) + expense.amount;
        });
      });

      // Calculate totals
      const totalPlanned = Object.values(plannedByCategory).reduce(
        (sum, val) => sum + val,
        0
      );
      const totalActual = Object.values(actualByCategory).reduce(
        (sum, val) => sum + val,
        0
      );
      const totalFunded = budgetPlans.reduce(
        (sum, plan) => sum + plan.commitments.reduce((s, c) => s + c.amount, 0),
        0
      );
      const totalReceived = fundAllocations.reduce(
        (sum, a) => sum + a.amount,
        0
      );

      // Build category breakdown
      const categoryBreakdown = categories
        .map((category) => {
          const planned = plannedByCategory[category] || 0;
          const actual = actualByCategory[category] || 0;
          const variance = planned - actual;
          const percentUsed = planned > 0 ? (actual / planned) * 100 : 0;

          return {
            category,
            planned,
            actual,
            variance,
            percentUsed: Math.min(percentUsed, 999), // Cap at 999% for display
            status:
              actual > planned
                ? 'over'
                : actual === planned
                ? 'on-track'
                : 'under',
          };
        })
        .filter((c) => c.planned > 0 || c.actual > 0);

      // Recent expenses (last 10)
      const recentExpenses = fundAllocations
        .flatMap((a) =>
          a.expenses.map((e) => ({
            ...e,
            allocationPurpose: a.purpose,
          }))
        )
        .sort(
          (a, b) =>
            new Date(b.expenseDate).getTime() -
            new Date(a.expenseDate).getTime()
        )
        .slice(0, 10);

      // Monthly spending trend (last 6 months)
      const sixMonthsAgo = new Date();
      sixMonthsAgo.setMonth(sixMonthsAgo.getMonth() - 6);

      const expensesByMonth: Record<string, number> = {};
      fundAllocations.forEach((allocation) => {
        allocation.expenses.forEach((expense) => {
          if (new Date(expense.expenseDate) >= sixMonthsAgo) {
            const monthKey = new Date(expense.expenseDate)
              .toISOString()
              .slice(0, 7); // YYYY-MM
            expensesByMonth[monthKey] =
              (expensesByMonth[monthKey] || 0) + expense.amount;
          }
        });
      });

      const monthlyTrend = Object.entries(expensesByMonth)
        .sort(([a], [b]) => a.localeCompare(b))
        .map(([month, amount]) => ({
          month,
          amount,
        }));

      res.json({
        success: true,
        data: {
          summary: {
            totalPlanned,
            totalActual,
            totalVariance: totalPlanned - totalActual,
            overallPercentUsed:
              totalPlanned > 0 ? (totalActual / totalPlanned) * 100 : 0,
            totalFunded,
            totalReceived,
            budgetPlansCount: budgetPlans.length,
            allocationsCount: fundAllocations.length,
          },
          categoryBreakdown,
          recentExpenses,
          monthlyTrend,
          budgetPlans: budgetPlans.map((p) => {
            const totalCommitted = p.commitments.reduce(
              (s, c) => s + c.amount,
              0
            );
            const fundingPercent =
              p.totalAmount > 0 ? (totalCommitted / p.totalAmount) * 100 : 0;

            // Get related fund allocations for this budget plan
            const relatedAllocations = fundAllocations.filter((a) =>
              a.purpose.includes(p.title)
            );
            const totalDisbursed = relatedAllocations.reduce(
              (s, a) => s + a.amount,
              0
            );
            const totalSpent = relatedAllocations.reduce(
              (s, a) => s + a.expenses.reduce((es, e) => es + e.amount, 0),
              0
            );

            return {
              id: p.id,
              title: p.title,
              season: p.season.name,
              totalAmount: p.totalAmount,
              status: p.status,
              totalCommitted,
              totalDisbursed,
              totalSpent,
              fundingPercent,
              spendingPercent:
                totalDisbursed > 0 ? (totalSpent / totalDisbursed) * 100 : 0,
              items: p.items.map((item) => ({
                id: item.id,
                category: item.category,
                description: item.description,
                quantity: item.quantity,
                amount: item.amount,
                totalCost: item.amount * item.quantity,
              })),
            };
          }),
        },
      });
    } catch (error) {
      next(error);
    }
  }
);

export default router;
