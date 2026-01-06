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
 * /farmer-investments:
 *   get:
 *     summary: Get all investments received by the farmer
 *     tags: [Farmer Investments]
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

      // Get all fund allocations (both direct and from budget plans)
      const investments = await prisma.fundAllocation.findMany({
        where: {
          farmerId: farmerProfile.id,
          status: { in: ['APPROVED', 'DISBURSED', 'COMPLETED'] },
        },
        include: {
          investor: {
            include: {
              user: {
                select: { name: true, email: true },
              },
            },
          },
          expenses: {
            orderBy: { expenseDate: 'desc' },
          },
        },
        orderBy: { allocatedAt: 'desc' },
      });

      // Get budget plan commitments that are ONLY pending (not yet disbursed with FundAllocation)
      // These are commitments that are CONFIRMED but not yet DISBURSED - they don't have active FundAllocations yet
      const pendingCommitments = await prisma.investorCommitment.findMany({
        where: {
          plan: {
            farmerId: farmerProfile.id,
          },
          status: 'CONFIRMED', // Only confirmed, not yet disbursed
        },
        include: {
          investor: {
            include: {
              user: {
                select: { name: true, email: true },
              },
            },
          },
          plan: {
            include: {
              season: true,
            },
          },
        },
        orderBy: { committedAt: 'desc' },
      });

      // Mark allocations with their source type
      const allInvestments = investments.map((i) => {
        const isBudgetPlan = i.purpose.startsWith('Budget Plan:');
        return {
          ...i,
          source: isBudgetPlan ? ('BUDGET_PLAN' as const) : ('DIRECT' as const),
          planId: null,
          sharePercent: null,
        };
      });

      // Sort by date
      allInvestments.sort(
        (a, b) =>
          new Date(b.allocatedAt).getTime() - new Date(a.allocatedAt).getTime()
      );

      // Calculate stats
      const totalReceived = investments
        .filter((i) => i.status === 'DISBURSED' || i.status === 'COMPLETED')
        .reduce((sum, i) => sum + i.amount, 0);

      const totalCommittedPending = pendingCommitments.reduce(
        (sum, c) => sum + c.amount,
        0
      );

      const totalSpent = investments.reduce(
        (sum, i) => sum + i.expenses.reduce((s, e) => s + e.amount, 0),
        0
      );

      res.json({
        success: true,
        data: {
          investments: allInvestments,
          pendingCommitments: pendingCommitments.map((c) => ({
            id: c.id,
            amount: c.amount,
            planTitle: c.plan.title,
            seasonName: c.plan.season.name,
            investorName: c.investor.companyName || c.investor.user.name,
            committedAt: c.committedAt,
            sharePercent: c.sharePercent,
          })),
          stats: {
            totalReceived,
            totalSpent,
            remaining: totalReceived - totalSpent,
            investmentCount: allInvestments.filter(
              (i) => i.status === 'DISBURSED'
            ).length,
            totalCommittedPending,
            directInvestments: allInvestments.filter(
              (i) => i.source === 'DIRECT'
            ).length,
            budgetPlanInvestments: allInvestments.filter(
              (i) => i.source === 'BUDGET_PLAN'
            ).length,
          },
        },
      });
    } catch (error) {
      next(error);
    }
  }
);

/**
 * @swagger
 * /farmer-investments/expense-categories:
 *   get:
 *     summary: Get available expense categories
 *     tags: [Farmer Investments]
 */
router.get(
  '/expense-categories',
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
 * /farmer-investments/{id}:
 *   get:
 *     summary: Get single investment details
 *     tags: [Farmer Investments]
 */
router.get(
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

      const investment = await prisma.fundAllocation.findFirst({
        where: {
          id,
          farmerId: farmerProfile.id,
        },
        include: {
          investor: {
            include: {
              user: {
                select: { name: true, email: true },
              },
            },
          },
          expenses: {
            orderBy: { expenseDate: 'desc' },
          },
        },
      });

      if (!investment) {
        throw new AppError('Investment not found', 404);
      }

      res.json({ success: true, data: investment });
    } catch (error) {
      next(error);
    }
  }
);

/**
 * @swagger
 * /farmer-investments/{id}/expenses:
 *   post:
 *     summary: Add expense to an investment
 *     tags: [Farmer Investments]
 */
router.post(
  '/:id/expenses',
  authenticate,
  requireFarmer,
  async (req: AuthRequest, res: Response, next: NextFunction) => {
    try {
      const { id } = req.params;
      const { category, description, amount, receiptUrl, expenseDate } =
        req.body;

      const farmerProfile = await prisma.farmerProfile.findUnique({
        where: { userId: req.user!.id },
      });

      if (!farmerProfile) {
        throw new AppError('Farmer profile not found', 404);
      }

      // Verify the investment belongs to this farmer and is disbursed
      const investment = await prisma.fundAllocation.findFirst({
        where: {
          id,
          farmerId: farmerProfile.id,
          status: { in: ['DISBURSED', 'COMPLETED'] },
        },
        include: {
          investor: true,
          expenses: true,
        },
      });

      if (!investment) {
        throw new AppError('Investment not found or not yet disbursed', 404);
      }

      // Check if adding this expense exceeds the allocated amount
      const currentSpent = investment.expenses.reduce(
        (sum, e) => sum + e.amount,
        0
      );
      if (currentSpent + amount > investment.amount) {
        throw new AppError(
          `Cannot add expense. Would exceed allocated amount. Remaining: $${
            investment.amount - currentSpent
          } USD`,
          400
        );
      }

      // Create the expense
      const expense = await prisma.fundExpense.create({
        data: {
          allocationId: id,
          category,
          description,
          amount,
          receiptUrl,
          expenseDate: expenseDate ? new Date(expenseDate) : new Date(),
        },
      });

      // Get farmer name for notification
      const farmerUser = await prisma.user.findUnique({
        where: { id: req.user!.id },
        select: { name: true },
      });

      // Get investor user ID for notification
      const investorProfile = await prisma.investorProfile.findUnique({
        where: { id: investment.investorId },
        select: { userId: true },
      });

      // Create notification for the investor
      if (investorProfile) {
        await prisma.notificationLog.create({
          data: {
            userId: investorProfile.userId,
            title: 'Investment Expense Recorded',
            message: `${
              farmerUser?.name || 'A farmer'
            } has recorded an expense: ${category} - ${description} for $${amount.toLocaleString()} USD on ${new Date(
              expense.expenseDate
            ).toLocaleDateString()}`,
            type: 'EXPENSE_RECORDED',
            relatedExpenseId: expense.id,
          },
        });
      }

      // Create notification for all admins
      const admins = await prisma.user.findMany({
        where: { role: 'ADMIN' },
        select: { id: true },
      });

      await Promise.all(
        admins.map((admin) =>
          prisma.notificationLog.create({
            data: {
              userId: admin.id,
              title: 'Investment Expense Recorded',
              message: `${
                farmerUser?.name || 'A farmer'
              } has recorded an expense: ${category} - ${description} for $${amount.toLocaleString()} USD on ${new Date(
                expense.expenseDate
              ).toLocaleDateString()}`,
              type: 'EXPENSE_RECORDED',
              relatedExpenseId: expense.id,
            },
          })
        )
      );

      res.status(201).json({
        success: true,
        data: expense,
        message:
          'Expense recorded and notifications sent to investor and admin',
      });
    } catch (error) {
      next(error);
    }
  }
);

/**
 * @swagger
 * /farmer-investments/{id}/expenses/{expenseId}:
 *   put:
 *     summary: Update an expense
 *     tags: [Farmer Investments]
 */
router.put(
  '/:id/expenses/:expenseId',
  authenticate,
  requireFarmer,
  async (req: AuthRequest, res: Response, next: NextFunction) => {
    try {
      const { id, expenseId } = req.params;
      const { category, description, amount, receiptUrl, expenseDate } =
        req.body;

      const farmerProfile = await prisma.farmerProfile.findUnique({
        where: { userId: req.user!.id },
      });

      if (!farmerProfile) {
        throw new AppError('Farmer profile not found', 404);
      }

      // Verify the investment belongs to this farmer
      const investment = await prisma.fundAllocation.findFirst({
        where: {
          id,
          farmerId: farmerProfile.id,
        },
        include: {
          expenses: true,
        },
      });

      if (!investment) {
        throw new AppError('Investment not found', 404);
      }

      // Verify expense exists
      const existingExpense = investment.expenses.find(
        (e) => e.id === expenseId
      );
      if (!existingExpense) {
        throw new AppError('Expense not found', 404);
      }

      // Check if updating amount would exceed allocation
      if (amount !== undefined) {
        const otherExpenses = investment.expenses.filter(
          (e) => e.id !== expenseId
        );
        const otherSpent = otherExpenses.reduce((sum, e) => sum + e.amount, 0);
        if (otherSpent + amount > investment.amount) {
          throw new AppError(
            `Cannot update expense. Would exceed allocated amount.`,
            400
          );
        }
      }

      const expense = await prisma.fundExpense.update({
        where: { id: expenseId },
        data: {
          ...(category && { category }),
          ...(description && { description }),
          ...(amount !== undefined && { amount }),
          ...(receiptUrl !== undefined && { receiptUrl }),
          ...(expenseDate && { expenseDate: new Date(expenseDate) }),
        },
      });

      res.json({ success: true, data: expense });
    } catch (error) {
      next(error);
    }
  }
);

/**
 * @swagger
 * /farmer-investments/{id}/expenses/{expenseId}:
 *   delete:
 *     summary: Delete an expense
 *     tags: [Farmer Investments]
 */
router.delete(
  '/:id/expenses/:expenseId',
  authenticate,
  requireFarmer,
  async (req: AuthRequest, res: Response, next: NextFunction) => {
    try {
      const { id, expenseId } = req.params;

      const farmerProfile = await prisma.farmerProfile.findUnique({
        where: { userId: req.user!.id },
      });

      if (!farmerProfile) {
        throw new AppError('Farmer profile not found', 404);
      }

      // Verify the investment belongs to this farmer
      const investment = await prisma.fundAllocation.findFirst({
        where: {
          id,
          farmerId: farmerProfile.id,
        },
        include: {
          expenses: true,
        },
      });

      if (!investment) {
        throw new AppError('Investment not found', 404);
      }

      // Verify expense exists
      const existingExpense = investment.expenses.find(
        (e) => e.id === expenseId
      );
      if (!existingExpense) {
        throw new AppError('Expense not found', 404);
      }

      // Only allow deletion if not verified
      if (existingExpense.verifiedAt) {
        throw new AppError('Cannot delete verified expense', 400);
      }

      await prisma.fundExpense.delete({
        where: { id: expenseId },
      });

      res.json({ success: true, message: 'Expense deleted' });
    } catch (error) {
      next(error);
    }
  }
);

export default router;
