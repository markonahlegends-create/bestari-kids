"use client";
import {useCallback,useEffect,useState} from 'react';
import {isRubric} from './rubrics';
import type {SubmissionCategory} from './supabase/database.types';
export function useRubricFilter(){const [rubric,setValue]=useState<SubmissionCategory|'all'>('all');useEffect(()=>{const sync=()=>{const v=new URLSearchParams(window.location.search).get('rubrik');setValue(isRubric(v)?v:'all');};void Promise.resolve().then(sync);window.addEventListener('popstate',sync);return()=>window.removeEventListener('popstate',sync);},[]);const setRubric=useCallback((value:string)=>{const v=isRubric(value)?value:'all';setValue(v);const url=new URL(window.location.href);if(v==='all')url.searchParams.delete('rubrik');else url.searchParams.set('rubrik',v);window.history.replaceState(null,'',url);window.dispatchEvent(new Event('workspaceviewchange'));},[]);return [rubric,setRubric] as const;}
