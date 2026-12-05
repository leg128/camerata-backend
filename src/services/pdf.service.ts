import PDFDocument from "pdfkit";
import QRCode from "qrcode";
import fs from "fs";
import path from "path";
import { imageSize } from "image-size";
import { storage } from "../lib/storage";

async function loadEventImage(imageUrl: string): Promise<Buffer | null> {
  try {
    if (imageUrl.startsWith("/files/")) {
      let key = imageUrl.replace("/files/", "");
      try { key = decodeURIComponent(key); } catch {}
      return await storage.read(key);
    }
    if (imageUrl.startsWith("http")) return Buffer.from(await (await fetch(imageUrl)).arrayBuffer());
    return fs.readFileSync(path.resolve(imageUrl));
  } catch {
    return null;
  }
}

export async function generateSalePdf(sale: any): Promise<Buffer> {
  const doc = new PDFDocument({ size: "A4", margin: 40 });
  const chunks: Buffer[] = [];
  doc.on("data", (c) => chunks.push(c));

  const event = sale.event || {};
  const image = event.imageUrl ? await loadEventImage(event.imageUrl) : null;
  const hasTemplate = !!image && event.templateQrX != null && event.templateQrY != null && event.templateQrSize != null;

  // ── Cabecera institucional (fondo blanco) ─────────────────────────────
  const logoPath = path.resolve("assets/logo.png");
  if (fs.existsSync(logoPath)) {
    try { doc.image(logoPath, 40, 28, { height: 44 }); } catch {}
  }
  doc.fontSize(18).fillColor("#0f172a").text("Camerata Stradivari", 160, 32);
  doc.fontSize(9).fillColor("#64748b").text("Fundación Cultural", 160, 57);
  doc.moveTo(40, 86).lineTo(555, 86).stroke("#cbd5e1");

  // ── Datos del evento y comprador ──────────────────────────────────────
  let y = 102;
  doc.fontSize(14).fillColor("#0f172a").text(event.name || "", 40, y, { width: 515 });
  y += 21;
  doc.fontSize(10).fillColor("#334155");
  doc.text(`Comprador: ${sale.buyerName}`, 40, y, { width: 515 }); y += 15;
  const date = event.eventDate ? new Date(event.eventDate).toLocaleString("es-AR") : "";
  doc.text(`Fecha: ${date}`, 40, y, { width: 515 }); y += 15;
  doc.text(`Precio referencia: $${event.price}`, 40, y, { width: 515 }); y += 15;
  if (sale.buyerDni) { doc.text(`DNI: ${sale.buyerDni}`, 40, y); y += 15; }
  doc.text(`Vendedor: ${sale.seller?.name || ""}  ·  Venta Nº ${sale.id.slice(0, 8)}`, 40, y, { width: 515 }); y += 15;

  // ── Entradas: una debajo de otra ──────────────────────────────────────
  let ty = y + 14;
  let dim: any = null;
  if (image) {
    try { dim = imageSize(image); } catch { dim = null; }
  }

  for (let i = 0; i < sale.tickets.length; i++) {
    const t = sale.tickets[i];
    let blockH = 133;
    if (hasTemplate && dim) {
      const scale = Math.min(515 / dim.width, 160 / dim.height);
      blockH = dim.height * scale + 16;
    }
    if (ty + blockH > 795) { doc.addPage(); ty = 45; }

    if (hasTemplate && dim && image) {
      // La imagen del evento se repite para cada entrada
      const scale = Math.min(515 / dim.width, 160 / dim.height);
      const w = dim.width * scale;
      const h = dim.height * scale;
      const x = 40 + (515 - w) / 2;
      doc.image(image, x, ty, { width: w, height: h });

      // QR dentro del cuadrado gris de la plantilla
      const qrBuf = await QRCode.toBuffer(`${t.code}.${t.signature}`, { width: 400, margin: 0 });
      const size = Number(event.templateQrSize) * scale;
      doc.image(qrBuf, x + Number(event.templateQrX) * scale, ty + Number(event.templateQrY) * scale, { width: size, height: size });

      doc.fontSize(8).fillColor("#64748b").text(
        `${sale.buyerName}  ·  Entrada ${i + 1}/${sale.tickets.length}  ·  Nº ${t.id.slice(0, 8)}`,
        40, ty + h + 2, { width: 515 }
      );
      ty += blockH + 4;
    } else {
      // Sin plantilla: bloque institucional gris con QR
      doc.roundedRect(40, ty, 515, 133, 8).fillAndStroke("#f8fafc", "#e2e8f0");
      doc.fontSize(9).fillColor("#0f172a").text(`ENTRADA ${i + 1} DE ${sale.tickets.length}`, 55, ty + 10);
      const qrBuf = await QRCode.toBuffer(`${t.code}.${t.signature}`, { width: 260, margin: 1 });
      doc.image(qrBuf, 55, ty + 24, { width: 105, height: 105 });
      doc.fontSize(11).fillColor("#0f172a").text(sale.buyerName, 175, ty + 28, { width: 365 });
      doc.fontSize(9).fillColor("#334155").text(event.name || "", 175, ty + 46, { width: 365 });
      doc.text(`Nº ${t.id.slice(0, 8)}`, 175, ty + 62, { width: 365 });
      doc.fontSize(8).fillColor("#64748b").text("Presentar este código en la puerta", 175, ty + 80, { width: 365 });
      ty += 145;
    }
  }

  doc.end();
  return new Promise((resolve) => {
    doc.on("end", () => resolve(Buffer.concat(chunks)));
  });
}
