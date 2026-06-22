import { corsHeaders } from 'npm:@supabase/supabase-js@2/cors';

interface ReqBody {
  to: string;
  studentName: string;
  message: string;
  score: number;
  total: number;
  percentage: number;
  grade: string;
}

Deno.serve(async (req) => {
  if (req.method === 'OPTIONS') return new Response('ok', { headers: corsHeaders });
  try {
    const apiKey = Deno.env.get('RESEND_API_KEY');
    if (!apiKey) {
      return new Response(
        JSON.stringify({
          error:
            "Email sending isn't configured yet. Ask the app owner to add a RESEND_API_KEY, or use the WhatsApp / Copy options.",
        }),
        { status: 400, headers: { ...corsHeaders, 'Content-Type': 'application/json' } },
      );
    }
    const body = (await req.json()) as ReqBody;
    const { to, studentName, message, score, total, percentage, grade } = body;
    if (!to || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(to)) {
      return new Response(JSON.stringify({ error: 'Invalid recipient email.' }), {
        status: 400,
        headers: { ...corsHeaders, 'Content-Type': 'application/json' },
      });
    }

    const safeName = String(studentName || 'Your child').slice(0, 80);
    const safeMessage = String(message || '').slice(0, 4000);
    const html = `<!doctype html><html><body style="font-family:Arial,Helvetica,sans-serif;background:#ffffff;padding:24px;color:#1f2937;">
  <div style="max-width:560px;margin:0 auto;border:1px solid #e5e7eb;border-radius:16px;overflow:hidden;">
    <div style="background:linear-gradient(135deg,#6366f1,#8b5cf6);padding:24px;color:#ffffff;text-align:center;">
      <div style="font-size:13px;letter-spacing:2px;text-transform:uppercase;opacity:.9;">PrepBuddy Report Card</div>
      <h1 style="margin:8px 0 0;font-size:26px;">🎓 ${safeName}'s Results</h1>
    </div>
    <div style="padding:24px;">
      <table style="width:100%;border-collapse:collapse;margin-bottom:16px;">
        <tr><td style="padding:8px 0;color:#6b7280;">Score</td><td style="padding:8px 0;text-align:right;font-weight:bold;">${score} / ${total}</td></tr>
        <tr><td style="padding:8px 0;color:#6b7280;">Percentage</td><td style="padding:8px 0;text-align:right;font-weight:bold;">${percentage}%</td></tr>
        <tr><td style="padding:8px 0;color:#6b7280;">Grade</td><td style="padding:8px 0;text-align:right;font-weight:bold;">${grade}</td></tr>
      </table>
      <pre style="white-space:pre-wrap;background:#f9fafb;padding:16px;border-radius:12px;font-family:inherit;font-size:14px;line-height:1.5;color:#111827;">${safeMessage.replace(/[<>&]/g, (c) => ({ '<': '&lt;', '>': '&gt;', '&': '&amp;' }[c] as string))}</pre>
      <p style="font-size:13px;color:#6b7280;margin-top:16px;">Practiced with <strong>PrepBuddy</strong> — your friendly exam prep companion.</p>
    </div>
  </div>
</body></html>`;

    const from = Deno.env.get('REPORT_EMAIL_FROM') || 'PrepBuddy <onboarding@resend.dev>';
    const res = await fetch('https://api.resend.com/emails', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${apiKey}`,
      },
      body: JSON.stringify({
        from,
        to: [to],
        subject: `${safeName}'s PrepBuddy Report Card`,
        html,
        text: safeMessage,
      }),
    });
    if (!res.ok) {
      const errText = await res.text();
      return new Response(JSON.stringify({ error: `Email provider error: ${errText}` }), {
        status: 502,
        headers: { ...corsHeaders, 'Content-Type': 'application/json' },
      });
    }
    const data = await res.json();
    return new Response(JSON.stringify({ ok: true, id: data?.id }), {
      headers: { ...corsHeaders, 'Content-Type': 'application/json' },
    });
  } catch (e) {
    return new Response(JSON.stringify({ error: e instanceof Error ? e.message : 'Unknown error' }), {
      status: 500,
      headers: { ...corsHeaders, 'Content-Type': 'application/json' },
    });
  }
});