
import type { NextRequest } from 'next/server';
import { NextResponse } from 'next/server';

export async function middleware(request: NextRequest) {
  const path = request.nextUrl.pathname;
  const token = request.cookies.get('token')?.value;

  const isProtectedPath = path.startsWith('/dashboard');

  // If the user is not logged in and tries to access a protected route,
  // redirect them to the sign-in page.
  if (isProtectedPath && !token) {
    return NextResponse.redirect(new URL('/signin', request.nextUrl));
  }

  // Otherwise, allow the request to proceed.
  return NextResponse.next();
}

// It's crucial that this matcher includes all routes that need protection or redirection.
export const config = {
  matcher: ['/dashboard/:path*'],
};
