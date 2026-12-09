import { Response } from 'express';
import { supabase } from '../../config/supabase';
import { success, error } from '../../utils/response';
import { AuthRequest } from '../../middleware/auth';
import { verifyQRToken, generatePermanentQRToken } from '../../utils/qrcode';

export const scannerController = {
  /**
   * Performs real-time scanning of the decoded base64 QR token.
   * Checks cryptographic integrity, catches counterfeits/duplicates/cancellations,
   * updates the ticket status to 'used', and registers scan timestamp.
   */
  scanTicket: async (req: AuthRequest, res: Response) => {
    try {
      const { qrToken } = req.params;
      
      if (!qrToken) {
        return error(res, 'Scan failed', 'Missing QR token parameter', 400);
      }

      // 1. Decode and verify the cryptographic signature
      const decoded = verifyQRToken(qrToken);
      if (!decoded) {
        // Cryptographical failure: Fake ticket!
        return res.status(200).json({
          success: true,
          data: {
            status: 'INVALID',
            message: 'Fake ticket - cryptographical signature verification failed'
          }
        });
      }

      // 2. Fetch the corresponding ticket from the database
      const { data: ticket, error: queryError } = await supabase
        .from('tickets')
        .select(`
          id, status, holder_name, scanned_at,
          ticket_tiers:ticket_tiers!inner(
            name,
            event_id,
            events:events(title, organizer_id, end_date)
          )
        `)
        .eq('id', decoded.ticketId)
        .single() as any;

      if (queryError || !ticket) {
        return res.status(200).json({
          success: true,
          data: {
            status: 'INVALID',
            message: 'Fake ticket - ticket record not found in database registry'
          }
        });
      }

      // Extract the event object whether it's returned as an array or a single object
      const eventObj = Array.isArray(ticket.ticket_tiers.events) 
        ? ticket.ticket_tiers.events[0] 
        : ticket.ticket_tiers.events;

      const ticketEventId = ticket.ticket_tiers.event_id;

      // 2b. Scope check: if the scanner passed an active eventId, ensure this ticket belongs to it
      const requestedEventId = (req.body?.eventId || req.query?.eventId) as string | undefined;
      if (requestedEventId) {
        let targetEventId = requestedEventId;
        const isUuid = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(requestedEventId);
        if (!isUuid) {
          const { data: targetEv } = await supabase
            .from('events')
            .select('id')
            .eq('slug', requestedEventId)
            .maybeSingle();
          if (targetEv?.id) targetEventId = targetEv.id;
        }
        if (ticketEventId !== targetEventId) {
          return res.status(200).json({
            success: true,
            data: {
              status: 'WRONG_EVENT',
              holder_name: ticket.holder_name,
              event_title: eventObj?.title,
              message: `This ticket is for "${eventObj?.title || 'a different event'}", not this event.`
            }
          });
        }
      }

      // 3. Authorization Check: Ensure active staff/organizer belongs to this event or is admin
      if (req.user?.role !== 'admin' && eventObj?.organizer_id !== req.user?.id) {
        if (!req.user?.id) {
          return error(res, 'Forbidden', 'User ID missing', 403);
        }

        // We must check if the user is assigned as gate staff for this specific event
        const { data: staffData } = await supabase
          .from('event_staff')
          .select('id')
          .eq('event_id', eventObj?.id ?? ticket.ticket_tiers.event_id)
          .eq('user_id', req.user.id)
          .single();

        if (!staffData) {
          return error(res, 'Forbidden', 'You are not authorized to scan tickets for this event', 403);
        }
      }

      // 4. Check status constraints & Expiration
      const eventEndDate = new Date(eventObj?.end_date);
      if (new Date() > eventEndDate) {
        return res.status(200).json({
          success: true,
          data: {
            status: 'EXPIRED',
            message: 'This event has officially ended. Tickets can no longer be scanned.'
          }
        });
      }

      const isReEntry = ticket.status === 'used';

      if (ticket.status === 'cancelled') {
        return res.status(200).json({
          success: true,
          data: {
            status: 'CANCELLED',
            holder_name: ticket.holder_name
          }
        });
      }

      if (isReEntry) {
        return res.status(200).json({
          success: true,
          data: {
            status: 'ALREADY_USED',
            holder_name: ticket.holder_name
          }
        });
      }

      // 5. Update status to Used and record timestamp
      const nowStr = new Date().toISOString();
      const { error: updateError } = await supabase
        .from('tickets')
        .update({
          status: 'used',
          scanned_at: nowStr
        })
        .eq('id', ticket.id);

      if (updateError) {
        return error(res, 'Database error', 'Failed to check in ticket status', 500);
      }

      const eventObjForResponse = Array.isArray(ticket.ticket_tiers.events) 
        ? ticket.ticket_tiers.events[0] 
        : ticket.ticket_tiers.events;

      return res.status(200).json({
        success: true,
        data: {
          status: 'VALID',
          is_re_entry: isReEntry,
          holder_name: ticket.holder_name,
          tier_name: ticket.ticket_tiers.name,
          event_title: eventObjForResponse?.title
        }
      });

    } catch (err: any) {
      console.error('Scan ticket controller failure:', err);
      return error(res, 'Server error executing scan', err.message, 500);
    }
  },

  /**
   * Retrieves active check-in statistics for an event.
   */
  getEventScanStats: async (req: AuthRequest, res: Response) => {
    try {
      const { eventId } = req.params;
      if (!req.user) {
        return error(res, 'Unauthorized', 'Session required', 401);
      }

      // Check ownership
      const { data: event } = await supabase
        .from('events')
        .select('organizer_id, title')
        .eq('id', eventId)
        .single();

      if (!event) {
        return error(res, 'Event not found', 'Target event missing', 404);
      }

      if (event.organizer_id !== req.user.id && req.user.role !== 'admin') {
        // Check if they are gate staff for this event
        const { data: staffData } = await supabase
          .from('event_staff')
          .select('id')
          .eq('event_id', eventId)
          .eq('user_id', req.user.id)
          .single();

        if (!staffData) {
          return error(res, 'Forbidden', 'You are not authorized to view stats for this event', 403);
        }
      }

      // Query ticket details joining tiers
      const { data: tickets, error: ticketsError } = await supabase
        .from('tickets')
        .select('status, ticket_tiers!inner(event_id)')
        .eq('ticket_tiers.event_id', eventId);

      if (ticketsError) {
        return error(res, 'Stats query failed', ticketsError.message, 400);
      }

      const totalSold = tickets.length;
      const totalScanned = tickets.filter(t => t.status === 'used').length;
      const totalActive = tickets.filter(t => t.status === 'active').length;
      const totalCancelled = tickets.filter(t => t.status === 'cancelled').length;

      return success(res, {
        eventTitle: event.title,
        totalSold,
        totalScanned,
        totalActive,
        totalCancelled,
        scanRate: totalSold > 0 ? (totalScanned / totalSold) * 100 : 0
      }, 'Scan statistics fetched successfully');

    } catch (err: any) {
      console.error('Get scan stats error:', err);
      return error(res, 'Server error fetching statistics', err.message, 500);
    }
  },

  /**
   * Downloads a compact ticket roster for an event so gate staff and organizers
   * can validate QR codes locally with zero internet connectivity.
   */
  getOfflineRoster: async (req: AuthRequest, res: Response) => {
    try {
      const { eventId } = req.params;
      if (!req.user) {
        return error(res, 'Unauthorized', 'Session required', 401);
      }

      const isUuid = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(eventId);
      const { data: event } = await supabase
        .from('events')
        .select('id, organizer_id, title, end_date')
        .eq(isUuid ? 'id' : 'slug', eventId)
        .single();

      if (!event) {
        return error(res, 'Event not found', 'Target event missing', 404);
      }

      if (event.organizer_id !== req.user.id && req.user.role !== 'admin') {
        const { data: staffData } = await supabase
          .from('event_staff')
          .select('id')
          .eq('event_id', event.id)
          .eq('user_id', req.user.id)
          .maybeSingle();

        if (!staffData) {
          return error(res, 'Forbidden', 'You are not authorized to download the roster for this event', 403);
        }
      }

      const { data: tickets, error: ticketsError } = await supabase
        .from('tickets')
        .select('id, holder_name, status, qr_token, scanned_at, ticket_tiers!inner(name, event_id)')
        .eq('ticket_tiers.event_id', event.id);

      if (ticketsError) {
        return error(res, 'Roster query failed', ticketsError.message, 400);
      }

      const roster = (tickets || []).map((t: any) => {
        const tierObj = Array.isArray(t.ticket_tiers) ? t.ticket_tiers[0] : t.ticket_tiers;
        return {
          id: t.id,
          holder_name: t.holder_name || 'Guest',
          status: t.status || 'active',
          tier_name: tierObj?.name || 'General Admission',
          qr_token: t.qr_token || generatePermanentQRToken(t.id),
          scanned_at: t.scanned_at || null
        };
      });

      return success(res, {
        eventId: event.id,
        eventTitle: event.title,
        endDate: event.end_date,
        syncedAt: new Date().toISOString(),
        tickets: roster
      }, 'Offline roster downloaded successfully');
    } catch (err: any) {
      console.error('Get offline roster error:', err);
      return error(res, 'Server error downloading offline roster', err.message, 500);
    }
  },

  /**
   * Batch-syncs offline check-ins queued while the gate scanner had no connectivity.
   */
  syncOfflineScans: async (req: AuthRequest, res: Response) => {
    try {
      if (!req.user) {
        return error(res, 'Unauthorized', 'Session required', 401);
      }

      const { eventId, scans } = req.body as {
        eventId?: string;
        scans?: Array<{ token: string; scannedAt?: string }>;
      };

      if (!eventId || !Array.isArray(scans) || scans.length === 0) {
        return error(res, 'Validation error', 'eventId and a non-empty scans array are required', 400);
      }

      const isUuid = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(eventId);
      const { data: event } = await supabase
        .from('events')
        .select('id, organizer_id')
        .eq(isUuid ? 'id' : 'slug', eventId)
        .single();

      if (!event) {
        return error(res, 'Event not found', 'Target event missing', 404);
      }

      if (event.organizer_id !== req.user.id && req.user.role !== 'admin') {
        const { data: staffData } = await supabase
          .from('event_staff')
          .select('id')
          .eq('event_id', event.id)
          .eq('user_id', req.user.id)
          .maybeSingle();

        if (!staffData) {
          return error(res, 'Forbidden', 'You are not authorized to sync scans for this event', 403);
        }
      }

      let synced = 0;
      let alreadyUsed = 0;
      let invalid = 0;

      for (const item of scans) {
        const decoded = verifyQRToken(String(item?.token || ''));
        if (!decoded) {
          invalid++;
          continue;
        }

        const { data: ticket } = await supabase
          .from('tickets')
          .select('id, status, ticket_tiers!inner(event_id)')
          .eq('id', decoded.ticketId)
          .single() as any;

        if (!ticket || ticket.ticket_tiers?.event_id !== event.id) {
          invalid++;
          continue;
        }

        if (ticket.status === 'used') {
          alreadyUsed++;
          continue;
        }

        if (ticket.status !== 'active') {
          invalid++;
          continue;
        }

        const scanTimestamp = item.scannedAt && !isNaN(Date.parse(item.scannedAt))
          ? new Date(item.scannedAt).toISOString()
          : new Date().toISOString();

        const { error: updateErr } = await supabase
          .from('tickets')
          .update({ status: 'used', scanned_at: scanTimestamp })
          .eq('id', ticket.id);

        if (!updateErr) {
          synced++;
        } else {
          invalid++;
        }
      }

      return success(res, { synced, alreadyUsed, invalid }, 'Offline scans synced successfully');
    } catch (err: any) {
      console.error('Sync offline scans error:', err);
      return error(res, 'Server error syncing offline scans', err.message, 500);
    }
  }
};

