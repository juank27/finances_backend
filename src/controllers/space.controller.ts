import { Request, Response } from 'express';
import { AppDataSource } from '../config/database';
import { Space, SpaceMember } from '../entities';
import { v4 as uuidv4 } from 'uuid';
import { AuthenticatedRequest, ApiResponse, CreateSpaceDto, UpdateSpaceDto, AddMemberDto } from '../types';
import { notificationService } from '../services/notification.service';

export class SpaceController {
  private spaceRepository = AppDataSource.getRepository(Space);
  private memberRepository = AppDataSource.getRepository(SpaceMember);

  async getAll(req: AuthenticatedRequest, res: Response): Promise<void> {
    try {
      const { uid } = req.user!;
      
      const members = await this.memberRepository.find({ where: { userId: uid } });
      const spaceIds = members.map(m => m.spaceId);
      
      const spaces = await this.spaceRepository.findByIds(spaceIds);
      
      const spacesWithMembers = await Promise.all(
        spaces.map(async (space) => {
          const membersList = await this.memberRepository.find({ where: { spaceId: space.id } });
          return { ...space, members: membersList };
        })
      );

      res.json({ success: true, data: spacesWithMembers });
    } catch (error) {
      console.error('Get spaces error:', error);
      res.status(500).json({ success: false, error: 'Failed to get spaces' });
    }
  }

  async getById(req: AuthenticatedRequest, res: Response): Promise<void> {
    try {
      const { uid } = req.user!;
      const { id } = req.params;

      const member = await this.memberRepository.findOne({ where: { spaceId: id, userId: uid } });
      if (!member) {
        res.status(403).json({ success: false, error: 'Access denied' });
        return;
      }

      const space = await this.spaceRepository.findOne({ where: { id } });
      if (!space) {
        res.status(404).json({ success: false, error: 'Space not found' });
        return;
      }

      const members = await this.memberRepository.find({ where: { spaceId: id } });

      res.json({ success: true, data: { ...space, members } });
    } catch (error) {
      console.error('Get space error:', error);
      res.status(500).json({ success: false, error: 'Failed to get space' });
    }
  }

  async create(req: AuthenticatedRequest, res: Response): Promise<void> {
    try {
      const { uid } = req.user!;
      const { name, type, currency }: CreateSpaceDto = req.body;

      const spaceId = uuidv4();
      const space = this.spaceRepository.create({
        id: spaceId,
        name,
        type: type || 'personal',
        currency: currency || 'COP',
        createdBy: uid,
      });
      await this.spaceRepository.save(space);

      const member = this.memberRepository.create({
        id: uuidv4(),
        spaceId,
        userId: uid,
        role: 'admin',
        displayName: req.body.displayName || 'You',
      });
      await this.memberRepository.save(member);

      res.status(201).json({ success: true, data: { ...space, members: [member] } });
    } catch (error) {
      console.error('Create space error:', error);
      res.status(500).json({ success: false, error: 'Failed to create space' });
    }
  }

  async update(req: AuthenticatedRequest, res: Response): Promise<void> {
    try {
      const { uid } = req.user!;
      const { id } = req.params;
      const { name, currency }: UpdateSpaceDto = req.body;

      const member = await this.memberRepository.findOne({ where: { spaceId: id, userId: uid } });
      if (!member || member.role !== 'admin') {
        res.status(403).json({ success: false, error: 'Only admins can update space' });
        return;
      }

      const space = await this.spaceRepository.findOne({ where: { id } });
      if (!space) {
        res.status(404).json({ success: false, error: 'Space not found' });
        return;
      }

      if (name) space.name = name;
      if (currency) space.currency = currency;
      await this.spaceRepository.save(space);

      const members = await this.memberRepository.find({ where: { spaceId: id } });
      res.json({ success: true, data: { ...space, members } });
    } catch (error) {
      console.error('Update space error:', error);
      res.status(500).json({ success: false, error: 'Failed to update space' });
    }
  }

  async delete(req: AuthenticatedRequest, res: Response): Promise<void> {
    try {
      const { uid } = req.user!;
      const { id } = req.params;

      const member = await this.memberRepository.findOne({ where: { spaceId: id, userId: uid } });
      if (!member || member.role !== 'admin') {
        res.status(403).json({ success: false, error: 'Only admins can delete space' });
        return;
      }

      await this.spaceRepository.delete(id);
      res.json({ success: true, message: 'Space deleted' });
    } catch (error) {
      console.error('Delete space error:', error);
      res.status(500).json({ success: false, error: 'Failed to delete space' });
    }
  }

  async getMembers(req: AuthenticatedRequest, res: Response): Promise<void> {
    try {
      const { uid } = req.user!;
      const { id } = req.params;

      const member = await this.memberRepository.findOne({ where: { spaceId: id, userId: uid } });
      if (!member) {
        res.status(403).json({ success: false, error: 'Access denied' });
        return;
      }

      const members = await this.memberRepository.find({ where: { spaceId: id } });
      res.json({ success: true, data: members });
    } catch (error) {
      console.error('Get members error:', error);
      res.status(500).json({ success: false, error: 'Failed to get members' });
    }
  }

  async addMember(req: AuthenticatedRequest, res: Response): Promise<void> {
    try {
      const { uid } = req.user!;
      const { id } = req.params;
      const { userId, displayName, role }: AddMemberDto = req.body;

      const adminMember = await this.memberRepository.findOne({ where: { spaceId: id, userId: uid } });
      if (!adminMember || adminMember.role !== 'admin') {
        res.status(403).json({ success: false, error: 'Only admins can add members' });
        return;
      }

      const existingMember = await this.memberRepository.findOne({ where: { spaceId: id, userId } });
      if (existingMember) {
        res.status(400).json({ success: false, error: 'User is already a member' });
        return;
      }

      const member = this.memberRepository.create({
        id: uuidv4(),
        spaceId: id,
        userId,
        role: role || 'editor',
        displayName,
      });
      await this.memberRepository.save(member);

      const members = await this.memberRepository.find({ where: { spaceId: id } });
      res.status(201).json({ success: true, data: members });
    } catch (error) {
      console.error('Add member error:', error);
      res.status(500).json({ success: false, error: 'Failed to add member' });
    }
  }

  async updateMember(req: AuthenticatedRequest, res: Response): Promise<void> {
    try {
      const { uid } = req.user!;
      const { id, memberId } = req.params;
      const { role } = req.body;

      const adminMember = await this.memberRepository.findOne({ where: { spaceId: id, userId: uid } });
      if (!adminMember || adminMember.role !== 'admin') {
        res.status(403).json({ success: false, error: 'Only admins can update members' });
        return;
      }

      const member = await this.memberRepository.findOne({ where: { id: memberId } });
      if (!member) {
        res.status(404).json({ success: false, error: 'Member not found' });
        return;
      }

      if (role) member.role = role;
      await this.memberRepository.save(member);

      const members = await this.memberRepository.find({ where: { spaceId: id } });
      res.json({ success: true, data: members });
    } catch (error) {
      console.error('Update member error:', error);
      res.status(500).json({ success: false, error: 'Failed to update member' });
    }
  }

  async removeMember(req: AuthenticatedRequest, res: Response): Promise<void> {
    try {
      const { uid } = req.user!;
      const { id, memberId } = req.params;

      const adminMember = await this.memberRepository.findOne({ where: { spaceId: id, userId: uid } });
      if (!adminMember || adminMember.role !== 'admin') {
        res.status(403).json({ success: false, error: 'Only admins can remove members' });
        return;
      }

      const member = await this.memberRepository.findOne({ where: { id: memberId } });
      if (!member) {
        res.status(404).json({ success: false, error: 'Member not found' });
        return;
      }

      await this.memberRepository.delete(memberId);
      const members = await this.memberRepository.find({ where: { spaceId: id } });
      res.json({ success: true, data: members });
    } catch (error) {
      console.error('Remove member error:', error);
      res.status(500).json({ success: false, error: 'Failed to remove member' });
    }
  }
}

export const spaceController = new SpaceController();
