import { Request, Response, NextFunction } from 'express';

interface JWTPayload {
  userId: string;
  email: string;
  name?: string;
  role: string;
}

declare global {
  namespace Express {
    interface Request {
      user?: JWTPayload;
    }
  }
}

// Simple auth middleware - checks if user data is in request
export const authMiddleware = (req: Request, res: Response, next: NextFunction): void => {
  try {
    // For simple auth, we expect user data to be passed in the request body or headers
    const userId = req.headers['x-user-id'] as string;
    
    if (!userId) {
      res.status(401).json({ 
        success: false,
        message: 'Authentication required. Please login first.' 
      });
      return;
    }

    // Attach user info to request (simplified)
    req.user = {
      userId: userId,
      email: req.headers['x-user-email'] as string || '',
      role: req.headers['x-user-role'] as string || 'worker'
    };
    
    next();
  } catch (error: any) {
    res.status(500).json({ 
      success: false,
      message: 'Authentication error',
      error: error.message 
    });
  }
};

// Optional auth middleware (doesn't fail if no auth)
export const optionalAuth = (req: Request, res: Response, next: NextFunction): void => {
  try {
    const userId = req.headers['x-user-id'] as string;
    
    if (userId) {
      req.user = {
        userId: userId,
        email: req.headers['x-user-email'] as string || '',
        role: req.headers['x-user-role'] as string || 'worker'
      };
    }
    next();
  } catch (error) {
    // Just continue without user info
    next();
  }
};

// Role-based authorization
export const requireRole = (...roles: string[]) => {
  return (req: Request, res: Response, next: NextFunction): void => {
    if (!req.user) {
      res.status(401).json({ 
        success: false,
        message: 'Authentication required' 
      });
      return;
    }

    if (!roles.includes(req.user.role)) {
      res.status(403).json({ 
        success: false,
        message: `Access denied. Required roles: ${roles.join(', ')}` 
      });
      return;
    }

    next();
  };
};
