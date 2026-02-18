import { Request, Response } from 'express';
import { AppDataSource } from '../config/database';
import { Expense, SpaceMember, Space } from '../entities';
import { v4 as uuidv4 } from 'uuid';
import { AuthenticatedRequest, CreateExpenseDto, UpdateExpenseDto } from '../types';
import { notificationService } from '../services/notification.service';

export class ExpenseController {
  private expenseRepository = AppDataSource.getRepository(Expense);
  private memberRepository = AppDataSource.getRepository(SpaceMember);
  private spaceRepository = AppDataSource.getRepository(Space);

  async getAll(req: AuthenticatedRequest, res: Response): Promise<void> {
    try {
      const { uid } = req.user!;
      const { spaceId, startDate, endDate, categoryId, paymentMethod } = req.query;

      const member = await this.memberRepository.findOne({ where: { spaceId: spaceId as string, userId: uid } });
      if (!member) {
        res.status(403).json({ success: false, error: 'Access denied' });
        return;
      }

      const query = this.expenseRepository.createQueryBuilder('expense')
        .where('expense.spaceId = :spaceId', { spaceId: spaceId });

      if (startDate) {
        query.andWhere('expense.date >= :startDate', { startDate: new Date(startDate as string) });
      }
      if (endDate) {
        query.andWhere('expense.date <= :endDate', { endDate: new Date(endDate as string) });
      }
      if (categoryId) {
        query.andWhere('expense.categoryId = :categoryId', { categoryId: categoryId });
      }
      if (paymentMethod) {
        query.andWhere('expense.paymentMethod = :paymentMethod', { paymentMethod: paymentMethod });
      }

      const expenses = await query.orderBy('expense.date', 'DESC').getMany();
      res.json({ success: true, data: expenses });
    } catch (error) {
      console.error('Get expenses error:', error);
      res.status(500).json({ success: false, error: 'Failed to get expenses' });
    }
  }

  async getById(req: AuthenticatedRequest, res: Response): Promise<void> {
    try {
      const { uid } = req.user!;
      const { id } = req.params;

      const expense = await this.expenseRepository.findOne({ where: { id } });
      if (!expense) {
        res.status(404).json({ success: false, error: 'Expense not found' });
        return;
      }

      const member = await this.memberRepository.findOne({ where: { spaceId: expense.spaceId, userId: uid } });
      if (!member) {
        res.status(403).json({ success: false, error: 'Access denied' });
        return;
      }

      res.json({ success: true, data: expense });
    } catch (error) {
      console.error('Get expense error:', error);
      res.status(500).json({ success: false, error: 'Failed to get expense' });
    }
  }

  async create(req: AuthenticatedRequest, res: Response): Promise<void> {
    try {
      const { uid } = req.user!;
      const { spaceId, splits, ...expenseData }: CreateExpenseDto & { spaceId: string } = req.body;

      const member = await this.memberRepository.findOne({ where: { spaceId, userId: uid } });
      if (!member || (member.role !== 'admin' && member.role !== 'editor')) {
        res.status(403).json({ success: false, error: 'Only admins and editors can create expenses' });
        return;
      }

      const space = await this.spaceRepository.findOne({ where: { id: spaceId } });
      
      let convertedAmount = expenseData.amount;
      if (expenseData.currency !== space?.currency) {
        convertedAmount = await this.convertCurrency(expenseData.amount, expenseData.currency, space?.currency || 'COP');
      }

      const expense = this.expenseRepository.create({
        id: uuidv4(),
        spaceId,
        ...expenseData,
        convertedAmount,
        splits: splits ? JSON.stringify(splits) : undefined,
        createdBy: uid,
        date: new Date(expenseData.date),
      });
      await this.expenseRepository.save(expense);

      if (expenseData.type === 'shared') {
        const allMembers = await this.memberRepository.find({ where: { spaceId } });
        const otherMembers = allMembers.filter(m => m.userId !== uid);
        
        await notificationService.notifyNewExpense(
          otherMembers.map(m => m.userId),
          space?.name || 'Space',
          expenseData.amount,
          expenseData.currency,
          member.displayName
        );
      }

      res.status(201).json({ success: true, data: expense });
    } catch (error) {
      console.error('Create expense error:', error);
      res.status(500).json({ success: false, error: 'Failed to create expense' });
    }
  }

  async update(req: AuthenticatedRequest, res: Response): Promise<void> {
    try {
      const { uid } = req.user!;
      const { id } = req.params;
      const updateData: UpdateExpenseDto = req.body;

      const expense = await this.expenseRepository.findOne({ where: { id } });
      if (!expense) {
        res.status(404).json({ success: false, error: 'Expense not found' });
        return;
      }

      const member = await this.memberRepository.findOne({ where: { spaceId: expense.spaceId, userId: uid } });
      if (!member || (expense.createdBy !== uid && member.role !== 'admin')) {
        res.status(403).json({ success: false, error: 'Not authorized to update this expense' });
        return;
      }

      if (updateData.splits) {
        updateData.splits = updateData.splits as any;
      }

      Object.assign(expense, updateData);
      if (updateData.date) {
        expense.date = new Date(updateData.date);
      }
      await this.expenseRepository.save(expense);

      res.json({ success: true, data: expense });
    } catch (error) {
      console.error('Update expense error:', error);
      res.status(500).json({ success: false, error: 'Failed to update expense' });
    }
  }

  async delete(req: AuthenticatedRequest, res: Response): Promise<void> {
    try {
      const { uid } = req.user!;
      const { id } = req.params;

      const expense = await this.expenseRepository.findOne({ where: { id } });
      if (!expense) {
        res.status(404).json({ success: false, error: 'Expense not found' });
        return;
      }

      const member = await this.memberRepository.findOne({ where: { spaceId: expense.spaceId, userId: uid } });
      if (!member || (expense.createdBy !== uid && member.role !== 'admin')) {
        res.status(403).json({ success: false, error: 'Not authorized to delete this expense' });
        return;
      }

      await this.expenseRepository.delete(id);
      res.json({ success: true, message: 'Expense deleted' });
    } catch (error) {
      console.error('Delete expense error:', error);
      res.status(500).json({ success: false, error: 'Failed to delete expense' });
    }
  }

  async getSummary(req: AuthenticatedRequest, res: Response): Promise<void> {
    try {
      const { uid } = req.user!;
      const { spaceId } = req.params;
      const { startDate, endDate } = req.query;

      const member = await this.memberRepository.findOne({ where: { spaceId, userId: uid } });
      if (!member) {
        res.status(403).json({ success: false, error: 'Access denied' });
        return;
      }

      const query = this.expenseRepository.createQueryBuilder('expense')
        .where('expense.spaceId = :spaceId', { spaceId });

      if (startDate) {
        query.andWhere('expense.date >= :startDate', { startDate: new Date(startDate as string) });
      }
      if (endDate) {
        query.andWhere('expense.date <= :endDate', { endDate: new Date(endDate as string) });
      }

      const expenses = await query.getMany();

      const totalSpent = expenses.reduce((sum, e) => sum + e.convertedAmount, 0);
      const byCategory: Record<string, number> = {};
      const byPaymentMethod: Record<string, number> = {};

      expenses.forEach(e => {
        byCategory[e.categoryId] = (byCategory[e.categoryId] || 0) + e.convertedAmount;
        byPaymentMethod[e.paymentMethod] = (byPaymentMethod[e.paymentMethod] || 0) + e.convertedAmount;
      });

      res.json({
        success: true,
        data: {
          totalSpent,
          expenseCount: expenses.length,
          byCategory,
          byPaymentMethod,
        },
      });
    } catch (error) {
      console.error('Get summary error:', error);
      res.status(500).json({ success: false, error: 'Failed to get summary' });
    }
  }

  private async convertCurrency(amount: number, from: string, to: string): Promise<number> {
    const rates: Record<string, number> = {
      'COP': 1,
      'USD': 4000,
      'EUR': 4500,
    };

    const fromRate = rates[from] || 1;
    const toRate = rates[to] || 1;

    return (amount / fromRate) * toRate;
  }
}

export const expenseController = new ExpenseController();
