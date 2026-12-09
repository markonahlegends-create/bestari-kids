import {readFile} from 'node:fs/promises';
import path from 'node:path';
export const runtime='nodejs';
// Preserve old share-image URLs while serving the real, uncropped Bestari Kids logo.
export async function GET(){const image=await readFile(path.join(process.cwd(),'public/brand/share-logo-v2.png'));return new Response(image,{headers:{'Content-Type':'image/png','Cache-Control':'public, max-age=3600'}});}
