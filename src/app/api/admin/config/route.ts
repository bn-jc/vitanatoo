import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/db";
import { getSession } from "@/lib/auth";
import { sanitizeObject } from "@/lib/sanitize";
import { DEFAULT_CONFIG } from "@/lib/config-defaults";
import { notifyAdmins } from "@/lib/email";

// GET /api/admin/config — return full config (admin/accounting) or payment-relevant subset (public)
export async function GET(req: NextRequest) {
  const session = await getSession();
  const isAuthorized = session?.user?.role === "ADMIN" || session?.user?.role === "ACCOUNTING";

  try {
    const rows = await prisma.platformConfig.findMany();
    const dbConfig: Record<string, string> = {};
    for (const row of rows) dbConfig[row.key] = row.value;

    // Merge defaults with DB values
    const config = { ...DEFAULT_CONFIG, ...dbConfig };

    // Non-authorized only get payment-display fields
    if (!isAuthorized) {
      return NextResponse.json({
        mpesa_number: config.mpesa_number,
        emola_number: config.emola_number,
        mkesh_number: config.mkesh_number,
        mpesa_name: config.mpesa_name,
        price_tier1: config.price_tier1,
        price_tier2: config.price_tier2,
        price_tier3: config.price_tier3,
        tier1_max_guests: config.tier1_max_guests,
        tier2_max_guests: config.tier2_max_guests,
        grace_period_hours: config.grace_period_hours,
      });
    }

    return NextResponse.json(config);
  } catch (error) {
    console.error("Config GET error:", error);
    return NextResponse.json({ error: "Error" }, { status: 500 });
  }
}

// PUT /api/admin/config — update config (admin/accounting)
export async function PUT(req: NextRequest) {
  const session = await getSession();
  if (!session || (session.user.role !== "ADMIN" && session.user.role !== "ACCOUNTING")) {
    return NextResponse.json({ error: "Forbidden" }, { status: 403 });
  }

  try {
    const rawData = await req.json();
    const data = sanitizeObject(rawData) as Record<string, string>;

    // Only allow known keys
    const allowedKeys = Object.keys(DEFAULT_CONFIG);
    const updates = Object.entries(data).filter(([k]) => allowedKeys.includes(k));

    // Fetch existing settings to create a precise changelog
    const existingRows = await prisma.platformConfig.findMany();
    const existingMap = new Map(existingRows.map((row: any) => [row.key, row.value]));

    const auditLogsToCreate: any[] = [];
    const updatesToPerform: any[] = [];

    for (const [key, value] of updates) {
      const stringValue = String(value);
      const currentValue = existingMap.get(key) ?? DEFAULT_CONFIG[key] ?? null;

      // Only perform updates and log changes if the value actually changed
      if (currentValue !== stringValue) {
        updatesToPerform.push(
          prisma.platformConfig.upsert({
            where: { key },
            update: { value: stringValue },
            create: { key, value: stringValue }
          })
        );

        auditLogsToCreate.push({
          userPhone: session.user.phone,
          userName: session.user.name ?? "N/A",
          key,
          oldValue: currentValue,
          newValue: stringValue
        });
      }
    }

    if (updatesToPerform.length > 0) {
      // 1. Perform database configurations updates
      await Promise.all(updatesToPerform);

      // 2. Create the audit logs
      await prisma.configAuditLog.createMany({
        data: auditLogsToCreate
      });

      // 3. Notify administrators asynchronously about settings changes
      const changesHtml = auditLogsToCreate.map(log => {
        const keyMap: Record<string, string> = {
          mpesa_number: "Número M-Pesa",
          emola_number: "Número e-Mola",
          mkesh_number: "Número mKesh",
          mpesa_name: "Titular de Pagamento",
          price_tier1: "Preço Plano Básico",
          price_tier2: "Preço Plano Standard",
          price_tier3: "Preço Plano Premium",
          tier1_max_guests: "Máx Convidados Básico",
          tier2_max_guests: "Máx Convidados Standard",
          grace_period_hours: "Horas Período de Graça",
          support_email: "Email de Suporte",
          support_msisdn: "Telefone de Suporte",
          admin_notify_emails: "Emails para Alertas"
        };
        const friendlyKey = keyMap[log.key] || log.key;
        const formatVal = (k: string, val: string | null) => {
          if (val === null) return "Vazio";
          if (k.startsWith("price_")) return `${(parseInt(val) / 100).toFixed(2)} MZN`;
          return val;
        };
        return `
          <div style="border-bottom: 1px solid #f3f4f6; padding: 0.75rem 0; text-align: left;">
            <strong style="color: #be123c;">${friendlyKey}</strong><br>
            <span style="font-size: 0.85rem; color: #6b7280;">De: <span style="text-decoration: line-through;">${formatVal(log.key, log.oldValue)}</span> &rarr; Para: <strong>${formatVal(log.key, log.newValue)}</strong></span>
          </div>
        `;
      }).join("");

      notifyAdmins(
        "Configurações Alteradas 🛠️",
        `
          <p>As configurações da plataforma foram modificadas por <strong>${session.user.name ?? "N/A"}</strong> (${session.user.phone}).</p>
          <div style="background-color: #f9fafb; border: 1px solid #e5e7eb; border-radius: 8px; padding: 1rem; margin: 1.5rem 0;">
            ${changesHtml}
          </div>
          <a href="https://vitana.rsvp/dashboard/admin" class="btn">Revisar no Painel</a>
        `
      ).catch(e => console.error("Failed to dispatch config audit email notification:", e));
    }

    return NextResponse.json({ success: true });
  } catch (error) {
    console.error("Config PUT error:", error);
    return NextResponse.json({ error: "Error" }, { status: 500 });
  }
}
