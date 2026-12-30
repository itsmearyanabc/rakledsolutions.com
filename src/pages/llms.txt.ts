import { short } from '../lib/llms'; export const GET = () => new Response(short(), { headers: { 'Content-Type': 'text/plain; charset=utf-8' } });
