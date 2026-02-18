import { admin } from '../config/firebase';
import { AppDataSource } from '../config/database';
import { FcmToken } from '../entities';
import { NotificationPayload } from '../types';

export class NotificationService {
  private tokenRepository = AppDataSource.getRepository(FcmToken);

  async saveToken(userId: string, token: string, deviceId?: string): Promise<void> {
    const existing = await this.tokenRepository.findOne({ where: { token } });
    
    if (!existing) {
      const fcmToken = this.tokenRepository.create({
        token,
        userId,
        deviceId,
      });
      await this.tokenRepository.save(fcmToken);
    } else {
      existing.userId = userId;
      if (deviceId) existing.deviceId = deviceId;
      await this.tokenRepository.save(existing);
    }
  }

  async removeToken(token: string): Promise<void> {
    await this.tokenRepository.delete({ token });
  }

  async sendToUser(userId: string, payload: NotificationPayload): Promise<number> {
    const tokens = await this.tokenRepository.find({ where: { userId } });
    
    if (tokens.length === 0) return 0;

    const fcmTokens = tokens.map(t => t.token);
    return this.sendToTokens(fcmTokens, payload);
  }

  async sendToTokens(tokens: string[], payload: NotificationPayload): Promise<number> {
    if (!tokens.length || !admin.apps.length) return 0;

    try {
      const message: admin.messaging.MulticastMessage = {
        tokens,
        notification: {
          title: payload.title,
          body: payload.body,
        },
        data: payload.data || {},
        webpush: {
          notification: {
            icon: '/icon.png',
            badge: '/badge.png',
          },
        },
      };

      const result = await admin.messaging().sendEachForMulticast(message);
      return result.successCount;
    } catch (error) {
      console.error('Error sending notification:', error);
      return 0;
    }
  }

  async sendBudgetAlert(
    userId: string,
    spaceName: string,
    percentage: number,
    spent: number,
    total: number
  ): Promise<number> {
    let title = '';
    let body = '';

    if (percentage >= 100) {
      title = '⚠️ Presupuesto excedido';
      body = `${spaceName}: Has gastado $${spent} de $${total}. El presupuesto se ha excedido.`;
    } else if (percentage >= 90) {
      title = '🔴 Alerta de presupuesto';
      body = `${spaceName}: Has usado el ${percentage}% del presupuesto ($${spent}/${total})`;
    } else if (percentage >= 70) {
      title = '🟡 Aviso de presupuesto';
      body = `${spaceName}: Has usado el ${percentage}% del presupuesto ($${spent}/${total})`;
    }

    return this.sendToUser(userId, {
      title,
      body,
      data: { type: 'budget_alert', percentage: String(percentage) },
    });
  }

  async notifyNewExpense(
    userIds: string[],
    spaceName: string,
    amount: number,
    currency: string,
    paidBy: string
  ): Promise<void> {
    for (const userId of userIds) {
      await this.sendToUser(userId, {
        title: '💰 Nuevo gasto registrado',
        body: `${paidBy} registró un gasto de ${currency} ${amount} en ${spaceName}`,
        data: { type: 'new_expense' },
      });
    }
  }

  async notifyRecurringExpense(
    userId: string,
    spaceName: string,
    description: string,
    amount: number,
    currency: string
  ): Promise<void> {
    await this.sendToUser(userId, {
      title: '🔄 Gasto recurrente próximo',
      body: `${description} (${currency} ${amount}) vence pronto en ${spaceName}`,
      data: { type: 'recurring_expense' },
    });
  }
}

export const notificationService = new NotificationService();
