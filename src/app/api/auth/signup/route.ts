import { NextResponse } from 'next/server';

export async function POST(request: Request) {
  try {
    const { name, email, password, confirmPassword } = await request.json();
    
    // Basic validation
    if (password !== confirmPassword) {
      return NextResponse.json(
        { error: 'Passwords do not match' },
        { status: 400 }
      );
    }

    // TODO: In a real app, you would:
    // 1. Check if user already exists
    // 2. Hash the password (e.g., using bcrypt)
    // 3. Create the user in your database
    // 4. Generate a JWT token
    
    // For demo purposes, we'll just return a success response
    return NextResponse.json(
      { 
        message: 'Registration successful!',
        user: { name, email }
      },
      { status: 201 }
    );
    
  } catch (error) {
    console.error('Signup error:', error);
    return NextResponse.json(
      { error: 'An error occurred during registration' },
      { status: 500 }
    );
  }
}
