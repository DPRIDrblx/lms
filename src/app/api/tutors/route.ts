import { NextResponse } from "next/server";
import { getAuthenticatedUser, getSupabaseAdmin } from "@/lib/supabase-server";

export const dynamic = "force-dynamic";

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

    const { data: tutors, error } = await supabaseAdmin
      .from("profiles")
      .select("id, full_name, avatar_url, is_nto_available")
      .in("role", ["tutor", "guru_les"])
      .order("full_name", { ascending: true });

    if (error) {
      // Fallback if is_nto_available column has not been migrated yet
      const { data: fallbackTutors, error: fallbackError } = await supabaseAdmin
        .from("profiles")
        .select("id, full_name, avatar_url")
        .in("role", ["tutor", "guru_les"])
        .order("full_name", { ascending: true });

      if (fallbackError) throw fallbackError;

      return NextResponse.json(
        (fallbackTutors || []).map((t) => ({ ...t, is_nto_available: false }))
      );
    }

    return NextResponse.json(
      (tutors || []).map((t) => ({
        ...t,
        is_nto_available: Boolean((t as any).is_nto_available),
      }))
    );
  } catch (err: any) {
    return NextResponse.json(
      { error: err.message || "Internal Server Error" },
      { status: 500 }
    );
  }
}
