import { Request, Response, NextFunction } from 'express';
import Database from 'better-sqlite3';
import { sosPacketSchema } from '../schemas/sosSchema';
import { SosService } from '../services/sosService';
import { checkDatabaseHealth } from '../database/db';

export function createSosController(db: Database.Database, sosService: SosService) {
  return {
    postSos: (req: Request, res: Response, next: NextFunction) => {
      try {
        if (!checkDatabaseHealth(db)) {
          res.status(503).json({
            ok: false,
            error: 'Database unavailable',
          });
          return;
        }

        const parsed = sosPacketSchema.safeParse(req.body);
        if (!parsed.success) {
          res.status(400).json({
            ok: false,
            error: 'Invalid request',
            details: parsed.error.issues.map((issue) => ({
              path: issue.path.join('.'),
              message: issue.message,
            })),
          });
          return;
        }

        const result = sosService.ingestPacket(parsed.data);
        res.status(200).json({
          ok: true,
          packetId: result.packetId,
        });
      } catch (err) {
        next(err);
      }
    },

    getSosList: (_req: Request, res: Response, next: NextFunction) => {
      try {
        if (!checkDatabaseHealth(db)) {
          res.status(503).json({
            ok: false,
            error: 'Database unavailable',
          });
          return;
        }

        const alerts = sosService.listAlerts();
        res.status(200).json({ alerts });
      } catch (err) {
        next(err);
      }
    },

    deleteSosById: (req: Request, res: Response, next: NextFunction) => {
      try {
        if (!checkDatabaseHealth(db)) {
          res.status(503).json({
            ok: false,
            error: 'Database unavailable',
          });
          return;
        }

        const packetId = typeof req.params.packetId === 'string' ? req.params.packetId.trim() : '';
        if (!packetId) {
          res.status(400).json({
            ok: false,
            error: 'Invalid request',
            details: [{ path: 'packetId', message: 'packetId is required' }],
          });
          return;
        }

        const deleted = sosService.deleteAlert(packetId);
        if (!deleted) {
          res.status(404).json({
            ok: false,
            error: 'Alert not found',
          });
          return;
        }

        res.status(200).json({
          ok: true,
          packetId,
        });
      } catch (err) {
        next(err);
      }
    },

    clearAllSos: (_req: Request, res: Response, next: NextFunction) => {
      try {
        if (!checkDatabaseHealth(db)) {
          res.status(503).json({
            ok: false,
            error: 'Database unavailable',
          });
          return;
        }

        const clearedCount = sosService.clearAllAlerts();
        res.status(200).json({
          ok: true,
          clearedCount,
        });
      } catch (err) {
        next(err);
      }
    },

    getHealth: (_req: Request, res: Response) => {
      const dbHealthy = checkDatabaseHealth(db);
      if (!dbHealthy) {
        res.status(503).json({
          ok: false,
          status: 'unhealthy',
          database: 'unavailable',
        });
        return;
      }

      res.status(200).json({
        ok: true,
        status: 'healthy',
        database: 'connected',
        timestampMs: Date.now(),
      });
    },
  };
}
