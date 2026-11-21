import { getViewer } from "@/lib/auth/session";
import { db } from "@/lib/data/store";

/** Minimal, dependency-free single-page PDF certificate. */
function pdf(lines: string[]) {
  const esc = (s: string) => s.replace(/[\\()]/g, (c) => `\\${c}`).replace(/[^\x20-\x7e]/g, "?");
  const content = [
    "0.02 0.29 0.57 rg 0 0 842 595 re f",
    "1 1 1 rg 30 30 782 535 re f",
    "0.91 0.64 0.24 RG 4 w 45 45 752 505 re S",
    "BT 0.03 0.1 0.19 rg /F1 30 Tf 160 430 Td (" + esc(lines[0]) + ") Tj ET",
    "BT /F1 16 Tf 0.3 0.36 0.45 rg 160 390 Td (" + esc(lines[1]) + ") Tj ET",
    "BT /F1 24 Tf 0.02 0.29 0.57 rg 160 330 Td (" + esc(lines[2]) + ") Tj ET",
    "BT /F1 14 Tf 0.3 0.36 0.45 rg 160 290 Td (" + esc(lines[3]) + ") Tj ET",
    "BT /F1 12 Tf 160 150 Td (" + esc(lines[4]) + ") Tj ET",
  ].join("\n");
  const objs = [
    "<< /Type /Catalog /Pages 2 0 R >>",
    "<< /Type /Pages /Kids [3 0 R] /Count 1 >>",
    "<< /Type /Page /Parent 2 0 R /MediaBox [0 0 842 595] /Resources << /Font << /F1 5 0 R >> >> /Contents 4 0 R >>",
    `<< /Length ${content.length} >>\nstream\n${content}\nendstream`,
    "<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica-Bold >>",
  ];
  let out = "%PDF-1.4\n";
  const offsets: number[] = [];
  objs.forEach((o, i) => { offsets.push(out.length); out += `${i + 1} 0 obj\n${o}\nendobj\n`; });
  const xref = out.length;
  out += `xref\n0 ${objs.length + 1}\n0000000000 65535 f \n${offsets.map((o) => `${String(o).padStart(10, "0")} 00000 n \n`).join("")}`;
  out += `trailer\n<< /Size ${objs.length + 1} /Root 1 0 R >>\nstartxref\n${xref}\n%%EOF`;
  return out;
}

export async function GET(_: Request, { params }: { params: Promise<{ serial: string }> }) {
  const { serial } = await params;
  const v = await getViewer();
  const d = db();
  const e = d.enrolments.find((x) => x.certificateSerial === serial);
  if (!v || !e || (e.userId !== v.user.id && !v.isStaff)) return new Response("Not found", { status: 404 });
  const user = d.users.find((u) => u.id === e.userId);
  const company = d.companies.find((c) => c.id === user?.companyId);
  const body = pdf([
    "ATA Export Readiness Certificate",
    "Africa Trade Accelerator - American Liaison in Africa",
    company?.legalName ?? user?.fullName ?? "",
    `Completed all ATA Academy modules. Serial ${serial}`,
    `Issued ${new Date().toISOString().slice(0, 10)} - Douala, Cameroon - verify at /academy#certified`,
  ]);
  return new Response(body, { headers: { "Content-Type": "application/pdf", "Content-Disposition": `attachment; filename="${serial}.pdf"` } });
}
