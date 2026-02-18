import { DataSource } from 'typeorm';
import { User, Space, SpaceMember, Expense, Category, Budget, FcmToken } from '../entities';
import dotenv from 'dotenv';

dotenv.config();

export const AppDataSource = new DataSource({
  type: 'sqlite',
  database: process.env.DATABASE_PATH || './database.sqlite',
  entities: [User, Space, SpaceMember, Expense, Category, Budget, FcmToken],
  synchronize: true,
  logging: false,
});
