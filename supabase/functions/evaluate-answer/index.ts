import { corsHeaders } from 'npm:@supabase/supabase-js@2/cors';

interface ReqBody {
  question: string;
  studentAnswer: string;
  sampleAnswer?: string;
  keyPoints?: string[];
  grade?: number;
}

Deno.serve(async (req) => {
  if (req.method === 'OPTIONS') return new Response('ok', { headers: corsHeaders });
  try {
    const key = Deno.env.get('LOVABLE_API_KEY');
    if (!key) {
      return new Response(JSON.stringify({ error: 'Missing LOVABLE_API_KEY' }), {
        status: 500,
        headers: { ...corsHeaders, 'Content-Type': 'application/json' },
      });
    }
    const { question, studentAnswer, sampleAnswer, keyPoints, grade } = (await req.json()) as ReqBody;
    if (!question || !studentAnswer || studentAnswer.trim().length < 3) {
      return new Response(JSON.stringify({ error: 'Answer too short to evaluate.' }), {
        status: 400,
        headers: { ...corsHeaders, 'Content-Type': 'application/json' },
      });
    }

    const systemPrompt = `You are a kind, encouraging school teacher evaluating a Class ${grade ?? 8} student's written answer. Judge whether the student CONCEPTUALLY understands the topic. Do NOT require word-for-word match with the book or sample. Different articulation is fine as long as the core concept, key facts, and reasoning are correct. Be fair: small spelling/grammar issues are okay. Mark correct if the student conveys the main idea and most key points. Mark incorrect only if the concept is wrong, missing, or contradicts the material.`;

    const tool = {
      type: 'function',
      function: {
        name: 'return_evaluation',
        description: 'Return a conceptual evaluation of the student answer',
        parameters: {
          type: 'object',
          properties: {
            isCorrect: { type: 'boolean', description: 'True if the student conceptually answered correctly.' },
            score: { type: 'number', description: '0 to 100 conceptual score.' },
            feedback: { type: 'string', description: 'Short, encouraging feedback (1-2 sentences) explaining strengths and what to improve.' },
          },
          required: ['isCorrect', 'score', 'feedback'],
          additionalProperties: false,
        },
      },
    };

    const userText = `Question: ${question}\n\nSample answer (reference, not required verbatim):\n${sampleAnswer ?? '(none)'}\n\nKey concepts to look for: ${(keyPoints ?? []).join('; ') || '(use your judgement based on the question)'}\n\nStudent's answer:\n"""\n${studentAnswer}\n"""\n\nEvaluate by CONCEPT, not by exact wording.`;

    const aiRes = await fetch('https://ai.gateway.lovable.dev/v1/chat/completions', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${key}` },
      body: JSON.stringify({
        model: 'google/gemini-2.5-flash',
        messages: [
          { role: 'system', content: systemPrompt },
          { role: 'user', content: userText },
        ],
        tools: [tool],
        tool_choice: { type: 'function', function: { name: 'return_evaluation' } },
      }),
    });

    if (!aiRes.ok) {
      const errText = await aiRes.text();
      const status = aiRes.status === 429 ? 429 : aiRes.status === 402 ? 402 : 500;
      return new Response(
        JSON.stringify({
          error:
            status === 429
              ? 'AI is busy right now. Please try again in a moment.'
              : status === 402
              ? 'AI credits exhausted. Please add credits to continue.'
              : `AI error: ${errText}`,
        }),
        { status, headers: { ...corsHeaders, 'Content-Type': 'application/json' } },
      );
    }

    const data = await aiRes.json();
    const args = data?.choices?.[0]?.message?.tool_calls?.[0]?.function?.arguments;
    let parsed: { isCorrect: boolean; score: number; feedback: string } | null = null;
    try {
      parsed = typeof args === 'string' ? JSON.parse(args) : args;
    } catch {
      parsed = null;
    }
    if (!parsed) {
      return new Response(JSON.stringify({ error: 'Could not evaluate answer.' }), {
        status: 500,
        headers: { ...corsHeaders, 'Content-Type': 'application/json' },
      });
    }
    return new Response(JSON.stringify(parsed), {
      headers: { ...corsHeaders, 'Content-Type': 'application/json' },
    });
  } catch (e) {
    return new Response(JSON.stringify({ error: e instanceof Error ? e.message : 'Unknown error' }), {
      status: 500,
      headers: { ...corsHeaders, 'Content-Type': 'application/json' },
    });
  }
});