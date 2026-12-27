/** El mensaje que arma la app, compuesto por el nodemailer REAL (transporte JSON: sin red). Guarda las subidas de versión de nodemailer. */
import nodemailer from 'nodemailer';
import { describe, expect, it } from 'vitest';

async function componer(opts: Record<string, unknown>) {
  const t = nodemailer.createTransport({ jsonTransport: true });
  const info = await t.sendMail(opts);
  return JSON.parse(String((info as { message: string }).message)) as { from: { address: string; name: string }; to: { address: string; name: string }[]; replyTo?: { address: string }[]; subject: string; text: string; html: string; headers: Record<string, string> };
}
const base = { subject: 'Recuperación de contraseña — Konekto', text: 'Hola. Usa este enlace.', html: '<p>Hola</p>', headers: { 'Auto-Submitted': 'auto-generated', 'X-Auto-Response-Suppress': 'All' } };

describe('nodemailer real con el mensaje de la app', () => {
  it('remitente con nombre, destinatario, replyTo, asunto con tildes y cabeceras propias', async () => {
    const m = await componer({ ...base, from: 'Konekto <no-reply@konekto.site>', to: 'ana.perez+tms@correo.com.co', replyTo: 'soporte@konekto.site' });
    expect(m.from).toMatchObject({ address: 'no-reply@konekto.site', name: 'Konekto' });
    expect(m.to).toHaveLength(1); expect(m.to[0]!.address).toBe('ana.perez+tms@correo.com.co');
    expect(m.replyTo![0]!.address).toBe('soporte@konekto.site');
    expect(m.subject).toBe('Recuperación de contraseña — Konekto');
    expect(m.headers['Auto-Submitted']).toBe('auto-generated');
  });

  it('remitente sin nombre (SMTP_FROM = usuario) también compone', async () => {
    const m = await componer({ ...base, from: 'no-reply@konekto.site', to: 'ana@correo.com' });
    expect(m.from.address).toBe('no-reply@konekto.site');
  });

  it('una dirección mal formada NO se repara en silencio: o falla o no llega a otra persona', async () => {
    // Dos direcciones en una: nunca debe entregarse a ambas como si fuera una sola válida.
    let destinos: string[] = [];
    try { destinos = (await componer({ ...base, from: 'no-reply@konekto.site', to: 'ana@correo.com <otra@dominio.com>' })).to.map((x) => x.address); } catch { destinos = []; }
    expect(destinos.filter((d) => d === 'otra@dominio.com').length + destinos.filter((d) => d === 'ana@correo.com').length).toBeLessThanOrEqual(1);
  });
});
