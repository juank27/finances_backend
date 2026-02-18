import { Request, Response } from 'express';
import { AppDataSource } from '../config/database';
import { Budget, SpaceMember, Expense } from '../entities';
import { v4 as uuidv4 } from 'uuid';
import { AuthenticatedRequest, CreateBudgetDto } from '../types';
import { notificationService } from '../services/notification.service';

export class BudgetController {
  private budgetRepository = AppDataSource.getRepository(Budget);
  private memberRepository = AppDataSource.getRepository(SpaceMember);
  private expenseRepository = AppDataSource.getRepository(Expense);

  async getAll(req: AuthenticatedRequest, res: Response): Promise<void> {
    try {
      const { uid } = req.user!;
      const { spaceId } = req.params;

      const member = await this.memberRepository.findOne({ where: { spaceId, userId: uid } });
      if (!member) {
        res.status(403).json({ success: false, error: 'Access denied' });
        return;
      }

      const budgets = await this.budgetRepository.find({ where: { spaceId } });
      
      const budgetsWithSpent = await Promise.all(
        budgets.map(async (budget) => {
          const spent = await this.calculateSpent(spaceId, budget.startDate, budget.endDate, budget.categoryBudgets);
          return { ...budget, spent, percentage: (spent / budget.totalAmount) * 100 };
        })
      );

      res.json({ success: true, data: budgetsWithSpent });
    } catch (error) {
      console.error('Get budgets error:', error);
      res.status(500).json({ success: false, error: 'Failed to get budgets' });
    }
  }

  async getById(req: AuthenticatedRequest, res: Response): Promise<void> {
    try {
      const { uid } = req.user!;
      const { id } = req.params;

      const budget = await this.budgetRepository.findOne({ where: { id } });
      if (!budget) {
        res.status(404).json({ success: false, error: 'Budget not found' });
        return;
      }

      const member = await this.memberRepository.findOne({ where: { spaceId: budget.spaceId, userId: uid } });
      if (!member) {
        res.status(403).json({ success: false, error: 'Access denied' });
        return;
      }

      const spent = await this.calculateSpent(budget.spaceId, budget.startDate, budget.endDate, budget.categoryBudgets);
      
      res.json({ 
        success: true, 
        data: { ...budget, spent, percentage: (spent / budget.totalAmount) * 100 } 
      });
    } catch (error) {
      console.error('Get budget error:', error);
      res.status(500).json({ success: false, error: 'Failed to get budget' });
    }
  }

  async create(req: AuthenticatedRequest, res: Response): Promise<void> {
    try {
      const { uid } = req.user!;
      const { spaceId, alertThresholds, ...budgetData }: CreateBudgetDto & { spaceId: string } = req.body;

      const member = await this.memberRepository.findOne({ where: { spaceId, userId: uid } });
      if (!member || member.role !== 'admin') {
        res.status(403).json({ success: false, error: 'Only admins can create budgets' });
        return;
      }

      const budget = this.budgetRepository.create({
        id: uuidv4(),
        spaceId,
        ...budgetData,
        startDate: new Date(budgetData.startDate),
        endDate: new Date(budgetData.endDate),
        categoryBudgets: budgetData.categoryBudgets || {},
        memberBudgets: budgetData.memberBudgets || {},
        alertThresholds: alertThresholds ? alertThresholds.join(',') : '70,90,100',
        alertsSent: '',
      });

      await this.budgetRepository.save(budget);
      res.status(201).json({ success: true, data: budget });
    } catch (error) {
      console.error('Create budget error:', error);
      res.status(500).json({ success: false, error: 'Failed to create budget' });
    }
  }

  async update(req: AuthenticatedRequest, res: Response): Promise<void> {
    try {
      const { uid } = req.user!;
      const { id } = req.params;
      const updateData = req.body;

      const budget = await this.budgetRepository.findOne({ where: { id } });
      if (!budget) {
        res.status(404).json({ success: false, error: 'Budget not found' });
        return;
      }

      const member = await this.memberRepository.findOne({ where: { spaceId: budget.spaceId, userId: uid } });
      if (!member || member.role !== 'admin') {
        res.status(403).json({ success: false, error: 'Only admins can update budgets' });
        return;
      }

      if (updateData.startDate) updateData.startDate = new Date(updateData.startDate);
      if (updateData.endDate) updateData.endDate = new Date(updateData.endDate);
      if (updateData.alertThresholds) {
        updateData.alertThresholds = updateData.alertThresholds.join(',');
      }

      Object.assign(budget, updateData);
      await this.budgetRepository.save(budget);

      res.json({ success: true, data: budget });
    } catch (error) {
      console.error('Update budget error:', error);
      res.status(500).json({ success: false, error: 'Failed to update budget' });
    }
  }

  async delete(req: AuthenticatedRequest, res: Response): Promise<void> {
    try {
      const { uid } = req.user!;
      const { id } = req.params;

      const budget = await this.budgetRepository.findOne({ where: { id } });
      if (!budget) {
        res.status(404).json({ success: false, error: 'Budget not found' });
        return;
      }

      const member = await this.memberRepository.findOne({ where: { spaceId: budget.spaceId, userId: uid } });
      if (!member || member.role !== 'admin') {
        res.status(403).json({ success: false, error: 'Only admins can delete budgets' });
        return;
      }

      await this.budgetRepository.delete(id);
      res.json({ success: true, message: 'Budget deleted' });
    } catch (error) {
      console.error('Delete budget error:', error);
      res.status(500).json({ success: false, error: 'Failed to delete budget' });
    }
  }

  async checkAlerts(req: AuthenticatedRequest, res: Response): Promise<void> {
    try {
      const { spaceId } = req.params;
      const { uid } = req.user!;

      const member = await this.memberRepository.findOne({ where: { spaceId, userId: uid } });
      if (!member) {
        res.status(403).json({ success: false, error: 'Access denied' });
        return;
      }

      const budgets = await this.budgetRepository.find({ where: { spaceId } });
      const alerts: any[] = [];

      for (const budget of budgets) {
        const spent = await this.calculateSpent(spaceId, budget.startDate, budget.endDate, budget.categoryBudgets);
        const percentage = (spent / budget.totalAmount) * 100;
        const thresholds = (budget.alertThresholds || '70,90,100').split(',').map(Number);
        const sentAlerts = (budget.alertsSent || '').split(',').filter(Boolean).map(Number);

        for (const threshold of thresholds) {
          if (percentage >= threshold && !sentAlerts.includes(threshold)) {
            alerts.push({
              budgetId: budget.id,
              threshold,
              percentage,
              spent,
              total: budget.totalAmount,
            });

            await notificationService.sendBudgetAlert(
              uid,
              'Space',
              threshold,
              spent,
              budget.totalAmount
            );

            budget.alertsSent = [...sentAlerts, threshold].join(',');
            await this.budgetRepository.save(budget);
          }
        }
      }

      res.json({ success: true, data: alerts });
    } catch (error) {
      console.error('Check alerts error:', error);
      res.status(500).json({ success: false, error: 'Failed to check alerts' });
    }
  }

  private async calculateSpent(
    spaceId: string, 
    startDate: Date, 
    endDate: Date, 
    categoryBudgets?: Record<string, { amount: number; spent: number }>
  ): Promise<number> {
    const expenses = await this.expenseRepository
      .createQueryBuilder('expense')
      .where('expense.spaceId = :spaceId', { spaceId })
      .andWhere('expense.date >= :startDate', { startDate })
      .andWhere('expense.date <= :endDate', { endDate })
      .getMany();

    return expenses.reduce((sum, e) => sum + e.convertedAmount, 0);
  }
}

export const budgetController = new BudgetController();
