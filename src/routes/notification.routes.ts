import { Router } from 'express';
import { notificationController } from '../controllers/notification.controller';
import { authenticate } from '../middleware/auth';

const router = Router();

router.use(authenticate);

/**
 * @swagger
 * /api/notifications/subscribe:
 *   post:
 *     summary: Suscribir dispositivo a notificaciones push
 *     tags: [Notifications]
 *     security:
 *       - bearerAuth: []
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             required:
 *               - token
 *             properties:
 *               token:
 *                 type: string
 *                 description: Token FCM del dispositivo
 *               deviceId:
 *                 type: string
 *                 description: ID único del dispositivo
 *     responses:
 *       200:
 *         description: Dispositivo suscrito exitosamente
 *         content:
 *           application/json:
 *             schema:
 *               type: object
 *               properties:
 *                 success:
 *                   type: boolean
 *                 message:
 *                   type: string
 *       400:
 *         description: Token requerido
 */
router.post('/subscribe', notificationController.subscribe);

/**
 * @swagger
 * /api/notifications/unsubscribe:
 *   post:
 *     summary: Desuscribir dispositivo de notificaciones
 *     tags: [Notifications]
 *     security:
 *       - bearerAuth: []
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             required:
 *               - token
 *             properties:
 *               token:
 *                 type: string
 *                 description: Token FCM del dispositivo
 *     responses:
 *       200:
 *         description: Dispositivo desuscrito exitosamente
 */
router.post('/unsubscribe', notificationController.unsubscribe);

export default router;
