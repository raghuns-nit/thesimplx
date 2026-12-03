import { createClient } from "npm:@supabase/supabase-js@2";

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Methods": "GET, POST, OPTIONS",
  "Access-Control-Allow-Headers": "Content-Type, Authorization, X-Client-Info, Apikey",
};

function json(body: unknown, status: number) {
  return new Response(JSON.stringify(body), {
    status,
    headers: { ...corsHeaders, "Content-Type": "application/json" },
  });
}

Deno.serve(async (req) => {
  if (req.method === "OPTIONS") {
    return new Response(null, { status: 200, headers: corsHeaders });
  }

  try {
    const authHeader = req.headers.get("Authorization");
    if (!authHeader?.startsWith("Bearer ")) {
      return json({ error: "Not authorized" }, 401);
    }

    const supabaseUrl = Deno.env.get("SUPABASE_URL");
    const serviceRoleKey = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY");
    if (!supabaseUrl || !serviceRoleKey) {
      return json({ error: "Server is not configured" }, 500);
    }

    const admin = createClient(supabaseUrl, serviceRoleKey, {
      auth: { autoRefreshToken: false, persistSession: false },
    });

    const { data: userData, error: userError } = await admin.auth.getUser(
      authHeader.replace("Bearer ", ""),
    );
    if (userError || !userData?.user) {
      return json({ error: "Not authorized" }, 401);
    }

    if (req.method === "GET") {
      const { data, error } = await admin.auth.admin.listUsers({ perPage: 200 });
      if (error) {
        return json({ error: "Could not load users" }, 500);
      }
      const users = (data.users || []).map((u) => ({
        id: u.id,
        email: u.email || "",
        created_at: u.created_at,
      }));
      return json({ users }, 200);
    }

    if (req.method === "POST") {
      const body = await req.json().catch(() => null);
      const email = typeof body?.email === "string" ? body.email.trim().toLowerCase() : "";
      const password = typeof body?.password === "string" ? body.password : "";

      if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
        return json({ error: "Please enter a valid email address." }, 400);
      }
      if (password.length < 6) {
        return json({ error: "Password must be at least 6 characters." }, 400);
      }

      const { data: created, error: createError } = await admin.auth.admin.createUser({
        email,
        password,
        email_confirm: true,
      });

      if (createError) {
        if (createError.message?.toLowerCase().includes("already")) {
          return json({ error: "An account with this email already exists." }, 409);
        }
        return json({ error: "Could not create the account. Please try again." }, 500);
      }

      const u = created?.user;
      return json(
        { user: { id: u?.id, email: u?.email || email, created_at: u?.created_at } },
        200,
      );
    }

    return json({ error: "Method not allowed" }, 405);
  } catch (_err) {
    return json({ error: "Something went wrong. Please try again." }, 500);
  }
});
