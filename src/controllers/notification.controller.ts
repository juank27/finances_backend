import { Request, Response } from 'express';
import { notificationService } from '../services/notification.service';
import { AuthenticatedRequest } from '../types';

export class NotificationController {
  async subscribe(req: AuthenticatedRequest, res: Response): Promise<void> {
    try {
      const { uid } = req.user!;
      const { token, deviceId } = req.body;

      if (!token) {
        res.status(400).json({ success: false, error: 'Token is required' });
        return;
      }

      await notificationService.saveToken(uid, token, deviceId);
      res.json({ success: true, message: 'Token subscribed successfully' });
    } catch (error) {
      console.error('Subscribe error:', error);
      res.status(500).json({ success: false, error: 'Failed to subscribe' });
    }
  }

  async unsubscribe(req: AuthenticatedRequest, res: Response): Promise<void> {
    try {
      const { token } = req.body;

      if (!token) {
        res.status(400).json({ success: false, error: 'Token is required' });
        return;
      }

      await notificationService.removeToken(token);
      res.json({ success: true, message: 'Token unsubscribed successfully' });
    } catch (error) {
      console.error('Unsubscribe error:', error);
      res.status(500).json({ success: false, error: 'Failed to unsubscribe' });
    }
  }
}

export const notificationController = new NotificationController();
