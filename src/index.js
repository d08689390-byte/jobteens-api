const AUTH0_DOMAIN = "dev-yvlegzq228y4jjem.uk.auth0.com";

export default {
  async fetch(request, env) {
    const url = new URL(request.url);
    const corsHeaders = {
      "Access-Control-Allow-Origin": "*",
      "Access-Control-Allow-Methods": "GET, POST, OPTIONS",
      "Access-Control-Allow-Headers": "Content-Type, Authorization",
    };

    if (request.method === "OPTIONS") {
      return new Response(null, { headers: corsHeaders });
    }

    // GET /jobs -> Returns live jobs from your Cloudflare D1 database
    if (url.pathname === "/jobs" && request.method === "GET") {
      const { results } = await env.DB.prepare(
        "SELECT * FROM jobs ORDER BY created_at DESC"
      ).all();
      return Response.json(results, { headers: corsHeaders });
    }

    // POST /apply -> Verifies Auth0 token & saves application to D1
    if (url.pathname === "/apply" && request.method === "POST") {
      const authHeader = request.headers.get("Authorization");
      if (!authHeader) {
        return Response.json({ error: "Missing Auth0 token" }, { status: 401, headers: corsHeaders });
      }

      const userRes = await fetch(`https://${AUTH0_DOMAIN}/userinfo`, {
        headers: { Authorization: authHeader },
      });

      if (!userRes.ok) {
        return Response.json({ error: "Invalid Auth0 session" }, { status: 401, headers: corsHeaders });
      }

      const user = await userRes.json();
      const { jobId } = await request.json();

      await env.DB.prepare(
        "INSERT INTO applications (job_id, applicant_email, applicant_name) VALUES (?, ?, ?)"
      )
        .bind(jobId, user.email, user.name || "")
        .run();

      return Response.json({ success: true }, { headers: corsHeaders });
    }

    return new Response("JobTeens UK API Online", { status: 200, headers: corsHeaders });
  },
};
