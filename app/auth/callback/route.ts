import { NextResponse } from "next/server"
import { createClient } from "@/lib/supabase/server"

// Handles the email confirmation / magic link / recovery redirect from Supabase.
// Supabase sends users here with a `code` (PKCE). If it sends tokens instead,
// they are handled by `verifyOtp` on the `token_hash` query param.
export async function GET(request: Request) {
  const { searchParams, origin } = new URL(request.url)
  const code = searchParams.get("code")
  const tokenHash = searchParams.get("token_hash")
  const type = searchParams.get("type")
  const next = searchParams.get("next") ?? "/dashboard"

  const supabase = await createClient()

  if (code) {
    const { error } = await supabase.auth.exchangeCodeForSession(code)
    if (!error) return NextResponse.redirect(`${origin}${next}`)
  } else if (tokenHash && type) {
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    const { error } = await supabase.auth.verifyOtp({ token_hash: tokenHash, type: type as any })
    if (!error) return NextResponse.redirect(`${origin}${next}`)
  }

  return NextResponse.redirect(`${origin}/auth/error?error=Link konfirmasi tidak valid atau sudah kedaluwarsa.`)
}
