import { Request, Response } from "express";
import { prisma } from "../lib/prisma";
import { AuthRequest } from "../middleware/auth";

export async function metricsHandler(_req: AuthRequest, res: Response) {
  const [sales, tickets, used, proofs] = await Promise.all([
    prisma.sale.count(),
    prisma.ticket.count(),
    prisma.ticket.count({ where: { status: "USADO" } }),
    prisma.sale.count({ where: { transferProofUrl: { not: null } } }),
  ]);
  const revenueAgg = await prisma.sale.aggregate({ _sum: { quantity: true } });
  // revenue = sum price * quantity per sale
  const salesWithEvent = await prisma.sale.findMany({ include: { event: true } });
  const totalRevenue = salesWithEvent.reduce((acc, s) => acc + Number(s.event.price) * s.quantity, 0);

  const events = await prisma.event.findMany({ include: { tickets: true, sales: true } });
  const byEvent = events.map((e) => ({
    id: e.id,
    name: e.name,
    eventDate: e.eventDate,
    price: e.price,
    sold: e.tickets.length,
    used: e.tickets.filter((t) => t.status === "USADO").length,
    pending: e.tickets.filter((t) => t.status === "VALIDO").length,
    revenue: e.sales.reduce((a, s) => a + Number(e.price) * s.quantity, 0),
  }));

  res.json({
    totalRevenue,
    ticketsSold: tickets,
    ticketsUsed: used,
    ticketsPending: tickets - used,
    salesCount: sales,
    proofCount: proofs,
    byEvent,
  });
}