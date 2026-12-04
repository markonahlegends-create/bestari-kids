import type {SubmissionCategory} from './supabase/database.types';
/** Canonical participant rubrics; values match the existing database enum. */
export const RUBRICS=['Puisi','Cerpen','Jurnalistik','Visual Art','Gambar Mewarnai','Komik','Poster'] as const satisfies readonly SubmissionCategory[];
export function isRubric(value:unknown):value is SubmissionCategory{return typeof value==='string'&&RUBRICS.some(r=>r===value);}
export function rubricHref(path:string,rubric:SubmissionCategory,params:Record<string,string>={}){return `${path}?${new URLSearchParams({...params,rubrik:rubric})}`;}
