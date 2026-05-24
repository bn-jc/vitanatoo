import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/db";
import { getSession } from "@/lib/auth";
import { sanitizeObject } from "@/lib/sanitize";

const DEFAULT_CONFIG: Record<string, string> = {
  mpesa_number: "",
  emola_number: "",
  mkesh_number: "",
  mpesa_name: "Vitana RSVP",
  price_tier1: "50000",  // 500 MZN
  price_tier2: "90000",  // 900 MZN
  price_tier3: "150000", // 1500 MZN
  tier1_max_guests: "100",
  tier2_max_guests: "250",
  grace_period_hours: "24",
};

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
    const existingMap = new Map(existingRows.map(row => [row.key, row.value]));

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
    }

    return NextResponse.json({ success: true });
  } catch (error) {
    console.error("Config PUT error:", error);
    return NextResponse.json({ error: "Error" }, { status: 500 });
  }
}
