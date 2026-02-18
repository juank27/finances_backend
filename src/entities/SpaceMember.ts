import { Entity, PrimaryColumn, Column, CreateDateColumn, ManyToOne, JoinColumn } from 'typeorm';
import { Space } from './Space';

export type RoleType = 'admin' | 'editor' | 'viewer';

@Entity('space_members')
export class SpaceMember {
  @PrimaryColumn()
  id: string;

  @Column()
  spaceId: string;

  @Column()
  userId: string;

  @Column({ type: 'varchar', default: 'editor' })
  role: RoleType;

  @Column()
  displayName: string;

  @CreateDateColumn()
  joinedAt: Date;

  @ManyToOne(() => Space, { onDelete: 'CASCADE' })
  @JoinColumn({ name: 'spaceId' })
  space: Space;
}
