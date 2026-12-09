import { Router } from 'express';
import { scannerController } from './scanner.controller';
import { authMiddleware } from '../../middleware/auth';
import { requireRole } from '../../middleware/roleGuard';
import { scanLimiter } from '../../middleware/rateLimiter';

const router = Router();

// Restrict QR scanning to organizers, administrators, and gate staff. Incorporates rate-limiting protection.
router.post('/scan/:qrToken', authMiddleware, requireRole(['organizer', 'admin', 'gate_staff']), scanLimiter, scannerController.scanTicket);

// Fetch scans breakdown metrics
router.get('/stats/:eventId', authMiddleware, requireRole(['organizer', 'admin', 'gate_staff']), scannerController.getEventScanStats);

// Preload event ticket roster for offline zero-signal scanning
router.get('/offline-roster/:eventId', authMiddleware, requireRole(['organizer', 'admin', 'gate_staff']), scannerController.getOfflineRoster);

// Batch sync queued offline scans back to server when connectivity returns
router.post('/sync', authMiddleware, requireRole(['organizer', 'admin', 'gate_staff']), scannerController.syncOfflineScans);

export default router;

