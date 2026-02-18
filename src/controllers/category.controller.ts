import { Request, Response } from 'express';
import { AppDataSource } from '../config/database';
import { Category } from '../entities';
import { v4 as uuidv4 } from 'uuid';
import { AuthenticatedRequest, CreateCategoryDto } from '../types';

const DEFAULT_CATEGORIES = [
  { id: 'food', name: 'Alimentación', icon: '🍔', color: '#FF6B6B' },
  { id: 'transport', name: 'Transporte', icon: '🚗', color: '#4ECDC4' },
  { id: 'housing', name: 'Vivienda', icon: '🏠', color: '#45B7D1' },
  { id: 'entertainment', name: 'Entretenimiento', icon: '🎬', color: '#96CEB4' },
  { id: 'health', name: 'Salud', icon: '💊', color: '#FFEAA7' },
  { id: 'education', name: 'Educación', icon: '📚', color: '#DDA0DD' },
  { id: 'clothing', name: 'Ropa', icon: '👗', color: '#98D8C8' },
  { id: 'travel', name: 'Viajes', icon: '✈️', color: '#F7DC6F' },
  { id: 'utilities', name: 'Servicios', icon: '💡', color: '#BB8FCE' },
  { id: 'pets', name: 'Mascotas', icon: '🐾', color: '#85C1E9' },
  { id: 'other', name: 'Otros', icon: '📦', color: '#D5DBDB' },
];

export class CategoryController {
  private categoryRepository = AppDataSource.getRepository(Category);

  async getAll(req: AuthenticatedRequest, res: Response): Promise<void> {
    try {
      const { spaceId } = req.query;

      const defaultCategories = await this.categoryRepository.find({ where: { isDefault: true } });
      
      let customCategories: Category[] = [];
      if (spaceId) {
        customCategories = await this.categoryRepository.find({ where: { spaceId: spaceId as string, isDefault: false } });
      }

      res.json({ success: true, data: [...defaultCategories, ...customCategories] });
    } catch (error) {
      console.error('Get categories error:', error);
      res.status(500).json({ success: false, error: 'Failed to get categories' });
    }
  }

  async create(req: AuthenticatedRequest, res: Response): Promise<void> {
    try {
      const { name, icon, color, spaceId, subcategories }: CreateCategoryDto = req.body;

      const category = this.categoryRepository.create({
        id: uuidv4(),
        name,
        icon,
        color,
        isDefault: false,
        spaceId: spaceId || undefined,
        subcategories: subcategories || [],
      });

      await this.categoryRepository.save(category);
      res.status(201).json({ success: true, data: category });
    } catch (error) {
      console.error('Create category error:', error);
      res.status(500).json({ success: false, error: 'Failed to create category' });
    }
  }

  async initDefaultCategories(): Promise<void> {
    for (const cat of DEFAULT_CATEGORIES) {
      const existing = await this.categoryRepository.findOne({ where: { id: cat.id, isDefault: true } });
      if (!existing) {
        const category = this.categoryRepository.create({
          id: cat.id,
          name: cat.name,
          icon: cat.icon,
          color: cat.color,
          isDefault: true,
          spaceId: undefined,
          subcategories: [],
        });
        await this.categoryRepository.save(category);
      }
    }
  }
}

export const categoryController = new CategoryController();
