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
        JSON.stringify({ error: 'No LLM API key configured.' }),
        { status: 500, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
      )
    }

    const prompt = `You are a professional CV writer helping a job seeker improve their CV bullet points.

STRICT RULES:
1. NEVER invent facts, numbers, employers, job titles, technologies, or dates not in the original CV.
2. ONLY rephrase and strengthen existing bullets using stronger action verbs and keywords from the job description.
3. Keep each bullet concise (1-2 sentences max).
4. Use relevant keywords from the job description where they accurately reflect what the candidate actually did.

Extract 4-6 experience bullet points from the CV (lines starting with • or - in the experience section).
For each bullet, provide an improved version that better matches the job description.

Return ONLY a raw JSON object — no markdown, no explanation, no code blocks:
{
  "rewrites": [
    {
      "original_text": "<exact original bullet text>",
      "suggested_text": "<improved bullet text>"
    }
  ]
}

CV:
${cv_text.slice(0, 4000)}

Job Description:
${job_text.slice(0, 2000)}`

    let rewrites

    if (geminiKey) {
      const response = await fetch(
        `https://generativelanguage.googleapis.com/v1beta/models/gemini-1.5-flash:generateContent?key=${geminiKey}`,
        {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            contents: [{ parts: [{ text: prompt }] }],
            generationConfig: { temperature: 0.3, maxOutputTokens: 2000 },
          }),
        }
      )
      if (!response.ok) throw new Error(`Gemini error: ${await response.text()}`)
      const data = await response.json()
      const text = data.candidates?.[0]?.content?.parts?.[0]?.text || ''
      const cleaned = text.replace(/```json\n?/g, '').replace(/```\n?/g, '').trim()
      const parsed = JSON.parse(cleaned)
      rewrites = parsed.rewrites

    } else if (openaiKey) {
      const response = await fetch('https://api.openai.com/v1/chat/completions', {
        method: 'POST',
        headers: { 'Authorization': `Bearer ${openaiKey}`, 'Content-Type': 'application/json' },
        body: JSON.stringify({
          model: 'gpt-4o-mini',
          messages: [{ role: 'user', content: prompt }],
          temperature: 0.3,
          max_tokens: 2000,
        }),
      })
      if (!response.ok) throw new Error(`OpenAI error: ${await response.text()}`)
      const data = await response.json()
      const parsed = JSON.parse(data.choices[0].message.content.trim())
      rewrites = parsed.rewrites

    } else {
      const response = await fetch('https://api.anthropic.com/v1/messages', {
        method: 'POST',
        headers: { 'x-api-key': anthropicKey!, 'anthropic-version': '2023-06-01', 'Content-Type': 'application/json' },
        body: JSON.stringify({
          model: 'claude-3-haiku-20240307',
          max_tokens: 2000,
          messages: [{ role: 'user', content: prompt }],
        }),
      })
      if (!response.ok) throw new Error(`Anthropic error: ${await response.text()}`)
      const data = await response.json()
      const parsed = JSON.parse(data.content[0].text.trim())
      rewrites = parsed.rewrites
    }

    if (!Array.isArray(rewrites)) throw new Error('LLM returned invalid rewrites structure.')

    const validated = rewrites.filter(
      (r: unknown) => r && typeof r === 'object' && 'original_text' in r && 'suggested_text' in r
    )

    return new Response(JSON.stringify({ rewrites: validated }), {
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
