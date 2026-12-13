import { serve } from 'https://deno.land/std@0.168.0/http/server.ts'

const corsHeaders = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
}

serve(async (req: Request) => {
  if (req.method === 'OPTIONS') {
    return new Response('ok', { headers: corsHeaders })
  }

  try {
    const { cv_text, job_text } = await req.json()

    if (!cv_text || !job_text) {
      return new Response(
        JSON.stringify({ error: 'cv_text and job_text are required.' }),
        { status: 400, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
      )
    }

    const openaiKey = Deno.env.get('OPENAI_API_KEY')
    const anthropicKey = Deno.env.get('ANTHROPIC_API_KEY')
    const geminiKey = Deno.env.get('GEMINI_API_KEY')

    if (!openaiKey && !anthropicKey && !geminiKey) {
      return new Response(
        JSON.stringify({ error: 'No LLM API key configured. Set OPENAI_API_KEY, ANTHROPIC_API_KEY, or GEMINI_API_KEY in Supabase secrets.' }),
        { status: 500, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
      )
    }

    const prompt = `You are a professional CV and job matching expert. Analyse the CV and job description below and return a JSON object with exactly this structure:

{
  "score": <integer 0-100 representing how well the CV matches the job>,
  "found_skills": [<array of skills/keywords from the job requirements that ARE present in the CV>],
  "missing_skills": [<array of skills/keywords from the job requirements that are NOT in the CV>],
  "keyword_suggestions": [<array of 3-8 specific keywords or phrases from the job description that the candidate should incorporate>]
}

Scoring: 90-100 excellent, 70-89 good, 50-69 moderate, 30-49 weak, 0-29 poor.
Return ONLY the raw JSON object. No markdown, no explanation, no code blocks.

CV:
${cv_text.slice(0, 4000)}

Job Description:
${job_text.slice(0, 3000)}`

    let result

    if (geminiKey) {
      const response = await fetch(
        `https://generativelanguage.googleapis.com/v1beta/models/gemini-1.5-flash:generateContent?key=${geminiKey}`,
        {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            contents: [{ parts: [{ text: prompt }] }],
            generationConfig: { temperature: 0.2, maxOutputTokens: 1000 },
          }),
        }
      )
      if (!response.ok) throw new Error(`Gemini error: ${await response.text()}`)
      const data = await response.json()
      const text = data.candidates?.[0]?.content?.parts?.[0]?.text || ''
      // Strip markdown code blocks if present
      const cleaned = text.replace(/```json\n?/g, '').replace(/```\n?/g, '').trim()
      result = JSON.parse(cleaned)

    } else if (openaiKey) {
      const response = await fetch('https://api.openai.com/v1/chat/completions', {
        method: 'POST',
        headers: { 'Authorization': `Bearer ${openaiKey}`, 'Content-Type': 'application/json' },
        body: JSON.stringify({
          model: 'gpt-4o-mini',
          messages: [{ role: 'user', content: prompt }],
          temperature: 0.2,
          max_tokens: 1000,
        }),
      })
      if (!response.ok) throw new Error(`OpenAI error: ${await response.text()}`)
      const data = await response.json()
      result = JSON.parse(data.choices[0].message.content.trim())

    } else {
      const response = await fetch('https://api.anthropic.com/v1/messages', {
        method: 'POST',
        headers: { 'x-api-key': anthropicKey!, 'anthropic-version': '2023-06-01', 'Content-Type': 'application/json' },
        body: JSON.stringify({
          model: 'claude-3-haiku-20240307',
          max_tokens: 1000,
          messages: [{ role: 'user', content: prompt }],
        }),
      })
      if (!response.ok) throw new Error(`Anthropic error: ${await response.text()}`)
      const data = await response.json()
      result = JSON.parse(data.content[0].text.trim())
    }

    if (
      typeof result.score !== 'number' ||
      !Array.isArray(result.found_skills) ||
      !Array.isArray(result.missing_skills) ||
      !Array.isArray(result.keyword_suggestions)
    ) {
      throw new Error('LLM returned invalid JSON structure.')
    }

    result.score = Math.max(0, Math.min(100, Math.round(result.score)))

    return new Response(JSON.stringify(result), {
      headers: { ...corsHeaders, 'Content-Type': 'application/json' },
    })

  } catch (err: unknown) {
    const message = err instanceof Error ? err.message : 'Unknown error'
    return new Response(
      JSON.stringify({ error: message }),
      { status: 500, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
    )
  }
})
