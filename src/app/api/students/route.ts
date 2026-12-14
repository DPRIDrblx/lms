import { NextResponse } from "next/server";
import { getAuthenticatedUser, getSupabaseAdmin, getUserRole } from "@/lib/supabase-server";

export const dynamic = "force-dynamic";

const ALLOWED_ROLES = [
  "tutor",
  "guru_les",
  "operator_les",
  "pengurus_nia",
  "admin",
  "tu",
  "super_admin",
  "teacher",
  "principal",
];

export async function GET(request: Request) {
  try {
    const user = await getAuthenticatedUser(request);
    if (!user) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    const role = await getUserRole(user.id);
    if (!role || !ALLOWED_ROLES.includes(role)) {
      return NextResponse.json({ error: "Forbidden" }, { status: 403 });
    }

    const supabaseAdmin = getSupabaseAdmin();
    if (!supabaseAdmin) {
      return NextResponse.json({ error: "Server configuration error" }, { status: 500 });
    }

    const { data: students, error } = await supabaseAdmin
      .from("profiles")
      .select("id, full_name, avatar_url, class_id")
      .in("role", ["student", "sobat_nia"])
      .order("full_name", { ascending: true });

    if (error) throw error;

    return NextResponse.json(students || []);
  } catch (err: any) {
    return NextResponse.json(
      { error: err.message || "Internal Server Error" },
      { status: 500 }
    );
  }
}
