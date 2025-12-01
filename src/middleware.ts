import { NextResponse } from 'next/server';
import type { NextRequest } from 'next/server';
import jwt from 'jsonwebtoken';

const JWT_SECRET = process.env.JWT_SECRET || 'your-secret-key';
const isDev = process.env.NODE_ENV === 'development';

export function middleware(request: NextRequest) {
  const path = request.nextUrl.pathname;
  
  // Public paths that don't require authentication
  const publicPaths = [
    '/login', 
    '/register', 
    '/unauthorized',
    '/api/auth',
    '/_next',
    '/favicon.ico',
    '/_vercel/insights/script.js',
    '/_vercel/insights/view',
    '/_next/static',
    '/_next/image',
    '/public',
    '/api/trpc',
    '/__nextjs_original-stack-frame',
    '/__nextjs_router-state'
  ];
  
  // Allow all API routes in development
  if (isDev && path.startsWith('/api/')) {
    return NextResponse.next();
  }
  
  // Allow public paths
  if (publicPaths.some(p => path.startsWith(p))) {
    return NextResponse.next();
  }

  // Get token from cookies or headers
  const token = request.cookies.get('authToken')?.value || 
               request.headers.get('authorization')?.split(' ')[1];
  
  // In development, allow access to all routes
  if (isDev) {
    const response = NextResponse.next();
    // If we have a token, set it in the response for development
    if (token) {
      response.cookies.set({
        name: 'authToken',
        value: token,
        httpOnly: true,
        secure: false, // Allow non-HTTPS in development
        sameSite: 'lax',
        path: '/',
      });
    }
    return response;
  }
  
  // Production authentication logic
  if (!token) {
    const loginUrl = new URL('/login', request.url);
    loginUrl.searchParams.set('redirect', path);
    
    const response = NextResponse.redirect(loginUrl);
    response.cookies.delete('authToken');
    return response;
  }

  // Verify the token
  try {
    const payload = jwt.verify(token, JWT_SECRET) as {
      userId: string;
      email: string;
      role: string;
      name: string;
    };

    // Handle role-based redirection for root path
    if (path === '/') {
      let redirectPath = '/';
      if (payload.role === 'loader' || payload.role === 'admin') {
        redirectPath = '/loader';
      } else if (payload.role === 'unloader') {
        redirectPath = '/unloader';
      }
      return NextResponse.redirect(new URL(redirectPath, request.url));
    }

    // Check role-based access for protected routes
    if (path.startsWith('/loader') && !['loader', 'admin'].includes(payload.role)) {
      return NextResponse.redirect(new URL('/unauthorized', request.url));
    }
    
    if (path.startsWith('/unloader') && payload.role !== 'unloader') {
      return NextResponse.redirect(new URL('/unauthorized', request.url));
    }

    // Add user info to request headers
    const requestHeaders = new Headers(request.headers);
    requestHeaders.set('x-user-id', payload.userId);
    requestHeaders.set('x-user-role', payload.role);

    return NextResponse.next({
      request: {
        headers: requestHeaders,
      },
    });

  } catch (error) {
    console.error('Token verification failed:', error);
    const loginUrl = new URL('/login', request.url);
    loginUrl.searchParams.set('error', 'invalid_token');
    
    const response = NextResponse.redirect(loginUrl);
    response.cookies.delete('authToken');
    return response;
  }
}

export const config = {
  matcher: [
    /*
     * Match all request paths except for the ones starting with:
     * - api (API routes)
     * - _next/static (static files)
     * - _next/image (image optimization files)
     * - favicon.ico (favicon file)
     * - public folder
     */
    '/((?!api|_next/static|_next/image|favicon.ico|public).*)',
  ],
};
