import { createServerClient } from "@supabase/ssr";
import { createClient } from "@supabase/supabase-js";
import { cookies } from "next/headers";

export async function createServerSupabaseClient() {
  const cookieStore = await cookies();

  return createServerClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!,
    {
      cookies: {
        getAll() {
          return cookieStore.getAll();
        },
        setAll(cookiesToSet) {
          try {
            cookiesToSet.forEach(({ name, value, options }) =>
              cookieStore.set(name, value, options)
            );
          } catch {
            // The `setAll` method is called from a Server Component.
            // This can be ignored if middleware refreshes sessions.
          }
        },
      },
    }
  );
}

export function getSupabaseAdmin() {
  const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const supabaseServiceKey = process.env.SUPABASE_SERVICE_ROLE_KEY;

  if (!supabaseUrl || !supabaseServiceKey) {
    return null;
  }

  return createClient(supabaseUrl, supabaseServiceKey, {
    auth: { autoRefreshToken: false, persistSession: false },
  });
}

function extractTokenFromCookieValue(raw: string): string | null {
  if (!raw) return null;
  let decoded = raw;
  try {
    decoded = decodeURIComponent(raw);
  } catch {
    // keep raw
  }

  if (decoded.startsWith("base64-")) {
    try {
      decoded = Buffer.from(decoded.slice(7), "base64").toString("utf-8");
    } catch {
      // ignore
    }
  }

  try {
    const parsed = JSON.parse(decoded);
    if (parsed && typeof parsed === "object") {
      if (typeof parsed.access_token === "string") return parsed.access_token;
      if (Array.isArray(parsed) && typeof parsed[0] === "string") return parsed[0];
    }
  } catch {
    // plain JWT string?
    if (decoded.split(".").length === 3) return decoded;
  }

  return null;
}

export async function getAuthenticatedUser(request?: Request) {
  try {
    const supabase = await createServerSupabaseClient();
    const {
      data: { user },
      error,
    } = await supabase.auth.getUser();
    if (!error && user) return user;
  } catch {
    // fall through to token checks
  }

  const supabaseAdmin = getSupabaseAdmin();
  if (!supabaseAdmin) return null;

  // 1. Check Authorization: Bearer <token> header
  const authHeader = request?.headers.get("authorization");
  if (authHeader && authHeader.toLowerCase().startsWith("bearer ")) {
    const token = authHeader.slice(7).trim();
    if (token) {
      const { data, error } = await supabaseAdmin.auth.getUser(token);
      if (!error && data?.user) return data.user;
    }
  }

  // 2. Check custom cookies used by browser client (sb-access-token / academy-auth-v2)
  try {
    const cookieStore = await cookies();
    const allCookies = cookieStore.getAll();

    const sbAccess = cookieStore.get("sb-access-token")?.value;
    if (sbAccess) {
      const { data, error } = await supabaseAdmin.auth.getUser(sbAccess);
      if (!error && data?.user) return data.user;
    }

    // Also try academy-auth-v2 or sb-*-auth-token (including chunked cookies)
    const baseCookies = allCookies.filter(
      (c) =>
        c.name === "academy-auth-v2" ||
        (c.name.startsWith("sb-") && c.name.includes("-auth-token"))
    );

    if (baseCookies.length > 0) {
      // Combine chunked cookies if any (e.g. .0, .1)
      const grouped = new Map<string, { idx: number; val: string }[]>();
      for (const c of baseCookies) {
        const match = c.name.match(/^(.*)\.(\d+)$/);
        const baseName = match ? match[1] : c.name;
        const idx = match ? Number(match[2]) : -1;
        const list = grouped.get(baseName) || [];
        list.push({ idx, val: c.value });
        grouped.set(baseName, list);
      }

      for (const parts of grouped.values()) {
        parts.sort((a, b) => a.idx - b.idx);
        const combined = parts.map((p) => p.val).join("");
        const token = extractTokenFromCookieValue(combined);
        if (token) {
          const { data, error } = await supabaseAdmin.auth.getUser(token);
          if (!error && data?.user) return data.user;
        }
      }
    }
  } catch {
    // ignore cookie errors
  }

  return null;
}

export async function getUserRole(userId: string): Promise<string | null> {
  const supabaseAdmin = getSupabaseAdmin();
  if (!supabaseAdmin) return null;

  const { data } = await supabaseAdmin
    .from("profiles")
    .select("role")
    .eq("id", userId)
    .maybeSingle();

  return data?.role ?? null;
}
