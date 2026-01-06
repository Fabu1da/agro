import { Router, Response, NextFunction } from 'express';
import prisma from '../config/database';
import { authenticate, AuthRequest } from '../middleware/auth';
import { AppError } from '../middleware/errorHandler';

const router = Router();

// Middleware to check investor role
const requireInvestor = (
  req: AuthRequest,
  res: Response,
  next: NextFunction
) => {
  if (req.user?.role !== 'INVESTOR') {
    throw new AppError('Access denied. Investor role required.', 403);
  }
  next();
};

/**
 * @swagger
 * /investor/profile:
 *   get:
 *     summary: Get investor profile
 *     tags: [Investor]
 */
router.get(
  '/profile',
  authenticate,
  requireInvestor,
  async (req: AuthRequest, res: Response, next: NextFunction) => {
    try {
      const profile = await prisma.investorProfile.findUnique({
        where: { userId: req.user!.id },
      });

      res.json({ success: true, data: profile });
    } catch (error) {
      next(error);
    }
  }
);

/**
 * @swagger
 * /investor/profile:
 *   post:
 *     summary: Create or update investor profile
 *     tags: [Investor]
 */
router.post(
  '/profile',
  authenticate,
  requireInvestor,
  async (req: AuthRequest, res: Response, next: NextFunction) => {
    try {
      const { companyName, contactPerson, investmentGoals } = req.body;

      const profile = await prisma.investorProfile.upsert({
        where: { userId: req.user!.id },
        update: { companyName, contactPerson, investmentGoals },
        create: {
          userId: req.user!.id,
          companyName,
          contactPerson: contactPerson || req.user!.email || 'Investor',
          investmentGoals,
        },
      });

      res.json({ success: true, data: profile });
    } catch (error) {
      next(error);
    }
  }
);

/**
 * @swagger
 * /investor/dashboard:
 *   get:
 *     summary: Get investor dashboard stats
 *     tags: [Investor]
 */
router.get(
  '/dashboard',
  authenticate,
  requireInvestor,
  async (req: AuthRequest, res: Response, next: NextFunction) => {
    try {
      const profile = await prisma.investorProfile.findUnique({
        where: { userId: req.user!.id },
      });

      if (!profile) {
        throw new AppError('Investor profile not found', 404);
      }

      // Get all allocations
      const allocations = await prisma.fundAllocation.findMany({
        where: { investorId: profile.id },
        include: {
          farmer: {
            include: { user: { select: { email: true, phone: true } } },
          },
          expenses: true,
        },
      });

      // Calculate stats
      const totalAllocated = allocations.reduce((sum, a) => sum + a.amount, 0);
      const totalDisbursed = allocations
        .filter((a) => a.status === 'DISBURSED' || a.status === 'COMPLETED')
        .reduce((sum, a) => sum + a.amount, 0);
      const totalExpenses = allocations.reduce(
        (sum, a) => sum + a.expenses.reduce((e, exp) => e + exp.amount, 0),
        0
      );

      // Group by status
      const byStatus = {
        pending: allocations.filter((a) => a.status === 'PENDING').length,
        approved: allocations.filter((a) => a.status === 'APPROVED').length,
        disbursed: allocations.filter((a) => a.status === 'DISBURSED').length,
        completed: allocations.filter((a) => a.status === 'COMPLETED').length,
      };

      // Group expenses by category
      const expensesByCategory = allocations
        .flatMap((a) => a.expenses)
        .reduce((acc, exp) => {
          acc[exp.category] = (acc[exp.category] || 0) + exp.amount;
          return acc;
        }, {} as Record<string, number>);

      // Farmers funded
      const farmersFunded = new Set(allocations.map((a) => a.farmerId)).size;

      // Recent activity
      const recentExpenses = await prisma.fundExpense.findMany({
        where: {
          allocation: { investorId: profile.id },
        },
        orderBy: { expenseDate: 'desc' },
        take: 10,
        include: {
          allocation: {
            include: {
              farmer: {
                include: { user: { select: { email: true } } },
              },
            },
          },
        },
      });

      res.json({
        success: true,
        data: {
          totalInvested: profile.totalInvested,
          totalAllocated,
          totalDisbursed,
          totalExpenses,
          remainingFunds: totalDisbursed - totalExpenses,
          farmersFunded,
          allocationsByStatus: byStatus,
          expensesByCategory,
          recentExpenses,
        },
      });
    } catch (error) {
      next(error);
    }
  }
);

/**
 * @swagger
 * /investor/farmers:
 *   get:
 *     summary: Get list of farmers available for funding
 *     tags: [Investor]
 */
router.get(
  '/farmers',
  authenticate,
  requireInvestor,
  async (req: AuthRequest, res: Response, next: NextFunction) => {
    try {
      const farmers = await prisma.farmerProfile.findMany({
        include: {
          user: { select: { email: true, phone: true, createdAt: true } },
          plots: true,
          recommendations: {
            take: 3,
            orderBy: { createdAt: 'desc' },
            include: {
              season: { select: { name: true } },
              cropConfirmations: {
                include: {
                  crop: { select: { id: true, name: true, variety: true } },
                },
              },
            },
          },
          fundAllocations: {
            include: { investor: { select: { companyName: true } } },
          },
        },
      });

      res.json({ success: true, data: farmers });
    } catch (error) {
      next(error);
    }
  }
);

/**
 * @swagger
 * /investor/allocations:
 *   get:
 *     summary: Get all fund allocations
 *     tags: [Investor]
 */
router.get(
  '/allocations',
  authenticate,
  requireInvestor,
  async (req: AuthRequest, res: Response, next: NextFunction) => {
    try {
      const profile = await prisma.investorProfile.findUnique({
        where: { userId: req.user!.id },
      });

      if (!profile) {
        throw new AppError('Investor profile not found', 404);
      }

      const allocations = await prisma.fundAllocation.findMany({
        where: { investorId: profile.id },
        include: {
          farmer: {
            include: { user: { select: { email: true, phone: true } } },
          },
          expenses: { orderBy: { expenseDate: 'desc' } },
        },
        orderBy: { allocatedAt: 'desc' },
      });

      res.json({ success: true, data: allocations });
    } catch (error) {
      next(error);
    }
  }
);

/**
 * @swagger
 * /investor/allocations:
 *   post:
 *     summary: Create a new fund allocation to a farmer
 *     tags: [Investor]
 */
router.post(
  '/allocations',
  authenticate,
  requireInvestor,
  async (req: AuthRequest, res: Response, next: NextFunction) => {
    try {
      const { farmerId, amount, purpose, expectedROI, notes } = req.body;

      const profile = await prisma.investorProfile.findUnique({
        where: { userId: req.user!.id },
      });

      if (!profile) {
        throw new AppError('Investor profile not found', 404);
      }

      // Verify farmer exists
      const farmer = await prisma.farmerProfile.findUnique({
        where: { id: farmerId },
      });

      if (!farmer) {
        throw new AppError('Farmer not found', 404);
      }

      const allocation = await prisma.fundAllocation.create({
        data: {
          investorId: profile.id,
          farmerId,
          amount,
          purpose,
          expectedROI,
          notes,
        },
        include: {
          farmer: {
            include: { user: { select: { email: true } } },
          },
        },
      });

      // Update investor's total invested
      await prisma.investorProfile.update({
        where: { id: profile.id },
        data: { totalInvested: { increment: amount } },
      });

      res.json({ success: true, data: allocation });
    } catch (error) {
      next(error);
    }
  }
);

/**
 * @swagger
 * /investor/allocations/{id}/status:
 *   patch:
 *     summary: Update allocation status
 *     tags: [Investor]
 */
router.patch(
  '/allocations/:id/status',
  authenticate,
  requireInvestor,
  async (req: AuthRequest, res: Response, next: NextFunction) => {
    try {
      const { id } = req.params;
      const { status } = req.body;

      const profile = await prisma.investorProfile.findUnique({
        where: { userId: req.user!.id },
      });

      if (!profile) {
        throw new AppError('Investor profile not found', 404);
      }

      const allocation = await prisma.fundAllocation.findFirst({
        where: { id, investorId: profile.id },
      });

      if (!allocation) {
        throw new AppError('Allocation not found', 404);
      }

      const updated = await prisma.fundAllocation.update({
        where: { id },
        data: {
          status,
          disbursedAt: status === 'DISBURSED' ? new Date() : undefined,
        },
        include: {
          farmer: {
            include: {
              user: { select: { id: true, name: true, email: true } },
            },
          },
        },
      });

      // Send notification to farmer when funds are disbursed
      if (status === 'DISBURSED') {
        await prisma.notificationLog.create({
          data: {
            userId: updated.farmer.user.id,
            title: 'Investment Funds Received',
            message: `You have received $${allocation.amount.toLocaleString()} USD for: ${
              allocation.purpose
            }. You can now track your expenses in the Investments section.`,
            type: 'FUND_DISBURSED',
          },
        });
      }

      res.json({ success: true, data: updated });
    } catch (error) {
      next(error);
    }
  }
);

/**
 * @swagger
 * /investor/allocations/{id}:
 *   delete:
 *     summary: Delete a fund allocation
 *     tags: [Investor]
 */
router.delete(
  '/allocations/:id',
  authenticate,
  requireInvestor,
  async (req: AuthRequest, res: Response, next: NextFunction) => {
    try {
      const { id } = req.params;

      const profile = await prisma.investorProfile.findUnique({
        where: { userId: req.user!.id },
      });

      if (!profile) {
        throw new AppError('Investor profile not found', 404);
      }

      const allocation = await prisma.fundAllocation.findFirst({
        where: { id, investorId: profile.id },
        include: {
          farmer: {
            include: {
              user: { select: { id: true, name: true, email: true } },
            },
          },
          expenses: true,
        },
      });

      if (!allocation) {
        throw new AppError('Allocation not found', 404);
      }

      // Only allow deletion of PENDING or APPROVED allocations
      if (
        allocation.status === 'DISBURSED' ||
        allocation.status === 'COMPLETED'
      ) {
        throw new AppError(
          'Cannot delete disbursed or completed allocations',
          400
        );
      }

      // Check if there are any expenses recorded
      if (allocation.expenses.length > 0) {
        throw new AppError(
          'Cannot delete allocation with recorded expenses',
          400
        );
      }

      // Delete the allocation
      await prisma.fundAllocation.delete({
        where: { id },
      });

      // Notify farmer about the cancellation
      await prisma.notificationLog.create({
        data: {
          userId: allocation.farmer.user.id,
          title: 'Investment Allocation Cancelled',
          message: `An investment allocation of $${allocation.amount.toLocaleString()} USD for "${
            allocation.purpose
          }" has been cancelled by the investor.`,
          type: 'FUND_CANCELLED',
        },
      });

      res.json({ success: true, message: 'Allocation deleted successfully' });
    } catch (error) {
      next(error);
    }
  }
);

/**
 * @swagger
 * /investor/allocations/{id}/expenses:
 *   get:
 *     summary: Get expenses for an allocation
 *     tags: [Investor]
 */
router.get(
  '/allocations/:id/expenses',
  authenticate,
  requireInvestor,
  async (req: AuthRequest, res: Response, next: NextFunction) => {
    try {
      const { id } = req.params;

      const expenses = await prisma.fundExpense.findMany({
        where: { allocationId: id },
        orderBy: { expenseDate: 'desc' },
      });

      res.json({ success: true, data: expenses });
    } catch (error) {
      next(error);
    }
  }
);

/**
 * @swagger
 * /investor/allocations/{id}/expenses:
 *   post:
 *     summary: Record an expense against an allocation (only by farmer when disbursed)
 *     tags: [Investor]
 */
router.post(
  '/allocations/:id/expenses',
  authenticate,
  async (req: AuthRequest, res: Response, next: NextFunction) => {
    try {
      const { id } = req.params;
      const { category, description, amount, receiptUrl } = req.body;

      const allocation = await prisma.fundAllocation.findUnique({
        where: { id },
        include: { farmer: true },
      });

      if (!allocation) {
        throw new AppError('Allocation not found', 404);
      }

      // Only farmer can add expenses
      const profile = await prisma.farmerProfile.findUnique({
        where: { userId: req.user!.id },
      });

      if (!profile || profile.id !== allocation.farmerId) {
        throw new AppError('Only the farmer can record expenses', 403);
      }

      // Only allow expenses on disbursed allocations
      if (
        allocation.status !== 'DISBURSED' &&
        allocation.status !== 'COMPLETED'
      ) {
        throw new AppError('Can only record expenses on disbursed funds', 400);
      }

      const expense = await prisma.fundExpense.create({
        data: {
          allocationId: id,
          category,
          description,
          amount,
          receiptUrl,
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
 * /investor/reports/by-region:
 *   get:
 *     summary: Get investment report grouped by region
 *     tags: [Investor]
 */
router.get(
  '/reports/by-region',
  authenticate,
  requireInvestor,
  async (req: AuthRequest, res: Response, next: NextFunction) => {
    try {
      const profile = await prisma.investorProfile.findUnique({
        where: { userId: req.user!.id },
      });

      if (!profile) {
        throw new AppError('Investor profile not found', 404);
      }

      const allocations = await prisma.fundAllocation.findMany({
        where: { investorId: profile.id },
        include: {
          farmer: true,
          expenses: true,
        },
      });

      // Group by region
      const byRegion = allocations.reduce(
        (acc, alloc) => {
          const region = alloc.farmer.region;
          if (!acc[region]) {
            acc[region] = {
              totalAllocated: 0,
              totalDisbursed: 0,
              totalExpenses: 0,
              farmers: new Set<string>(),
              allocations: [],
            };
          }
          acc[region].totalAllocated += alloc.amount;
          if (alloc.status === 'DISBURSED' || alloc.status === 'COMPLETED') {
            acc[region].totalDisbursed += alloc.amount;
          }
          acc[region].totalExpenses += alloc.expenses.reduce(
            (s, e) => s + e.amount,
            0
          );
          acc[region].farmers.add(alloc.farmerId);
          acc[region].allocations.push({
            id: alloc.id,
            amount: alloc.amount,
            status: alloc.status,
            purpose: alloc.purpose,
            farmerName: alloc.farmer.region,
            expenses: alloc.expenses.length,
            totalSpent: alloc.expenses.reduce((s, e) => s + e.amount, 0),
          });
          return acc;
        },
        {} as Record<
          string,
          {
            totalAllocated: number;
            totalDisbursed: number;
            totalExpenses: number;
            farmers: Set<string>;
            allocations: any[];
          }
        >
      );

      const report = Object.entries(byRegion).map(([region, data]) => ({
        region,
        farmers: data.farmers.size,
        totalAllocated: data.totalAllocated,
        totalDisbursed: data.totalDisbursed,
        totalExpenses: data.totalExpenses,
        remaining: data.totalDisbursed - data.totalExpenses,
        utilizationPercent:
          data.totalDisbursed > 0
            ? ((data.totalExpenses / data.totalDisbursed) * 100).toFixed(1)
            : 0,
        allocations: data.allocations,
      }));

      res.json({ success: true, data: report });
    } catch (error) {
      next(error);
    }
  }
);

/**
 * @swagger
 * /investor/reports/expense-breakdown:
 *   get:
 *     summary: Get expense breakdown by category
 *     tags: [Investor]
 */
router.get(
  '/reports/expense-breakdown',
  authenticate,
  requireInvestor,
  async (req: AuthRequest, res: Response, next: NextFunction) => {
    try {
      const profile = await prisma.investorProfile.findUnique({
        where: { userId: req.user!.id },
      });

      if (!profile) {
        throw new AppError('Investor profile not found', 404);
      }

      const allocations = await prisma.fundAllocation.findMany({
        where: { investorId: profile.id },
        include: {
          expenses: true,
        },
      });

      // Group expenses by category
      const byCategory: Record<string, number> = {};
      allocations.forEach((alloc) => {
        alloc.expenses.forEach((expense) => {
          byCategory[expense.category] =
            (byCategory[expense.category] || 0) + expense.amount;
        });
      });

      const totalExpenses = Object.values(byCategory).reduce(
        (sum, amt) => sum + amt,
        0
      );

      const breakdown = Object.entries(byCategory)
        .map(([category, amount]) => ({
          category,
          amount,
          percent:
            totalExpenses > 0 ? ((amount / totalExpenses) * 100).toFixed(1) : 0,
        }))
        .sort((a, b) => b.amount - a.amount);

      res.json({
        success: true,
        data: {
          breakdown,
          totalExpenses,
        },
      });
    } catch (error) {
      next(error);
    }
  }
);

/**
 * @swagger
 * /investor/reports/summary:
 *   get:
 *     summary: Get overall investment summary
 *     tags: [Investor]
 */
router.get(
  '/reports/summary',
  authenticate,
  requireInvestor,
  async (req: AuthRequest, res: Response, next: NextFunction) => {
    try {
      const profile = await prisma.investorProfile.findUnique({
        where: { userId: req.user!.id },
      });

      if (!profile) {
        throw new AppError('Investor profile not found', 404);
      }

      // Get all allocations
      const allocations = await prisma.fundAllocation.findMany({
        where: { investorId: profile.id },
        include: {
          farmer: true,
          expenses: true,
        },
      });

      // Get all commitments
      const commitments = await prisma.investorCommitment.findMany({
        where: { investorId: profile.id },
        include: {
          plan: {
            include: {
              farmer: {
                include: {
                  user: { select: { name: true, email: true } },
                },
              },
              season: true,
              items: true,
            },
          },
        },
      });

      const totalAllocated = allocations.reduce((sum, a) => sum + a.amount, 0);
      const totalDisbursed = allocations
        .filter((a) => a.status === 'DISBURSED' || a.status === 'COMPLETED')
        .reduce((sum, a) => sum + a.amount, 0);
      const totalExpenses = allocations.reduce(
        (sum, a) => sum + a.expenses.reduce((s, e) => s + e.amount, 0),
        0
      );
      const uniqueFarmers = new Set(allocations.map((a) => a.farmerId)).size;
      const uniqueRegions = new Set(allocations.map((a) => a.farmer.region))
        .size;

      // Budget plan stats
      const totalCommitted = commitments
        .filter((c) => c.status !== 'CANCELLED')
        .reduce((sum, c) => sum + c.amount, 0);
      const pendingCommitments = commitments.filter(
        (c) => c.status === 'PENDING'
      ).length;
      const confirmedCommitments = commitments.filter(
        (c) => c.status === 'CONFIRMED'
      ).length;
      const disbursedCommitments = commitments.filter(
        (c) => c.status === 'DISBURSED'
      ).length;

      // Build detailed budget utilization list
      const budgetUtilization = commitments
        .filter((c) => c.status !== 'CANCELLED')
        .map((commitment) => {
          // Find related allocations for this budget plan
          const relatedAllocations = allocations.filter((a) =>
            a.purpose.includes(commitment.plan.title)
          );
          const disbursedAmount = relatedAllocations
            .filter((a) => a.status === 'DISBURSED' || a.status === 'COMPLETED')
            .reduce((sum, a) => sum + a.amount, 0);
          const spentAmount = relatedAllocations.reduce(
            (sum, a) => sum + a.expenses.reduce((s, e) => s + e.amount, 0),
            0
          );

          return {
            id: commitment.id,
            planId: commitment.plan.id,
            planTitle: commitment.plan.title,
            season: commitment.plan.season.name,
            farmerName:
              commitment.plan.farmer.user.name ||
              commitment.plan.farmer.user.email,
            farmerRegion: commitment.plan.farmer.region,
            planTotalBudget: commitment.plan.totalAmount,
            myCommitment: commitment.amount,
            sharePercent: commitment.sharePercent,
            status: commitment.status,
            disbursedAmount,
            spentAmount,
            remainingAmount: disbursedAmount - spentAmount,
            utilizationPercent:
              disbursedAmount > 0
                ? Number(((spentAmount / disbursedAmount) * 100).toFixed(1))
                : 0,
            committedAt: commitment.committedAt,
            items: commitment.plan.items.map((item) => ({
              category: item.category,
              description: item.description,
              amount: item.amount * item.quantity,
            })),
          };
        })
        .sort(
          (a, b) =>
            new Date(b.committedAt).getTime() -
            new Date(a.committedAt).getTime()
        );

      res.json({
        success: true,
        data: {
          investments: {
            totalAllocated,
            totalDisbursed,
            totalExpenses,
            remaining: totalDisbursed - totalExpenses,
            utilizationPercent:
              totalDisbursed > 0
                ? ((totalExpenses / totalDisbursed) * 100).toFixed(1)
                : 0,
          },
          farmers: {
            total: uniqueFarmers,
            regions: uniqueRegions,
          },
          budgetPlans: {
            totalCommitted,
            pending: pendingCommitments,
            confirmed: confirmedCommitments,
            disbursed: disbursedCommitments,
          },
          budgetUtilization,
          allocations: {
            total: allocations.length,
            byStatus: {
              pending: allocations.filter((a) => a.status === 'PENDING').length,
              approved: allocations.filter((a) => a.status === 'APPROVED')
                .length,
              disbursed: allocations.filter((a) => a.status === 'DISBURSED')
                .length,
              completed: allocations.filter((a) => a.status === 'COMPLETED')
                .length,
            },
          },
        },
      });
    } catch (error) {
      next(error);
    }
  }
);

// ============== BUDGET PLAN ENDPOINTS ==============

/**
 * @swagger
 * /investor/budget-plans:
 *   get:
 *     summary: Get all submitted budget plans from farmers
 *     tags: [Investor]
 */
router.get(
  '/budget-plans',
  authenticate,
  requireInvestor,
  async (req: AuthRequest, res: Response, next: NextFunction) => {
    try {
      const profile = await prisma.investorProfile.findUnique({
        where: { userId: req.user!.id },
      });

      if (!profile) {
        throw new AppError('Investor profile not found', 404);
      }

      const { status } = req.query;

      type BudgetStatus =
        | 'DRAFT'
        | 'SUBMITTED'
        | 'PARTIALLY_FUNDED'
        | 'FULLY_FUNDED'
        | 'ACTIVE'
        | 'COMPLETED'
        | 'CANCELLED';
      const statusFilter: BudgetStatus[] = status
        ? [status as BudgetStatus]
        : ['SUBMITTED', 'PARTIALLY_FUNDED', 'FULLY_FUNDED', 'ACTIVE'];

      const plans = await prisma.budgetPlan.findMany({
        where: {
          status: {
            in: statusFilter,
          },
        },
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
                  user: { select: { name: true } },
                },
              },
            },
          },
        },
        orderBy: { submittedAt: 'desc' },
      });

      // Calculate funding progress and mark investor's commitment
      const plansWithProgress = plans.map((plan) => {
        const totalCommitted = plan.commitments
          .filter((c) => c.status !== 'CANCELLED')
          .reduce((sum, c) => sum + c.amount, 0);
        const fundingPercent = (totalCommitted / plan.totalAmount) * 100;
        const myCommitment = plan.commitments.find(
          (c) => c.investorId === profile.id
        );

        return {
          ...plan,
          totalCommitted,
          fundingPercent: Math.min(fundingPercent, 100),
          remainingAmount: Math.max(plan.totalAmount - totalCommitted, 0),
          myCommitment,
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
 * /investor/budget-plans/{id}/commit:
 *   post:
 *     summary: Commit to fund a portion of a budget plan
 *     tags: [Investor]
 */
router.post(
  '/budget-plans/:id/commit',
  authenticate,
  requireInvestor,
  async (req: AuthRequest, res: Response, next: NextFunction) => {
    try {
      const { id } = req.params;
      const { amount, message } = req.body;

      const profile = await prisma.investorProfile.findUnique({
        where: { userId: req.user!.id },
      });

      if (!profile) {
        throw new AppError('Investor profile not found', 404);
      }

      const plan = await prisma.budgetPlan.findUnique({
        where: { id },
        include: {
          commitments: true,
          farmer: {
            include: { user: { select: { id: true, name: true } } },
          },
        },
      });

      if (!plan) {
        throw new AppError('Budget plan not found', 404);
      }

      if (!['SUBMITTED', 'PARTIALLY_FUNDED'].includes(plan.status)) {
        throw new AppError('This plan is no longer accepting commitments', 400);
      }

      // Check if investor already committed
      const existingCommitment = plan.commitments.find(
        (c) => c.investorId === profile.id && c.status !== 'CANCELLED'
      );
      if (existingCommitment) {
        throw new AppError('You have already committed to this plan', 400);
      }

      // Calculate remaining amount
      const totalCommitted = plan.commitments
        .filter((c) => c.status !== 'CANCELLED')
        .reduce((sum, c) => sum + c.amount, 0);
      const remainingAmount = plan.totalAmount - totalCommitted;

      if (amount > remainingAmount) {
        throw new AppError(
          `Amount exceeds remaining funding needed. Maximum: $${remainingAmount.toLocaleString()}`,
          400
        );
      }

      if (amount <= 0) {
        throw new AppError('Amount must be greater than 0', 400);
      }

      // Calculate share percentage
      const sharePercent = (amount / plan.totalAmount) * 100;

      // Create commitment
      const commitment = await prisma.investorCommitment.create({
        data: {
          planId: id,
          investorId: profile.id,
          amount,
          sharePercent,
          status: 'PENDING',
          message,
        },
        include: {
          investor: {
            include: { user: { select: { name: true } } },
          },
        },
      });

      // Update plan status
      const newTotalCommitted = totalCommitted + amount;
      const newFundingPercent = (newTotalCommitted / plan.totalAmount) * 100;

      let newStatus = plan.status;
      if (newFundingPercent >= 100) {
        newStatus = 'FULLY_FUNDED';
      } else if (newFundingPercent > 0) {
        newStatus = 'PARTIALLY_FUNDED';
      }

      await prisma.budgetPlan.update({
        where: { id },
        data: { status: newStatus },
      });

      // Notify the farmer
      const investorUser = await prisma.user.findUnique({
        where: { id: req.user!.id },
        select: { name: true },
      });

      await prisma.notificationLog.create({
        data: {
          userId: plan.farmer.user.id,
          title: 'New Investment Commitment',
          message: `${
            investorUser?.name || 'An investor'
          } has committed $${amount.toLocaleString()} USD (${sharePercent.toFixed(
            1
          )}%) to your budget plan "${plan.title}".`,
          type: 'GENERAL',
        },
      });

      res.status(201).json({
        success: true,
        data: commitment,
        message: `Committed $${amount.toLocaleString()} (${sharePercent.toFixed(
          1
        )}%) to this plan`,
      });
    } catch (error) {
      next(error);
    }
  }
);

/**
 * @swagger
 * /investor/commitments:
 *   get:
 *     summary: Get all my commitments
 *     tags: [Investor]
 */
router.get(
  '/commitments',
  authenticate,
  requireInvestor,
  async (req: AuthRequest, res: Response, next: NextFunction) => {
    try {
      const profile = await prisma.investorProfile.findUnique({
        where: { userId: req.user!.id },
      });

      if (!profile) {
        throw new AppError('Investor profile not found', 404);
      }

      const commitments = await prisma.investorCommitment.findMany({
        where: { investorId: profile.id },
        include: {
          plan: {
            include: {
              season: true,
              farmer: {
                include: {
                  user: { select: { name: true, email: true } },
                },
              },
            },
          },
        },
        orderBy: { committedAt: 'desc' },
      });

      res.json({ success: true, data: commitments });
    } catch (error) {
      next(error);
    }
  }
);

/**
 * @swagger
 * /investor/commitments/{id}/confirm:
 *   post:
 *     summary: Confirm and disburse a commitment
 *     tags: [Investor]
 */
router.post(
  '/commitments/:id/confirm',
  authenticate,
  requireInvestor,
  async (req: AuthRequest, res: Response, next: NextFunction) => {
    try {
      const { id } = req.params;

      const profile = await prisma.investorProfile.findUnique({
        where: { userId: req.user!.id },
      });

      if (!profile) {
        throw new AppError('Investor profile not found', 404);
      }

      const commitment = await prisma.investorCommitment.findFirst({
        where: { id, investorId: profile.id },
        include: {
          plan: {
            include: {
              farmer: {
                include: { user: { select: { id: true, name: true } } },
              },
            },
          },
        },
      });

      if (!commitment) {
        throw new AppError('Commitment not found', 404);
      }

      if (commitment.status !== 'PENDING') {
        throw new AppError('Commitment is not in pending status', 400);
      }

      // Update commitment to confirmed
      const updated = await prisma.investorCommitment.update({
        where: { id },
        data: {
          status: 'CONFIRMED',
          confirmedAt: new Date(),
        },
      });

      // Create a fund allocation for this commitment
      await prisma.fundAllocation.create({
        data: {
          investorId: profile.id,
          farmerId: commitment.plan.farmer.id,
          amount: commitment.amount,
          purpose: `Budget Plan: ${commitment.plan.title}`,
          status: 'APPROVED',
          expectedROI: 0,
          notes: `Commitment for ${commitment.sharePercent.toFixed(
            1
          )}% of budget plan`,
        },
      });

      // Notify farmer
      await prisma.notificationLog.create({
        data: {
          userId: commitment.plan.farmer.user.id,
          title: 'Investment Confirmed',
          message: `An investor has confirmed their commitment of $${commitment.amount.toLocaleString()} USD to your budget plan "${
            commitment.plan.title
          }". Funds are now approved.`,
          type: 'FUND_DISBURSED',
        },
      });

      // Check if all commitments for the plan are confirmed
      const allCommitments = await prisma.investorCommitment.findMany({
        where: { planId: commitment.planId, status: { not: 'CANCELLED' } },
      });

      const allConfirmed = allCommitments.every(
        (c) => c.status === 'CONFIRMED' || c.status === 'DISBURSED'
      );
      const totalConfirmed = allCommitments
        .filter((c) => c.status === 'CONFIRMED' || c.status === 'DISBURSED')
        .reduce((sum, c) => sum + c.amount, 0);

      if (allConfirmed && totalConfirmed >= commitment.plan.totalAmount) {
        await prisma.budgetPlan.update({
          where: { id: commitment.planId },
          data: { status: 'ACTIVE' },
        });
      }

      res.json({
        success: true,
        data: updated,
        message: 'Commitment confirmed and funds allocated',
      });
    } catch (error) {
      next(error);
    }
  }
);

/**
 * @swagger
 * /investor/commitments/{id}/cancel:
 *   post:
 *     summary: Cancel a pending commitment
 *     tags: [Investor]
 */
router.post(
  '/commitments/:id/cancel',
  authenticate,
  requireInvestor,
  async (req: AuthRequest, res: Response, next: NextFunction) => {
    try {
      const { id } = req.params;

      const profile = await prisma.investorProfile.findUnique({
        where: { userId: req.user!.id },
      });

      if (!profile) {
        throw new AppError('Investor profile not found', 404);
      }

      const commitment = await prisma.investorCommitment.findFirst({
        where: { id, investorId: profile.id },
        include: { plan: true },
      });

      if (!commitment) {
        throw new AppError('Commitment not found', 404);
      }

      if (commitment.status !== 'PENDING') {
        throw new AppError('Can only cancel pending commitments', 400);
      }

      await prisma.investorCommitment.update({
        where: { id },
        data: { status: 'CANCELLED' },
      });

      // Recalculate plan status
      const remainingCommitments = await prisma.investorCommitment.findMany({
        where: { planId: commitment.planId, status: { not: 'CANCELLED' } },
      });

      const totalCommitted = remainingCommitments.reduce(
        (sum, c) => sum + c.amount,
        0
      );
      type BudgetStatus =
        | 'DRAFT'
        | 'SUBMITTED'
        | 'PARTIALLY_FUNDED'
        | 'FULLY_FUNDED'
        | 'ACTIVE'
        | 'COMPLETED'
        | 'CANCELLED';
      let newStatus: BudgetStatus = 'SUBMITTED';
      if (totalCommitted >= commitment.plan.totalAmount) {
        newStatus = 'FULLY_FUNDED';
      } else if (totalCommitted > 0) {
        newStatus = 'PARTIALLY_FUNDED';
      }

      await prisma.budgetPlan.update({
        where: { id: commitment.planId },
        data: { status: newStatus },
      });

      res.json({ success: true, message: 'Commitment cancelled' });
    } catch (error) {
      next(error);
    }
  }
);

/**
 * @swagger
 * /investor/commitments/{id}/disburse:
 *   post:
 *     summary: Disburse funds for a confirmed commitment
 *     tags: [Investor]
 */
router.post(
  '/commitments/:id/disburse',
  authenticate,
  requireInvestor,
  async (req: AuthRequest, res: Response, next: NextFunction) => {
    try {
      const { id } = req.params;

      const profile = await prisma.investorProfile.findUnique({
        where: { userId: req.user!.id },
      });

      if (!profile) {
        throw new AppError('Investor profile not found', 404);
      }

      const commitment = await prisma.investorCommitment.findFirst({
        where: { id, investorId: profile.id },
        include: {
          plan: {
            include: {
              farmer: {
                include: { user: { select: { id: true, name: true } } },
              },
            },
          },
        },
      });

      if (!commitment) {
        throw new AppError('Commitment not found', 404);
      }

      if (commitment.status !== 'CONFIRMED') {
        throw new AppError(
          'Commitment must be confirmed before disbursement',
          400
        );
      }

      // Update commitment to disbursed
      const updated = await prisma.investorCommitment.update({
        where: { id },
        data: {
          status: 'DISBURSED',
          disbursedAt: new Date(),
        },
      });

      // Find and update the associated fund allocation
      const allocation = await prisma.fundAllocation.findFirst({
        where: {
          investorId: profile.id,
          farmerId: commitment.plan.farmer.id,
          purpose: `Budget Plan: ${commitment.plan.title}`,
          status: 'APPROVED',
        },
      });

      if (allocation) {
        await prisma.fundAllocation.update({
          where: { id: allocation.id },
          data: {
            status: 'DISBURSED',
            disbursedAt: new Date(),
          },
        });
      }

      // Update investor's total invested amount
      await prisma.investorProfile.update({
        where: { id: profile.id },
        data: {
          totalInvested: { increment: commitment.amount },
        },
      });

      // Notify farmer
      await prisma.notificationLog.create({
        data: {
          userId: commitment.plan.farmer.user.id,
          title: 'Funds Disbursed!',
          message: `$${commitment.amount.toLocaleString()} USD has been disbursed to your farm for budget plan "${
            commitment.plan.title
          }". You can now start recording expenses.`,
          type: 'FUND_DISBURSED',
        },
      });

      res.json({
        success: true,
        data: updated,
        message: 'Funds have been disbursed to the farmer',
      });
    } catch (error) {
      next(error);
    }
  }
);

export default router;
