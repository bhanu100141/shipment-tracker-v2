import { NextResponse } from 'next/server';
import jwt from 'jsonwebtoken';

// Mock user database - In production, replace with actual database queries
const users = [
  {
    id: '1',
    email: 'admin@example.com',
    password: 'admin123', // In production, store hashed passwords
    role: 'admin',
    name: 'Admin User'
  },
  {
    id: '2',
    email: 'loader@example.com',
    password: 'loader123', // In production, store hashed passwords
    role: 'loader',
    name: 'Loader User'
  },
  {
    id: '3',
    email: 'unloader@example.com',
    password: 'unloader123', // In production, store hashed passwords
    role: 'unloader',
    name: 'Unloader User'
  }
];

const JWT_SECRET = process.env.JWT_SECRET || 'your-secret-key';
const JWT_EXPIRES_IN = '8h';

export async function POST(request: Request) {
  try {
    const { email, password } = await request.json();
    
    // Input validation
    if (!email || !password) {
      return NextResponse.json(
        { error: 'Email and password are required' },
        { status: 400 }
      );
    }

    // Find user by email
    const user = users.find(u => u.email === email);
    
    // In production, use bcrypt to compare hashed passwords
    if (!user || user.password !== password) {
      return NextResponse.json(
        { error: 'Invalid email or password' },
        { status: 401 }
      );
    }

    // Generate JWT token
    const token = jwt.sign(
      { 
        userId: user.id,
        email: user.email,
        role: user.role,
        name: user.name
      },
      JWT_SECRET,
      { expiresIn: JWT_EXPIRES_IN }
    );
    
    // Return user data (excluding password)
    const { password: _, ...userData } = user;
    
    // Create response with user data
    const response = NextResponse.json(
      { 
        user: userData, 
        token 
      },
      { 
        status: 200,
        headers: {
          'Cache-Control': 'no-store, max-age=0',
          'Pragma': 'no-cache'
        }
      }
    );

    // Set HTTP-only cookie with secure settings
    const cookieOptions = {
      httpOnly: true,
      secure: process.env.NODE_ENV === 'production',
      sameSite: 'lax' as const,
      maxAge: 60 * 60 * 8, // 8 hours
      path: '/',
      domain: 'localhost'
    };

    // Set the cookie in the response
    response.cookies.set('authToken', token, cookieOptions);
    
    console.log('Login successful for user:', user.email, 'role:', user.role);
    console.log('Cookie set with options:', JSON.stringify(cookieOptions, null, 2));
    
    return response;
  } catch (error) {
    console.error('Login error:', error);
    return NextResponse.json(
      { 
        error: error instanceof Error ? error.message : 'An unknown error occurred',
        details: process.env.NODE_ENV === 'development' ? error : undefined
      },
      { status: 500 }
    );
  }
}
