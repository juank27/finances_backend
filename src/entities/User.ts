import { Entity, PrimaryColumn, Column, CreateDateColumn, OneToMany } from 'typeorm';

@Entity('users')
export class User {
  @PrimaryColumn()
  uid: string;

  @Column()
  displayName: string;

  @Column()
  email: string;

  @Column({ nullable: true })
  photoURL: string;

  @Column({ default: 'COP' })
  preferredCurrency: string;

  @Column({ default: 'es' })
  language: string;

  @Column({ default: false })
  biometricEnabled: boolean;

  @CreateDateColumn()
  createdAt: Date;
}
