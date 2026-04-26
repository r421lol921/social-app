/**
 * Thin helpers that mirror the app's atproto login/logout events into Supabase
 * Auth. Uses anonymous sign-in so that no extra credentials are required —
 * the atproto DID is stored as user metadata for future association.
 *
 * Failures are intentionally non-fatal: atproto auth is still the source of
 * truth. Errors are logged but never surfaced to the user.
 */
import {logger} from '#/logger'
import {supabase} from '#/lib/supabase'

/**
 * Called after a successful atproto login or account creation.
 * Signs into Supabase anonymously and tags the session with the atproto DID.
 */
export async function supabaseSignIn(atprotoDid: string): Promise<void> {
  try {
    // Check if there is already an active Supabase session for this DID.
    const {data: existing} = await supabase.auth.getSession()
    if (existing.session) {
      // Already signed in — nothing to do.
      return
    }

    const {error} = await supabase.auth.signInAnonymously({
      options: {
        data: {atproto_did: atprotoDid},
      },
    })

    if (error) {
      logger.warn('supabase-session: signIn failed', {message: error.message})
    }
  } catch (e: any) {
    logger.error('supabase-session: unexpected error during signIn', {
      message: e?.message,
    })
  }
}

/**
 * Called after atproto logout.
 * Signs out of Supabase so the anonymous session is cleared.
 */
export async function supabaseSignOut(): Promise<void> {
  try {
    const {error} = await supabase.auth.signOut()
    if (error) {
      logger.warn('supabase-session: signOut failed', {message: error.message})
    }
  } catch (e: any) {
    logger.error('supabase-session: unexpected error during signOut', {
      message: e?.message,
    })
  }
}
