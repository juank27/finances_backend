import { Entity, PrimaryColumn, Column, CreateDateColumn, ManyToOne, JoinColumn } from 'typeorm';
import { Space } from './Space';

@Entity('fcm_tokens')
export class FcmToken {
  @PrimaryColumn()
  token: string;

  @Column()
  userId: string;

  @Column({ nullable: true })
  deviceId: string;

  @CreateDateColumn()
  createdAt: Date;
}
