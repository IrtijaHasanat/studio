import { addApiKey, getApiKeys } from '@/lib/key-store';
import { NextResponse } from 'next/server';

export async function GET() {
  try {
    const keys = await getApiKeys();
    return NextResponse.json(keys);
  } catch (error: any) {
    return NextResponse.json({ error: error.message }, { status: 500 });
  }
}

export async function POST(request: Request) {
  try {
    const { key } = await request.json();
    if (typeof key !== 'string') {
      return NextResponse.json({ error: 'Invalid API key format.' }, { status: 400 });
    }
    const result = await addApiKey(key);
    if (!result.success) {
        return NextResponse.json({ error: result.message }, { status: 400 });
    }
    return NextResponse.json({ message: 'API key added.' }, { status: 201 });
  } catch (error: any) {
    return NextResponse.json({ error: error.message }, { status: 500 });
  }
}
