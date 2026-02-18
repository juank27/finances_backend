import { Entity, PrimaryColumn, Column, CreateDateColumn, ManyToOne, JoinColumn } from 'typeorm';
import { Space } from './Space';

export type BudgetPeriod = 'weekly' | 'monthly' | 'yearly';

@Entity('budgets')
export class Budget {
  @PrimaryColumn()
  id!: string;

  @Column()
  spaceId!: string;

  @Column({ type: 'varchar', default: 'monthly' })
  period!: BudgetPeriod;

  @Column('float')
  totalAmount!: number;

  @Column({ type: 'datetime' })
  startDate!: Date;

  @Column({ type: 'datetime' })
  endDate!: Date;

  @Column({ type: 'simple-json', nullable: true })
  categoryBudgets!: Record<string, { amount: number; spent: number }> | undefined;

  @Column({ type: 'simple-json', nullable: true })
  memberBudgets!: Record<string, { amount: number; spent: number }> | undefined;

  @Column({ type: 'simple-array', default: '70,90,100' })
  alertThresholds!: string;

  @Column({ type: 'simple-array', nullable: true })
  alertsSent!: string | undefined;

  @CreateDateColumn()
  createdAt!: Date;

  @ManyToOne(() => Space, { onDelete: 'CASCADE' })
  @JoinColumn({ name: 'spaceId' })
  space!: Space;
}
