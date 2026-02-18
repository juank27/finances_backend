import { Router } from 'express';
import { spaceController } from '../controllers/space.controller';
import { authenticate } from '../middleware/auth';

const router = Router();

router.use(authenticate);

/**
 * @swagger
 * /api/spaces:
 *   get:
 *     summary: Obtener todos los espacios del usuario
 *     tags: [Spaces]
 *     security:
 *       - bearerAuth: []
 *     responses:
 *       200:
 *         description: Lista de espacios
 *         content:
 *           application/json:
 *             schema:
 *               type: object
 *               properties:
 *                 success:
 *                   type: boolean
 *                 data:
 *                   type: array
 *                   items:
 *                     $ref: '#/components/schemas/Space'
 *   post:
 *     summary: Crear un nuevo espacio
 *     tags: [Spaces]
 *     security:
 *       - bearerAuth: []
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             $ref: '#/components/schemas/CreateSpaceDto'
 *     responses:
 *       201:
 *         description: Espacio creado
 *         content:
 *           application/json:
 *             schema:
 *               type: object
 *               properties:
 *                 success:
 *                   type: boolean
 *                 data:
 *                   $ref: '#/components/schemas/Space'
 */
router.get('/', spaceController.getAll);
router.post('/', spaceController.create);

/**
 * @swagger
 * /api/spaces/{id}:
 *   get:
 *     summary: Obtener un espacio por ID
 *     tags: [Spaces]
 *     security:
 *       - bearerAuth: []
 *     parameters:
 *       - in: path
 *         name: id
 *         required: true
 *         schema:
 *           type: string
 *     responses:
 *       200:
 *         description: Espacio encontrado
 *       403:
 *         description: Acceso denegado
 *       404:
 *         description: Espacio no encontrado
 *   put:
 *     summary: Actualizar un espacio
 *     tags: [Spaces]
 *     security:
 *       - bearerAuth: []
 *     parameters:
 *       - in: path
 *         name: id
 *         required: true
 *         schema:
 *           type: string
 *     requestBody:
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             properties:
 *               name:
 *                 type: string
 *               currency:
 *                 type: string
 *     responses:
 *       200:
 *         description: Espacio actualizado
 *   delete:
 *     summary: Eliminar un espacio
 *     tags: [Spaces]
 *     security:
 *       - bearerAuth: []
 *     parameters:
 *       - in: path
 *         name: id
 *         required: true
 *         schema:
 *           type: string
 *     responses:
 *       200:
 *         description: Espacio eliminado
 *       403:
 *         description: Solo admins pueden eliminar
 */
router.get('/:id', spaceController.getById);
router.put('/:id', spaceController.update);
router.delete('/:id', spaceController.delete);

/**
 * @swagger
 * /api/spaces/{id}/members:
 *   get:
 *     summary: Obtener miembros de un espacio
 *     tags: [Spaces]
 *     security:
 *       - bearerAuth: []
 *     parameters:
 *       - in: path
 *         name: id
 *         required: true
 *         schema:
 *           type: string
 *     responses:
 *       200:
 *         description: Lista de miembros
 *   post:
 *     summary: Agregar miembro a un espacio
 *     tags: [Spaces]
 *     security:
 *       - bearerAuth: []
 *     parameters:
 *       - in: path
 *         name: id
 *         required: true
 *         schema:
 *           type: string
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             required:
 *               - userId
 *               - displayName
 *             properties:
 *               userId:
 *                 type: string
 *               displayName:
 *                 type: string
 *               role:
 *                 type: string
 *                 enum: [admin, editor, viewer]
 *     responses:
 *       201:
 *         description: Miembro agregado
 */
router.get('/:id/members', spaceController.getMembers);
router.post('/:id/members', spaceController.addMember);

/**
 * @swagger
 * /api/spaces/{id}/members/{memberId}:
 *   put:
 *     summary: Actualizar rol de miembro
 *     tags: [Spaces]
 *     security:
 *       - bearerAuth: []
 *     parameters:
 *       - in: path
 *         name: id
 *         required: true
 *         schema:
 *           type: string
 *       - in: path
 *         name: memberId
 *         required: true
 *         schema:
 *           type: string
 *     requestBody:
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             properties:
 *               role:
 *                 type: string
 *                 enum: [admin, editor, viewer]
 *     responses:
 *       200:
 *         description: Miembro actualizado
 *   delete:
 *     summary: Eliminar miembro de un espacio
 *     tags: [Spaces]
 *     security:
 *       - bearerAuth: []
 *     parameters:
 *       - in: path
 *         name: id
 *         required: true
 *         schema:
 *           type: string
 *       - in: path
 *         name: memberId
 *         required: true
 *         schema:
 *           type: string
 *     responses:
 *       200:
 *         description: Miembro eliminado
 */
router.put('/:id/members/:memberId', spaceController.updateMember);
router.delete('/:id/members/:memberId', spaceController.removeMember);

export default router;
