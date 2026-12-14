import { NextResponse } from "next/server";
import { getAuthenticatedUser, getSupabaseAdmin, getUserRole } from "@/lib/supabase-server";

export const dynamic = "force-dynamic";

const OPERATOR_ROLES = new Set([
  "operator_les",
  "super_admin",
  "admin",
  "tu",
  "pengurus_nia",
  "guru_les",
]);

function isMissingTableError(error: any): boolean {
  if (!error) return false;
  const code = String(error.code || "");
  const msg = String(error.message || "").toLowerCase();
  return (
    code === "42P01" ||
    code === "PGRST205" ||
    msg.includes("tutor_clinic_messages") &&
      (msg.includes("does not exist") ||
        msg.includes("not find") ||
        msg.includes("schema cache"))
  );
}

async function verifyChatAccess(
  supabaseAdmin: NonNullable<ReturnType<typeof getSupabaseAdmin>>,
  clinicId: string,
  userId: string,
  userRole: string,
  mode: "read" | "write"
) {
  const { data: clinic, error: cErr } = await supabaseAdmin
    .from("tutor_clinics")
    .select("id, student_id, tutor_id, is_public")
    .eq("id", clinicId)
    .maybeSingle();

  if (cErr || !clinic) {
    return { allowed: false, status: 404, error: "Sesi Klinik Tutor tidak ditemukan." };
  }

  let senderRole = "student";
  let isMember = false;

  if (clinic.tutor_id === userId) {
    senderRole = "tutor";
    isMember = true;
  } else if (clinic.student_id === userId) {
    senderRole = "student";
    isMember = true;
  } else if (OPERATOR_ROLES.has(userRole)) {
    senderRole = "operator_les";
    isMember = true;
  } else {
    const { data: part } = await supabaseAdmin
      .from("tutor_clinic_participants")
      .select("id")
      .eq("clinic_id", clinicId)
      .eq("student_id", userId)
      .maybeSingle();
    if (part) {
      senderRole = "student";
      isMember = true;
    }
  }

  if (isMember) {
    return { allowed: true, clinic, senderRole, isMember: true };
  }

  if (mode === "read" && clinic.is_public) {
    return { allowed: true, clinic, senderRole: "student", isMember: false };
  }

  return {
    allowed: false,
    status: 403,
    error: "Anda tidak memiliki akses ke ruang chat klinik ini.",
  };
}

export async function GET(request: Request) {
  try {
    const user = await getAuthenticatedUser(request);
    if (!user) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    const clinicId = new URL(request.url).searchParams.get("clinicId");
    if (!clinicId) {
      return NextResponse.json({ error: "Parameter clinicId wajib diisi" }, { status: 400 });
    }

    const supabaseAdmin = getSupabaseAdmin();
    if (!supabaseAdmin) {
      return NextResponse.json({ error: "Server configuration error" }, { status: 500 });
    }

    const userRole = (await getUserRole(user.id)) || "";
    const access = await verifyChatAccess(supabaseAdmin, clinicId, user.id, userRole, "read");
    if (!access.allowed) {
      return NextResponse.json({ error: access.error }, { status: access.status });
    }

    const { data: rawMessages, error: msgErr } = await supabaseAdmin
      .from("tutor_clinic_messages")
      .select("id, clinic_id, sender_id, sender_role, message, created_at")
      .eq("clinic_id", clinicId)
      .order("created_at", { ascending: true })
      .limit(300);

    if (msgErr) {
      if (isMissingTableError(msgErr)) {
        return NextResponse.json({ messages: [], needsMigration: true });
      }
      throw msgErr;
    }

    const rows = rawMessages || [];
    const senderIds = Array.from(
      new Set(rows.map((m: any) => m.sender_id).filter(Boolean))
    ) as string[];

    const profileMap = new Map<string, any>();
    if (senderIds.length > 0) {
      const { data: profs } = await supabaseAdmin
        .from("profiles")
        .select("id, full_name, avatar_url, role")
        .in("id", senderIds);
      (profs || []).forEach((p: any) => profileMap.set(p.id, p));
    }

    const messages = rows.map((m: any) => ({
      ...m,
      sender: profileMap.get(m.sender_id) || null,
    }));

    return NextResponse.json({ messages, needsMigration: false });
  } catch (err: any) {
    return NextResponse.json(
      { error: err.message || "Internal Server Error" },
      { status: 500 }
    );
  }
}

export async function POST(request: Request) {
  try {
    const user = await getAuthenticatedUser(request);
    if (!user) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    const body = await request.json().catch(() => ({}));
    const clinicId = typeof body.clinicId === "string" ? body.clinicId.trim() : "";
    const rawMessage = typeof body.message === "string" ? body.message.trim() : "";

    if (!clinicId || !rawMessage) {
      return NextResponse.json(
        { error: "clinicId dan pesan tidak boleh kosong" },
        { status: 400 }
      );
    }

    if (rawMessage.length > 2000) {
      return NextResponse.json(
        { error: "Pesan terlalu panjang (maksimal 2000 karakter)" },
        { status: 400 }
      );
    }

    const supabaseAdmin = getSupabaseAdmin();
    if (!supabaseAdmin) {
      return NextResponse.json({ error: "Server configuration error" }, { status: 500 });
    }

    const userRole = (await getUserRole(user.id)) || "";
    const access = await verifyChatAccess(supabaseAdmin, clinicId, user.id, userRole, "write");
    if (!access.allowed) {
      return NextResponse.json({ error: access.error }, { status: access.status });
    }

    const { data: inserted, error: insErr } = await supabaseAdmin
      .from("tutor_clinic_messages")
      .insert({
        clinic_id: clinicId,
        sender_id: user.id,
        sender_role: access.senderRole,
        message: rawMessage,
      })
      .select("id, clinic_id, sender_id, sender_role, message, created_at")
      .single();

    if (insErr) {
      if (isMissingTableError(insErr)) {
        return NextResponse.json(
          {
            error:
              "Tabel chat klinik belum dimigrasi. Jalankan clinic-and-nto-enhancements.sql di Supabase SQL Editor.",
            needsMigration: true,
          },
          { status: 503 }
        );
      }
      throw insErr;
    }

    const { data: senderProfile } = await supabaseAdmin
      .from("profiles")
      .select("id, full_name, avatar_url, role")
      .eq("id", user.id)
      .maybeSingle();

    return NextResponse.json({
      message: {
        ...inserted,
        sender: senderProfile || null,
      },
    });
  } catch (err: any) {
    return NextResponse.json(
      { error: err.message || "Internal Server Error" },
      { status: 500 }
    );
  }
}
