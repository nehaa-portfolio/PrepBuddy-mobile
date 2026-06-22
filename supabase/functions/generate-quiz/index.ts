import { corsHeaders } from 'npm:@supabase/supabase-js@2/cors';

interface ReqBody {
  text: string;
  images?: string[];
  objectiveCount: number;
  subjectiveCount: number;
  difficulty: 'easy' | 'medium' | 'hard';
  grade: number;
}

function wordLimitFor(grade: number) {
  if (grade <= 5) return { min: 15, target: 30 };
  if (grade <= 8) return { min: 35, target: 60 };
  return { min: 60, target: 100 };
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

    const body = (await req.json()) as ReqBody;
    const { text, images, objectiveCount, subjectiveCount, difficulty, grade } = body;
    const imgs = Array.isArray(images) ? images.filter((s) => typeof s === 'string' && s.startsWith('data:image/')) : [];

    const cleanText = (text ?? '').trim();
    if (cleanText.length < 40 && imgs.length === 0) {
      return new Response(JSON.stringify({ error: 'No readable document content provided.' }), {
        status: 400,
        headers: { ...corsHeaders, 'Content-Type': 'application/json' },
      });
    }

    const obj = Math.max(0, Math.min(50, Math.floor(objectiveCount ?? 0)));
    const sub = Math.max(0, Math.min(50, Math.floor(subjectiveCount ?? 0)));
    if (obj + sub === 0) {
      return new Response(JSON.stringify({ error: 'Choose at least one question.' }), {
        status: 400,
        headers: { ...corsHeaders, 'Content-Type': 'application/json' },
      });
    }

    const wl = wordLimitFor(grade);
    const trimmed = cleanText.slice(0, 18000);

    const systemPrompt = `You are an expert teacher who creates exam-prep questions for school students (ages 5-16). You will be given a student's study material as TEXT and/or IMAGES (scanned pages or photos of notes). Read the material carefully and generate questions STRICTLY and ONLY from facts visibly present in the supplied material. Do NOT use outside knowledge. Every correct answer, MCQ option, and sample answer MUST be derivable from the supplied material. If the material doesn't contain enough content for the requested number of questions, return as many as you can.

Tailor language to Class ${grade} (${grade <= 5 ? 'primary' : grade <= 8 ? 'middle' : 'secondary'}). Difficulty: ${difficulty}.
For subjective sample answers, write between ${wl.min} and ${wl.target} words using only facts from the text.`;

    const userParts: any[] = [];
    if (trimmed) {
      userParts.push({
        type: 'text',
        text: `DOCUMENT TEXT (extracted):\n"""\n${trimmed}\n"""`,
      });
    }
    for (const url of imgs.slice(0, 8)) {
      userParts.push({ type: 'image_url', image_url: { url } });
    }
    userParts.push({
      type: 'text',
      text: `Generate exactly ${obj} multiple-choice (objective) questions and ${sub} subjective (open-ended) questions based ONLY on the material above.`,
    });

    const tool = {
      type: 'function',
      function: {
        name: 'return_quiz',
        description: 'Return the generated quiz questions',
        parameters: {
          type: 'object',
          properties: {
            questions: {
              type: 'array',
              items: {
                type: 'object',
                properties: {
                  kind: { type: 'string', enum: ['objective', 'subjective'] },
                  prompt: { type: 'string' },
                  options: { type: 'array', items: { type: 'string' } },
                  correctIndex: { type: 'number' },
                  sampleAnswer: { type: 'string' },
                  keyPoints: { type: 'array', items: { type: 'string' } },
                  explanation: { type: 'string' },
                },
                required: ['kind', 'prompt', 'explanation'],
                additionalProperties: false,
              },
            },
          },
          required: ['questions'],
          additionalProperties: false,
        },
      },
    };

    const aiRes = await fetch('https://ai.gateway.lovable.dev/v1/chat/completions', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${key}`,
      },
      body: JSON.stringify({
        model: 'google/gemini-2.5-flash',
        messages: [
          { role: 'system', content: systemPrompt },
          { role: 'user', content: userParts },
        ],
        tools: [tool],
        tool_choice: { type: 'function', function: { name: 'return_quiz' } },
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
    const toolCall = data?.choices?.[0]?.message?.tool_calls?.[0];
    const args = toolCall?.function?.arguments;
    let parsed: { questions: unknown[] } | null = null;
    try {
      parsed = typeof args === 'string' ? JSON.parse(args) : args;
    } catch {
      parsed = null;
    }

    if (!parsed || !Array.isArray(parsed.questions)) {
      return new Response(JSON.stringify({ error: 'AI returned no questions.' }), {
        status: 500,
        headers: { ...corsHeaders, 'Content-Type': 'application/json' },
      });
    }

    // Normalize and validate
    const minWords = wl.min;
    const questions = parsed.questions
      .map((q: any, i: number) => {
        const base = {
          id: `${Date.now()}-${i}-${Math.random().toString(36).slice(2, 8)}`,
          prompt: String(q.prompt ?? '').trim(),
          explanation: String(q.explanation ?? '').trim(),
        };
        if (q.kind === 'objective') {
          const options = Array.isArray(q.options) ? q.options.map((o: any) => String(o)) : [];
          const correctIndex = Number.isInteger(q.correctIndex) ? q.correctIndex : 0;
          if (options.length < 2 || correctIndex < 0 || correctIndex >= options.length) return null;
          return { ...base, kind: 'objective', options, correctIndex };
        }
        if (q.kind === 'subjective') {
          return {
            ...base,
            kind: 'subjective',
            sampleAnswer: String(q.sampleAnswer ?? '').trim(),
            keyPoints: Array.isArray(q.keyPoints) ? q.keyPoints.map((k: any) => String(k)) : [],
            minWords,
          };
        }
        return null;
      })
      .filter(Boolean);

    return new Response(JSON.stringify({ questions }), {
      headers: { ...corsHeaders, 'Content-Type': 'application/json' },
    });
  } catch (e) {
    return new Response(JSON.stringify({ error: e instanceof Error ? e.message : 'Unknown error' }), {
      status: 500,
      headers: { ...corsHeaders, 'Content-Type': 'application/json' },
    });
  }
});