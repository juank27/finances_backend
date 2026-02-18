import { Request, Response, NextFunction } from 'express';
import { admin } from '../config/firebase';
import jwt from 'jsonwebtoken';
import { JwtPayload } from '../types';

export interface AuthenticatedRequest extends Request {
  user?: {
    uid: string;
    email: string;
  };
}

export const authenticate = async (
  req: AuthenticatedRequest,
  res: Response,
  next: NextFunction
): Promise<void> => {
  try {
    const authHeader = req.headers.authorization;

    if (!authHeader || !authHeader.startsWith('Bearer ')) {
      res.status(401).json({ success: false, error: 'No token provided' });
      return;
    }

    const token = authHeader.split('Bearer ')[1];

    try {
      const decodedToken = await admin.auth().verifyIdToken(token);
      req.user = {
        uid: decodedToken.uid,
        email: decodedToken.email || '',
      };
      next();
    } catch (jwtError) {
      try {
        const jwtPayload = jwt.verify(token, process.env.JWT_SECRET || 'dev-secret') as JwtPayload;
        req.user = {
          uid: jwtPayload.uid,
          email: jwtPayload.email,
        };
        next();
      } catch {
        res.status(401).json({ success: false, error: 'Invalid token' });
      }
    }
  } catch (error) {
    res.status(401).json({ success: false, error: 'Authentication failed' });
  }
};
