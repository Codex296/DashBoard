import { Router } from 'express';
import Database from 'better-sqlite3';
import { SosService } from '../services/sosService';
import { createSosController } from '../controllers/sosController';

export function createApiRouter(db: Database.Database): Router {
  const router = Router();
  const sosService = new SosService(db);
  const controller = createSosController(db, sosService);

  router.post('/sos', controller.postSos);
  router.get('/sos', controller.getSosList);
  router.delete('/sos/:packetId', controller.deleteSosById);
  router.delete('/sos', controller.clearAllSos);
  router.get('/health', controller.getHealth);

  return router;
}
