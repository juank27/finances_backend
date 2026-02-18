import { Entity, PrimaryColumn, Column, CreateDateColumn, OneToMany, JoinColumn } from 'typeorm';

export type SpaceType = 'personal' | 'couple' | 'group';
export type RoleType = 'admin' | 'editor' | 'viewer';

@Entity('spaces')
export class Space {
  @PrimaryColumn()
  id: string;

  @Column()
  name: string;

  @Column({ type: 'varchar', default: 'personal' })
  type: SpaceType;

  @Column({ default: 'COP' })
  currency: string;

  @Column()
  createdBy: string;

  @CreateDateColumn()
  createdAt: Date;
}
