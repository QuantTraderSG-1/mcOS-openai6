import { fal } from '@fal-ai/client'
import OpenAI from 'openai'
import { NextResponse } from 'next/server'

const openai = new OpenAI({ apiKey: process.env.OPENAI_API_KEY })

export const maxDuration = 30

interface DeluluResult {
  movieTitle: string
  genre: string
  tagline: string
  actTitle: string
  epicMoment: string
  narration: string
  rating: string
  soundtrack: string
}

// ── Verified fal.ai model IDs (in priority order) ──────────────
// Image-to-video: tried first when user uploads a photo
const IMAGE_TO_VIDEO_MODELS = [
  'fal-ai/kling-video/v1.6/standard/image-to-video',  // Kling 1.6 i2v
  'fal-ai/wan/v2.1/image-to-video',                   // WAN 2.1 i2v (faster)
  'fal-ai/minimax-video/image-to-video',               // Minimax i2v
]

// Text-to-video: used when no photo is provided
const TEXT_TO_VIDEO_MODELS = [
  'fal-ai/kling-video/v1.6/standard/text-to-video',   // Kling 1.6 t2v
  'fal-ai/wan/v2.1/text-to-video',                    // WAN 2.1 t2v
  'fal-ai/hunyuan-video',                              // HunyuanVideo t2v
]

function buildVideoPrompt(result: DeluluResult, charDesc: string, textInput: string): string {
  const subject = charDesc || textInput || 'an ordinary person in their everyday environment'
  return [
    `Cinematic movie trailer shot.`,
    `${subject}.`,
    `Slow dramatic movement.`,
    `"${result.tagline}".`,
    `${result.epicMoment}.`,
    `Epic golden-hour lighting, anamorphic lens flare, shallow depth of field.`,
    `Hollywood blockbuster style, ${result.genre}.`,
    `Atmospheric and emotional. 4K cinematic quality.`,
    `No text overlays. No watermarks.`,
  ].join(' ')
}

function buildFallbackImagePrompt(result: DeluluResult, charDesc: string, textInput: string): string {
  const subject = charDesc || textInput || 'an ordinary person'
  return [
    `Epic cinematic movie poster.`,
    `${subject}.`,
    `"${result.movieTitle}" — "${result.tagline}".`,
    `Dramatic Hollywood lighting, anamorphic lens flare, depth of field.`,
    `${result.genre} atmosphere.`,
    `High-contrast cinematic color grade.`,
    `No text overlay.`,
  ].join(' ')
}

// Try submitting to a list of models, return first that succeeds
async function tryModels(
  models: string[],
  input: Record<string, unknown>
): Promise<{ request_id: string; modelId: string } | null> {
  for (const modelId of models) {
    try {
      console.log(`Trying fal.ai model: ${modelId}`)
      const { request_id } = await fal.queue.submit(modelId, { input })
      console.log(`Success: ${modelId} → ${request_id}`)
      return { request_id, modelId }
    } catch (err) {
      console.warn(`Model ${modelId} failed:`, (err as Error).message)
      // Continue to next model
    }
  }
  return null
}

export async function POST(req: Request) {
  try {
    const { deluluResult, imageData, characterDescription, textInput } = await req.json()
    const result    = deluluResult as DeluluResult
    const charDesc  = characterDescription || ''
    const videoPrompt = buildVideoPrompt(result, charDesc, textInput || '')

    // ── Try fal.ai ──────────────────────────────────────────────
    const falKey = process.env.FAL_KEY
    if (falKey) {
      try {
        fal.config({ credentials: falKey })

        let submitted: { request_id: string; modelId: string } | null = null

        if (imageData) {
          // Upload image first, then try image-to-video models
          const buffer   = Buffer.from(imageData, 'base64')
          const file     = new File([buffer], 'scene.jpg', { type: 'image/jpeg' })
          const imageUrl = await fal.storage.upload(file)

          submitted = await tryModels(IMAGE_TO_VIDEO_MODELS, {
            prompt:       videoPrompt,
            image_url:    imageUrl,
            duration:     '5',
            aspect_ratio: '16:9',
          })
        }

        // If no image, or image-to-video models all failed, try text-to-video
        if (!submitted) {
          submitted = await tryModels(TEXT_TO_VIDEO_MODELS, {
            prompt:       videoPrompt,
            duration:     '5',
            aspect_ratio: '16:9',
          })
        }

        if (submitted) {
          return NextResponse.json({
            requestId: submitted.request_id,
            modelId:   submitted.modelId,
            prompt:    videoPrompt,
            provider:  'fal',
          })
        }

        console.warn('All fal.ai models failed — falling back to DALL-E')
      } catch (falErr) {
        console.error('fal.ai error:', falErr)
      }
    }

    // ── Fallback: DALL-E 3 image ──────────────────────────────
    const imgPrompt  = buildFallbackImagePrompt(result, charDesc, textInput || '')
    const imgResponse = await openai.images.generate({
      model:   'dall-e-3',
      prompt:  imgPrompt,
      size:    '1792x1024',
      quality: 'standard',
      n:       1,
    })

    return NextResponse.json({
      fallbackImageUrl: imgResponse.data[0].url,
      isImageFallback:  true,
      prompt:           imgPrompt,
      provider:         'dalle',
    })
  } catch (error) {
    console.error('delulu-video error:', error)
    return NextResponse.json(
      { error: 'Video generation failed. Check FAL_KEY and OPENAI_API_KEY.' },
      { status: 500 }
    )
  }
}
