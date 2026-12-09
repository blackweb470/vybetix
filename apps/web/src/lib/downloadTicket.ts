'use client';

import { BuyerTicket } from '../types';
import { formatDate } from './utils';

/**
 * Generates and downloads a clean, minimalist, high-contrast PNG gate pass
 * directly from a BuyerTicket (works offline, no network round-trip required).
 */
export async function downloadTicketPassPng(ticket: BuyerTicket, qrSvgElement?: SVGSVGElement | null) {
  const W = 480;
  const H = 740;
  const canvas = document.createElement('canvas');
  canvas.width = W * 2;
  canvas.height = H * 2;
  const ctx = canvas.getContext('2d');
  if (!ctx) return;
  ctx.scale(2, 2);

  const event = ticket.ticket_tiers?.events;
  const eventTitle = (event?.title || 'VYBETIX EVENT').toUpperCase();
  const tierName = (ticket.ticket_tiers?.name || 'GENERAL ADMISSION').toUpperCase();
  const venue = event?.venue || 'Venue confirmed';
  const dateStr = event?.event_date ? formatDate(event.event_date) : 'Date TBD';
  const passRef = `#${ticket.id.slice(0, 8).toUpperCase()}`;

  // Background
  ctx.fillStyle = '#242222';
  ctx.fillRect(0, 0, W, H);

  // Card surface
  const pad = 24;
  const cardW = W - pad * 2;
  const cardH = H - pad * 2;
  ctx.fillStyle = '#fff9ed';
  ctx.beginPath();
  ctx.roundRect(pad, pad, cardW, cardH, 18);
  ctx.fill();

  // Top Lime accent header
  ctx.save();
  ctx.beginPath();
  ctx.roundRect(pad, pad, cardW, cardH, 18);
  ctx.clip();

  ctx.fillStyle = '#d7ef00';
  ctx.fillRect(pad, pad, cardW, 56);

  ctx.fillStyle = '#23251d';
  ctx.font = 'bold 20px Arial, sans-serif';
  ctx.fillText('vybetix', pad + 24, pad + 35);

  ctx.font = 'bold 11px monospace';
  ctx.textAlign = 'right';
  ctx.fillText(tierName.slice(0, 22), pad + cardW - 24, pad + 33);
  ctx.textAlign = 'left';

  // Event Title
  ctx.fillStyle = '#23251d';
  ctx.font = 'bold 26px Arial, sans-serif';
  const words = eventTitle.split(' ');
  let line = '';
  let y = pad + 98;
  for (let i = 0; i < words.length; i++) {
    const test = line ? `${line} ${words[i]}` : words[i];
    if (ctx.measureText(test).width > cardW - 48 && line) {
      ctx.fillText(line, pad + 24, y);
      line = words[i];
      y += 30;
      if (y > pad + 150) break;
    } else {
      line = test;
    }
  }
  if (line) ctx.fillText(line, pad + 24, y);

  // Date & Venue
  ctx.fillStyle = '#59594e';
  ctx.font = '13px Arial, sans-serif';
  ctx.fillText(`${dateStr}  ·  ${venue}`.slice(0, 52), pad + 24, y + 26);

  // Divider
  const divY = y + 48;
  ctx.strokeStyle = 'rgba(36, 38, 30, 0.2)';
  ctx.setLineDash([5, 5]);
  ctx.beginPath();
  ctx.moveTo(pad + 24, divY);
  ctx.lineTo(pad + cardW - 24, divY);
  ctx.stroke();
  ctx.setLineDash([]);

  // QR Box
  const qrSize = 236;
  const qrX = (W - qrSize) / 2;
  const qrY = divY + 26;
  ctx.fillStyle = '#ffffff';
  ctx.strokeStyle = 'rgba(36, 38, 30, 0.15)';
  ctx.lineWidth = 1.5;
  ctx.beginPath();
  ctx.roundRect(qrX - 16, qrY - 16, qrSize + 32, qrSize + 32, 14);
  ctx.fill();
  ctx.stroke();

  if (qrSvgElement) {
    try {
      const svgData = new XMLSerializer().serializeToString(qrSvgElement);
      const svgBlob = new Blob([svgData], { type: 'image/svg+xml;charset=utf-8' });
      const svgUrl = URL.createObjectURL(svgBlob);
      await new Promise<void>((resolve) => {
        const img = new Image();
        img.onload = () => {
          ctx.drawImage(img, qrX, qrY, qrSize, qrSize);
          URL.revokeObjectURL(svgUrl);
          resolve();
        };
        img.onerror = () => {
          URL.revokeObjectURL(svgUrl);
          resolve();
        };
        img.src = svgUrl;
      });
    } catch {
      // ignore QR draw error
    }
  }

  // Attendee & Ref footer box
  const infoY = qrY + qrSize + 44;
  ctx.fillStyle = '#f5f0e6';
  ctx.beginPath();
  ctx.roundRect(pad + 24, infoY, cardW - 48, 72, 12);
  ctx.fill();

  ctx.fillStyle = '#59594e';
  ctx.font = 'bold 10px monospace';
  ctx.fillText('ATTENDEE', pad + 40, infoY + 24);
  ctx.textAlign = 'right';
  ctx.fillText('PASS REF', pad + cardW - 40, infoY + 24);

  ctx.textAlign = 'left';
  ctx.fillStyle = '#23251d';
  ctx.font = 'bold 15px Arial, sans-serif';
  ctx.fillText((ticket.holder_name || 'GUEST').toUpperCase().slice(0, 22), pad + 40, infoY + 50);
  ctx.textAlign = 'right';
  ctx.font = 'bold 14px monospace';
  ctx.fillText(passRef, pad + cardW - 40, infoY + 50);

  // Bottom verification label
  ctx.textAlign = 'center';
  ctx.fillStyle = '#1d3013';
  ctx.font = 'bold 10px monospace';
  ctx.fillText('VERIFIED VYBETIX GATE PASS · SCAN AT ENTRY', W / 2, pad + cardH - 22);

  ctx.restore();

  const dataUrl = canvas.toDataURL('image/png');
  const link = document.createElement('a');
  link.download = `vybetix-ticket-${ticket.id.slice(0, 8)}.png`;
  link.href = dataUrl;
  link.click();
}
