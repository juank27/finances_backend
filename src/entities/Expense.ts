import { Entity, PrimaryColumn, Column, CreateDateColumn, ManyToOne, JoinColumn } from 'typeorm';
import { Space } from './Space';

export type PaymentMethod = 'cash' | 'card' | 'transfer' | 'other';
export type ExpenseType = 'personal' | 'shared';
export type SplitMethod = 'equal' | 'percentage' | 'fixed';

@Entity('expenses')
export class Expense {
  @PrimaryColumn()
  id!: string;

  @Column()
  spaceId!: string;

  @Column('float')
  amount!: number;

  @Column({ default: 'COP' })
  currency!: string;

  @Column('float')
  convertedAmount!: number;

  @Column()
  description!: string;

  @Column()
  categoryId!: string;

  @Column({ nullable: true })
  subcategoryId?: string;

  @Column({ type: 'datetime' })
  date!: Date;

  @Column({ type: 'varchar', default: 'cash' })
  paymentMethod!: PaymentMethod;

  @Column({ type: 'varchar', default: 'personal' })
  type!: ExpenseType;

  @Column()
  paidBy!: string;

  @Column({ type: 'varchar', default: 'equal' })
  splitMethod!: SplitMethod;

  @Column({ type: 'text', nullable: true })
  splits?: string;

  @Column({ nullable: true })
  receiptURL?: string;

  @Column({ type: 'simple-json', nullable: true })
  tags?: string;

  @Column({ default: false })
  isRecurring!: boolean;

  @Column({ nullable: true })
  recurrenceRule?: string;

  @Column()
  createdBy!: string;

  @CreateDateColumn()
  createdAt!: Date;

  @ManyToOne(() => Space, { onDelete: 'CASCADE' })
  @JoinColumn({ name: 'spaceId' })
  space!: Space;
}
