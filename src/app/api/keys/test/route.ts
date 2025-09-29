import { testAllKeys } from '@/lib/key-store';
import { NextResponse } from 'next/server';

export async function POST() {
    try {
        await testAllKeys();
        return NextResponse.json({ message: 'All keys tested.' });
    } catch (error: any) {
        return NextResponse.json({ error: error.message }, { status: 500 });
    }
}
