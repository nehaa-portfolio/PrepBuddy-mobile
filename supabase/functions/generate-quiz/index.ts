import { corsHeaders } from 'npm:@supabase/supabase-js@2/cors';

interface ReqBody {
  text: string;
  images?: string[];
  objectiveCount: number;
  subjectiveCount: number;
  difficulty: 'easy' | 'medium' | 'hard';
  grade: number;
  templateText?: string;
  templateImages?: string[];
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
    const { text, images, objectiveCount, subjectiveCount, difficulty, grade, templateText, templateImages } = body;
    const imgs = Array.isArray(images) ? images.filter((s) => typeof s === 'string' && s.startsWith('data:image/')) : [];
    const tmplImgs = Array.isArray(templateImages) ? templateImages.filter((s) => typeof s === 'string' && s.startsWith('data:image/')) : [];
    const tmplText = (templateText ?? '').trim();
    const hasTemplate = tmplText.length > 0 || tmplImgs.length > 0;

    const cleanText = (text ?? '').trim();
    if (cleanText.length < 40 && imgs.length === 0) {
      return new Response(JSON.stringify({ error: 'No readable document content provided.' }), {
        status: 400,
        headers: { ...corsHeaders, 'Content-Type': 'application/json' },
      });
    }

    const obj = Math.max(0, Math.min(50, Math.floor(objectiveCount ?? 0)));
    const sub = Math.max(0, Math.min(50, Math.floor(subjectiveCount ?? 0)));
    if (!hasTemplate && obj + sub === 0) {
      return new Response(JSON.stringify({ error: 'Choose at least one question.' }), {
        status: 400,
        headers: { ...corsHeaders, 'Content-Type': 'application/json' },
      });
    }

    const wl = wordLimitFor(grade);
    const trimmed = cleanText.slice(0, 18000);

    const templateInstruction = hasTemplate
      ? `\n\n=== TEMPLATE MIRRORING MODE (HIGHEST PRIORITY) ===\nA SAMPLE EXAM TEMPLATE has been provided (TEXT and/or IMAGES). You MUST mirror its FORMAT/PATTERN ONLY, question-by-question, preserving the SAME ORDER and SAME QUESTION TYPE at each position. The CONTENT (the actual subject matter, facts, terms, names, definitions being asked about) must come ONLY from the student's study material — NEVER from the template.\n\nCRITICAL — DO NOT COPY THE TEMPLATE'S QUESTIONS:\n  • The template is ONLY a structural blueprint. Treat its question topics, subject-matter, facts, names, numbers, and answer choices as OFF-LIMITS.\n  • Do NOT reuse, paraphrase, or lightly reword any question from the template. Every output question must be a brand-new question whose subject matter comes from the chapter/study material.\n  • If the template's Q3 asks about (for example) "photosynthesis" but the chapter is about "the French Revolution", your Q3 must ask a NEW question about the French Revolution in the SAME FORMAT (e.g. same MCQ structure, same marks, same wording style) — never about photosynthesis.\n\nStep 1 — Parse the template for STRUCTURE only:\n  • Identify each question in the template in order (Q1, Q2, Q3, ...).\n  • Classify EACH one by its precise sub-type: Multiple Choice (MCQ), True/False, Fill-in-the-Blank, Match-the-Following, Assertion & Reason, Very-Short-Answer (1-2 lines), Short-Answer (paragraph), Long-Answer / Essay, Diagram-labelling, Case-Study, etc. Also note section headings, marks per question, and instruction phrasing.\n\nStep 2 — Generate a COMPLETELY NEW quiz that mirrors the template's structure:\n  • Produce the SAME NUMBER of questions in the SAME ORDER.\n  • For each position N, the new Q(N) must be the SAME sub-type as template Q(N) but with ENTIRELY NEW content drawn from the study material. E.g. if template Q1 is True/False, output Q1 must be a True/False statement about the chapter; if template Q2 is Assertion & Reason, output Q2 must be an Assertion & Reason about the chapter; if template Q5 is Long Answer, output Q5 must be a Long Answer question about the chapter.\n  • Preserve the template's WORDING STYLE and instruction phrasing in the 'prompt' field (e.g. include "State whether True or False:", "Assertion (A): ... Reason (R): ...", "Fill in the blank: ___") — but the subject of the statement, assertion, or blank must come from the chapter, NOT the template.\n\nMapping rules for our JSON schema (we only have 'objective' and 'subjective' kinds):\n  • Use kind='objective' (with options[] + correctIndex) for: MCQ, True/False (options must be exactly ["True","False"]), Fill-in-the-Blank (4 plausible options, one correct), Assertion & Reason (use the standard 4 options: "Both A and R are true and R is the correct explanation of A" / "Both A and R are true but R is not the correct explanation of A" / "A is true but R is false" / "A is false but R is true"), Match-the-Following (provide options that list possible pairings).\n  • Use kind='subjective' (with sampleAnswer + keyPoints) for: Very-Short-Answer, Short-Answer, Long-Answer, Essay, Case-Study, Diagram explanation.\n  • IGNORE the requested objectiveCount/subjectiveCount values — derive counts and types entirely from the template.\n\nABSOLUTE RULES:\n  1. STRUCTURE/FORMAT/PATTERN ← from the template.\n  2. CONTENT/SUBJECT-MATTER ← from the study material ONLY. Never from the template.\n  3. Every question must be a NEW question the student has not seen in the template.`
      : '';

    const systemPrompt = `You are an expert teacher who creates exam-prep questions for school students (ages 5-16). You will be given a student's study material as TEXT and/or IMAGES (scanned pages or photos of notes). Read the material carefully and generate questions STRICTLY and ONLY from facts visibly present in the supplied material. Do NOT use outside knowledge. Every correct answer, MCQ option, and sample answer MUST be derivable from the supplied material. If the material doesn't contain enough content for the requested number of questions, return as many as you can.${templateInstruction}

Tailor language to Class ${grade} (${grade <= 5 ? 'primary' : grade <= 8 ? 'middle' : 'secondary'}). Difficulty: ${difficulty}.
For subjective sample answers, write between ${wl.min} and ${wl.target} words using only facts from the text.`;

    const userParts: any[] = [];
    if (hasTemplate) {
      userParts.push({ type: 'text', text: `=== SAMPLE EXAM TEMPLATE (mirror this FORMAT) ===` });
      if (tmplText) {
        userParts.push({ type: 'text', text: `TEMPLATE TEXT:\n"""\n${tmplText.slice(0, 8000)}\n"""` });
      }
      for (const url of tmplImgs.slice(0, 6)) {
        userParts.push({ type: 'image_url', image_url: { url } });
      }
      userParts.push({ type: 'text', text: `=== STUDY MATERIAL (use ONLY this for content) ===` });
    }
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
      text: hasTemplate
        ? `Generate a COMPLETELY NEW quiz. Mirror ONLY the FORMAT/PATTERN of the SAMPLE EXAM TEMPLATE (same number of questions, same order, same question type at each position, same wording style). DO NOT copy, reuse, or paraphrase any of the template's questions or subject matter. Every question's content (the actual facts, terms, names, definitions being asked) MUST be drawn ONLY from the STUDY MATERIAL above. The student should see brand-new questions about their chapter — never see the template's own questions back.`
        : `Generate exactly ${obj} multiple-choice (objective) questions and ${sub} subjective (open-ended) questions based ONLY on the material above.`,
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