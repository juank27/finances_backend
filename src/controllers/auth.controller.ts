import { Request, Response } from 'express';
import { admin } from '../config/firebase';
import { AppDataSource } from '../config/database';
import { User } from '../entities';
import jwt from 'jsonwebtoken';
import { AuthenticatedRequest, ApiResponse } from '../types';

export class AuthController {
  private userRepository = AppDataSource.getRepository(User);

  async verifyToken(req: AuthenticatedRequest, res: Response): Promise<void> {
    try {
      const { uid, email } = req.user!;
      
      let user = await this.userRepository.findOne({ where: { uid } });

      if (!user) {
        user = this.userRepository.create({
          uid,
          displayName: email.split('@')[0],
          email,
          preferredCurrency: 'COP',
          language: 'es',
          biometricEnabled: false,
        });
        await this.userRepository.save(user);
      }

      const token = jwt.sign(
        { uid: user.uid, email: user.email },
        process.env.JWT_SECRET || 'dev-secret',
        { expiresIn: '7d' }
      );

      const response: ApiResponse = {
        success: true,
        data: {
          user: {
            uid: user.uid,
            displayName: user.displayName,
            email: user.email,
            photoURL: user.photoURL,
            preferredCurrency: user.preferredCurrency,
            language: user.language,
            biometricEnabled: user.biometricEnabled,
            createdAt: user.createdAt,
          },
          token,
        },
      };

      res.json(response);
    } catch (error) {
      console.error('Verify token error:', error);
      res.status(500).json({ success: false, error: 'Failed to verify token' });
    }
  }

  async googleSignIn(req: Request, res: Response): Promise<void> {
    try {
      const { idToken } = req.body;

      if (!idToken) {
        res.status(400).json({ success: false, error: 'ID token required' });
        return;
      }

      const decodedToken = await admin.auth().verifyIdToken(idToken);
      const { uid, email, name, picture } = decodedToken;

      let user = await this.userRepository.findOne({ where: { uid } });

      if (!user) {
        user = this.userRepository.create({
          uid,
          displayName: name || email?.split('@')[0] || 'User',
          email: email || '',
          photoURL: picture || '',
          preferredCurrency: 'COP',
          language: 'es',
          biometricEnabled: false,
        });
        await this.userRepository.save(user);
      }

      const token = jwt.sign(
        { uid: user.uid, email: user.email },
        process.env.JWT_SECRET || 'dev-secret',
        { expiresIn: '7d' }
      );

      res.json({
        success: true,
        data: {
          user: {
            uid: user.uid,
            displayName: user.displayName,
            email: user.email,
            photoURL: user.photoURL,
            preferredCurrency: user.preferredCurrency,
            language: user.language,
            biometricEnabled: user.biometricEnabled,
            createdAt: user.createdAt,
          },
          token,
        },
      });
    } catch (error) {
      console.error('Google sign in error:', error);
      res.status(401).json({ success: false, error: 'Invalid token' });
    }
  }

  async updateProfile(req: AuthenticatedRequest, res: Response): Promise<void> {
    try {
      const { uid } = req.user!;
      const { displayName, preferredCurrency, language, biometricEnabled } = req.body;

      const user = await this.userRepository.findOne({ where: { uid } });
      if (!user) {
        res.status(404).json({ success: false, error: 'User not found' });
        return;
      }

      if (displayName) user.displayName = displayName;
      if (preferredCurrency) user.preferredCurrency = preferredCurrency;
      if (language) user.language = language;
      if (biometricEnabled !== undefined) user.biometricEnabled = biometricEnabled;

      await this.userRepository.save(user);

      res.json({
        success: true,
        data: {
          uid: user.uid,
          displayName: user.displayName,
          email: user.email,
          photoURL: user.photoURL,
          preferredCurrency: user.preferredCurrency,
          language: user.language,
          biometricEnabled: user.biometricEnabled,
          createdAt: user.createdAt,
        },
      });
    } catch (error) {
      console.error('Update profile error:', error);
      res.status(500).json({ success: false, error: 'Failed to update profile' });
    }
  }
}

export const authController = new AuthController();
