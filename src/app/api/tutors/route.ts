import { NextResponse } from 'next/server';
import { createClient } from '@supabase/supabase-js';
import { createServerSupabaseClient } from '@/lib/supabase-server';

export const dynamic = "force-dynamic";

const ALLOWED_ROLES = [
  'student',
  'tutor',
  'operator_les',
  'pengurus_nia',
  'admin',
  'tu',
  'super_admin',
];

export async function GET() {
  try {
    const supabase = await createServerSupabaseClient();
    const { data: { user }, error: authError } = await supabase.auth.getUser();

    if (authError || !user) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    const { data: profile } = await supabase
      .from('profiles')
      .select('role')
      .eq('id', user.id)
      .single();

    if (!profile || !ALLOWED_ROLES.includes(profile.role)) {
      return NextResponse.json({ error: 'Forbidden' }, { status: 403 });
    }

    const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL;
    const supabaseServiceKey = process.env.SUPABASE_SERVICE_ROLE_KEY;

    if (!supabaseUrl || !supabaseServiceKey) {
      return NextResponse.json({ error: 'Server configuration error' }, { status: 500 });
    }

    const supabaseAdmin = createClient(supabaseUrl, supabaseServiceKey, {
      auth: { autoRefreshToken: false, persistSession: false }
    });

    const { data: tutors, error } = await supabaseAdmin
      .from('profiles')
      .select('id, full_name, avatar_url, is_nto_available')
      .eq('role', 'tutor')
      .order('full_name', { ascending: true });

    if (error) {
      // Fallback if is_nto_available column has not been migrated yet
      const { data: fallbackTutors, error: fallbackError } = await supabaseAdmin
        .from('profiles')
        .select('id, full_name, avatar_url')
        .eq('role', 'tutor')
        .order('full_name', { ascending: true });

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
    return NextResponse.json({ error: err.message || 'Internal Server Error' }, { status: 500 });
  }
}
