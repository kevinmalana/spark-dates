import { NextResponse } from 'next/server'
import type { NextRequest } from 'next/server'

// Public host routes that don't need auth
const PUBLIC_HOST_ROUTES = [
  '/host/login',
  '/host/signup',
  '/host/create',
]

export async function proxy(request: NextRequest) {
  const pathname = request.nextUrl.pathname

  // Only process /host/* routes
  if (!pathname.startsWith('/host/')) {
    return NextResponse.next()
  }

  // Allow public host routes
  if (PUBLIC_HOST_ROUTES.some(route => pathname.startsWith(route))) {
    return NextResponse.next()
  }

  // Protected routes — client-side auth check handles redirects
  // Don't do server-side token verification here (causes redirect loops
  // when cookie format doesn't match what Supabase expects)
  return NextResponse.next()
}

export const config = {
  matcher: ['/host/:path*'],
}
