import { Entity, PrimaryColumn, Column, CreateDateColumn } from 'typeorm';

@Entity('categories')
export class Category {
  @PrimaryColumn()
  id!: string;

  @Column()
  name!: string;

  @Column()
  icon!: string;

  @Column()
  color!: string;

  @Column({ default: false })
  isDefault!: boolean;

  @Column({ nullable: true })
  spaceId?: string;

  @Column({ type: 'simple-json', nullable: true })
  subcategories!: { id: string; name: string }[] | undefined;

  @CreateDateColumn()
  createdAt!: Date;
}
