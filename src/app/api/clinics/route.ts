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

const ACTIVE_CLINIC_STATUSES = new Set(["pending", "approved"]);

async function fetchClinicsWithFallback(supabaseAdmin: NonNullable<ReturnType<typeof getSupabaseAdmin>>) {
  // Attempt 1: Full join including tutor.is_nto_available & branch
  const res1 = await supabaseAdmin
    .from("tutor_clinics")
    .select(
      `
      *,
      tutor:profiles!tutor_clinics_tutor_id_fkey(id, full_name, avatar_url, is_nto_available),
      student:profiles!tutor_clinics_student_id_fkey(id, full_name, avatar_url),
      branch:nia_branches(id, name)
    `
    )
    .order("schedule_date", { ascending: true })
    .order("schedule_time", { ascending: true });

  if (!res1.error) return res1.data || [];

  // Attempt 2: Join without is_nto_available (in case column not yet migrated)
  const res2 = await supabaseAdmin
    .from("tutor_clinics")
    .select(
      `
      *,
      tutor:profiles!tutor_clinics_tutor_id_fkey(id, full_name, avatar_url),
      student:profiles!tutor_clinics_student_id_fkey(id, full_name, avatar_url),
      branch:nia_branches(id, name)
    `
    )
    .order("schedule_date", { ascending: true })
    .order("schedule_time", { ascending: true });

  if (!res2.error) return res2.data || [];

  // Attempt 3: Plain select * and manually hydrate profiles + branches
  const res3 = await supabaseAdmin
    .from("tutor_clinics")
    .select("*")
    .order("schedule_date", { ascending: true })
    .order("schedule_time", { ascending: true });

  if (res3.error) throw res3.error;

  const rawClinics = res3.data || [];
  const profileIds = Array.from(
    new Set(
      rawClinics
        .flatMap((c: any) => [c.tutor_id, c.student_id])
        .filter((v: any): v is string => typeof v === "string" && v.length > 0)
    )
  );
  const branchIds = Array.from(
    new Set(
      rawClinics
        .map((c: any) => c.branch_id)
        .filter((v: any): v is string => typeof v === "string" && v.length > 0)
    )
  );

  const profileMap = new Map<string, any>();
  if (profileIds.length > 0) {
    const { data: profs } = await supabaseAdmin
      .from("profiles")
      .select("id, full_name, avatar_url")
      .in("id", profileIds);
    (profs || []).forEach((p: any) => profileMap.set(p.id, p));
  }

  const branchMap = new Map<string, any>();
  if (branchIds.length > 0) {
    const { data: branches } = await supabaseAdmin
      .from("nia_branches")
      .select("id, name")
      .in("id", branchIds);
    (branches || []).forEach((b: any) => branchMap.set(b.id, b));
  }

  return rawClinics.map((c: any) => ({
    ...c,
    tutor: c.tutor_id ? profileMap.get(c.tutor_id) || null : null,
    student: c.student_id ? profileMap.get(c.student_id) || null : null,
    branch: c.branch_id ? branchMap.get(c.branch_id) || null : null,
  }));
}

export async function GET(request: Request) {
  try {
    const user = await getAuthenticatedUser(request);
    if (!user) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    const supabaseAdmin = getSupabaseAdmin();
    if (!supabaseAdmin) {
      return NextResponse.json({ error: "Server configuration error" }, { status: 500 });
    }

    const role = (await getUserRole(user.id)) || "";
    const allClinics = await fetchClinicsWithFallback(supabaseAdmin);

    // Fetch participants cleanly (graceful if table not migrated yet)
    let allParticipants: any[] = [];
    const { data: partData, error: partErr } = await supabaseAdmin
      .from("tutor_clinic_participants")
      .select(
        "id, clinic_id, student_id, rating, created_at, student:profiles!tutor_clinic_participants_student_id_fkey(id, full_name, avatar_url)"
      );

    if (!partErr && partData) {
      allParticipants = partData;
    } else if (partErr) {
      // Fallback plain select without FK hint
      const { data: plainParts } = await supabaseAdmin
        .from("tutor_clinic_participants")
        .select("id, clinic_id, student_id, rating, created_at");
      if (plainParts) allParticipants = plainParts;
    }

    const participatedClinicIds = new Set<string>(
      allParticipants
        .filter((p) => p.student_id === user.id)
        .map((p) => p.clinic_id)
    );

    let scopedClinics: any[];
    if (OPERATOR_ROLES.has(role)) {
      scopedClinics = allClinics;
    } else if (role === "tutor") {
      scopedClinics = allClinics.filter((c: any) => c.tutor_id === user.id);
    } else {
      scopedClinics = allClinics.filter(
        (c: any) =>
          c.student_id === user.id ||
          Boolean(c.is_public) ||
          participatedClinicIds.has(c.id)
      );
    }

    const clinicIdParam = new URL(request.url).searchParams.get("id");

    const allowedClinicIds = new Set(scopedClinics.map((c: any) => c.id));
    const participantsByClinic: Record<string, any[]> = {};
    allParticipants.forEach((p: any) => {
      if (!allowedClinicIds.has(p.clinic_id)) return;
      if (!participantsByClinic[p.clinic_id]) participantsByClinic[p.clinic_id] = [];
      participantsByClinic[p.clinic_id].push(p);
    });

    if (clinicIdParam) {
      const targetClinic = scopedClinics.find((c: any) => c.id === clinicIdParam) || null;
      if (!targetClinic) {
        return NextResponse.json(
          { error: "Klinik tidak ditemukan atau Anda tidak memiliki akses." },
          { status: 404 }
        );
      }
      return NextResponse.json({
        clinic: targetClinic,
        participants: participantsByClinic[targetClinic.id] || [],
        clinics: scopedClinics,
        participantsByClinic,
      });
    }

    return NextResponse.json({
      clinics: scopedClinics,
      participantsByClinic,
    });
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

    const supabaseAdmin = getSupabaseAdmin();
    if (!supabaseAdmin) {
      return NextResponse.json({ error: "Server configuration error" }, { status: 500 });
    }

    const role = (await getUserRole(user.id)) || "";
    const body = await request.json();
    const { action } = body || {};

    if (action === "create") {
      const payload = { ...(body.payload || {}) };
      if (OPERATOR_ROLES.has(role)) {
        payload.created_by_role = payload.created_by_role || "operator_les";
        payload.status = payload.status || "approved";
      } else {
        payload.student_id = user.id;
        payload.created_by_role = "student";
        payload.status = "pending";
      }

      const { data, error } = await supabaseAdmin
        .from("tutor_clinics")
        .insert(payload)
        .select()
        .single();

      if (error) {
        return NextResponse.json({ error: error.message }, { status: 400 });
      }
      return NextResponse.json({ clinic: data });
    }

    if (action === "join") {
      const clinicId = body.clinicId as string;
      if (!clinicId) {
        return NextResponse.json({ error: "clinicId wajib diisi" }, { status: 400 });
      }

      const { data: clinic, error: cErr } = await supabaseAdmin
        .from("tutor_clinics")
        .select("id, student_id, is_public, status, max_participants")
        .eq("id", clinicId)
        .maybeSingle();

      if (cErr || !clinic) {
        return NextResponse.json({ error: "Klinik tidak ditemukan" }, { status: 404 });
      }
      if (!clinic.is_public || !ACTIVE_CLINIC_STATUSES.has(clinic.status)) {
        return NextResponse.json(
          { error: "Klinik ini tidak terbuka untuk pendaftaran publik" },
          { status: 400 }
        );
      }

      const { data: existingParts } = await supabaseAdmin
        .from("tutor_clinic_participants")
        .select("student_id")
        .eq("clinic_id", clinicId);

      const uniqueStudents = new Set<string>();
      if (clinic.student_id) uniqueStudents.add(clinic.student_id);
      (existingParts || []).forEach((p: any) => uniqueStudents.add(p.student_id));

      if (uniqueStudents.has(user.id)) {
        return NextResponse.json({ ok: true, alreadyJoined: true });
      }
      if (uniqueStudents.size >= (clinic.max_participants || 5)) {
        return NextResponse.json({ error: "Kuota peserta klinik sudah penuh" }, { status: 400 });
      }

      const { error: insErr } = await supabaseAdmin
        .from("tutor_clinic_participants")
        .insert({ clinic_id: clinicId, student_id: user.id });

      if (insErr) {
        return NextResponse.json({ error: insErr.message }, { status: 400 });
      }
      return NextResponse.json({ ok: true });
    }

    if (action === "leave") {
      const clinicId = body.clinicId as string;
      const { error: delErr } = await supabaseAdmin
        .from("tutor_clinic_participants")
        .delete()
        .eq("clinic_id", clinicId)
        .eq("student_id", user.id);

      if (delErr) {
        return NextResponse.json({ error: delErr.message }, { status: 400 });
      }
      return NextResponse.json({ ok: true });
    }

    if (action === "update_clinic") {
      const clinicId = body.clinicId as string;
      const updates = { ...(body.updates || {}) };
      if (!clinicId) {
        return NextResponse.json({ error: "clinicId wajib diisi" }, { status: 400 });
      }

      const { data: existing } = await supabaseAdmin
        .from("tutor_clinics")
        .select("id, student_id, tutor_id, status")
        .eq("id", clinicId)
        .maybeSingle();

      if (!existing) {
        return NextResponse.json({ error: "Klinik tidak ditemukan" }, { status: 404 });
      }

      const isOp = OPERATOR_ROLES.has(role);
      const isTutor = existing.tutor_id === user.id;
      const isStudentOwner = existing.student_id === user.id;

      if (!isOp && !isTutor && !isStudentOwner) {
        return NextResponse.json({ error: "Forbidden" }, { status: 403 });
      }

      let safeUpdates = updates;
      if (!isOp && isTutor) {
        if (
          "status" in updates &&
          updates.status !== existing.status &&
          updates.status !== "completed"
        ) {
          return NextResponse.json(
            {
              error:
                "Hanya Operator Les yang berhak menyetujui atau menolak sesi klinik.",
            },
            { status: 403 }
          );
        }

        safeUpdates = {};
        if ("clinic_plan" in updates) safeUpdates.clinic_plan = updates.clinic_plan;
        if ("clinic_report" in updates) safeUpdates.clinic_report = updates.clinic_report;
        if ("banner_url" in updates) safeUpdates.banner_url = updates.banner_url;
        if ("online_session_state" in updates) {
          safeUpdates.online_session_state = updates.online_session_state;
        }
        if (
          "status" in updates &&
          updates.status === "completed" &&
          (existing.status === "approved" || existing.status === "ongoing")
        ) {
          safeUpdates.status = "completed";
        }
      } else if (!isOp && !isTutor) {
        // Restrict student-owner fields to safe reschedule / rating
        safeUpdates = {};
        if ("schedule_date" in updates) safeUpdates.schedule_date = updates.schedule_date;
        if ("schedule_time" in updates) safeUpdates.schedule_time = updates.schedule_time;
        if ("rating" in updates) safeUpdates.rating = updates.rating;
        if ("schedule_date" in updates || "schedule_time" in updates) {
          safeUpdates.status = "pending";
        }
      }

      const { error: updErr } = await supabaseAdmin
        .from("tutor_clinics")
        .update(safeUpdates)
        .eq("id", clinicId);

      if (updErr) {
        return NextResponse.json({ error: updErr.message }, { status: 400 });
      }
      return NextResponse.json({ ok: true });
    }

    if (action === "rate_participant") {
      const participantId = body.participantId as string;
      const rating = Number(body.rating);
      if (!participantId || !(rating >= 1 && rating <= 5)) {
        return NextResponse.json({ error: "Data rating tidak valid" }, { status: 400 });
      }

      const { error: rErr } = await supabaseAdmin
        .from("tutor_clinic_participants")
        .update({ rating })
        .eq("id", participantId)
        .eq("student_id", user.id);

      if (rErr) {
        return NextResponse.json({ error: rErr.message }, { status: 400 });
      }
      return NextResponse.json({ ok: true });
    }

    if (action === "delete_clinic") {
      const clinicId = body.clinicId as string;
      if (!OPERATOR_ROLES.has(role)) {
        return NextResponse.json({ error: "Forbidden" }, { status: 403 });
      }

      const { error: dErr } = await supabaseAdmin
        .from("tutor_clinics")
        .delete()
        .eq("id", clinicId);

      if (dErr) {
        return NextResponse.json({ error: dErr.message }, { status: 400 });
      }
      return NextResponse.json({ ok: true });
    }

    return NextResponse.json({ error: "Action tidak dikenal" }, { status: 400 });
  } catch (err: any) {
    return NextResponse.json(
      { error: err.message || "Internal Server Error" },
      { status: 500 }
    );
  }
}
