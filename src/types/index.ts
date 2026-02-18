import { Request } from 'express';

export interface AuthRequest extends Request {
  user?: {
    uid: string;
    email: string;
  };
}

export interface AuthenticatedRequest extends Request {
  user?: {
    uid: string;
    email: string;
  };
}

export interface JwtPayload {
  uid: string;
  email: string;
  iat: number;
  exp: number;
}

export interface ApiResponse<T = any> {
  success: boolean;
  data?: T;
  message?: string;
  error?: string;
}

export interface CreateSpaceDto {
  name: string;
  type: 'personal' | 'couple' | 'group';
  currency: string;
}

export interface UpdateSpaceDto {
  name?: string;
  currency?: string;
}

export interface AddMemberDto {
  userId: string;
  displayName: string;
  role: 'admin' | 'editor' | 'viewer';
}

export interface CreateExpenseDto {
  amount: number;
  currency: string;
  description: string;
  categoryId: string;
  subcategoryId?: string;
  date: string;
  paymentMethod: 'cash' | 'card' | 'transfer' | 'other';
  type: 'personal' | 'shared';
  paidBy: string;
  splitMethod?: 'equal' | 'percentage' | 'fixed';
  splits?: Record<string, { amount: number; percentage?: number; settled?: boolean }>;
  receiptURL?: string;
  tags?: string[];
  isRecurring?: boolean;
  recurrenceRule?: 'weekly' | 'biweekly' | 'monthly' | 'yearly';
}

export interface UpdateExpenseDto extends Partial<CreateExpenseDto> {}

export interface CreateBudgetDto {
  period: 'weekly' | 'monthly' | 'yearly';
  totalAmount: number;
  startDate: string;
  endDate: string;
  categoryBudgets?: Record<string, { amount: number }>;
  memberBudgets?: Record<string, { amount: number }>;
  alertThresholds?: number[];
}

export interface CreateCategoryDto {
  name: string;
  icon: string;
  color: string;
  spaceId?: string;
  subcategories?: { id: string; name: string }[];
}

export interface NotificationPayload {
  title: string;
  body: string;
  data?: Record<string, string>;
}
