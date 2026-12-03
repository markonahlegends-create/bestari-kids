"use client";
import {useCallback,useEffect,useState} from 'react';
/** Bookmarkable in-page workspaces with browser Back/Forward support. */
export function useWorkspaceView(initial:string,allowed:readonly string[],parameter='view'){
 const [view,setValue]=useState(initial);
 const keys=allowed.join(',');
 useEffect(()=>{const sync=()=>{const value=new URL(window.location.href).searchParams.get(parameter);setValue(value&&keys.split(',').includes(value)?value:initial);};window.addEventListener('popstate',sync);void Promise.resolve().then(sync);return()=>window.removeEventListener('popstate',sync);},[initial,keys,parameter]);
 const setView=useCallback((value:string)=>{if(!keys.split(',').includes(value))return;setValue(value);const url=new URL(window.location.href);url.searchParams.set(parameter,value);url.hash='';window.history.pushState(null,'',url);window.dispatchEvent(new Event('workspaceviewchange'));},[keys,parameter]);
 return [view,setView] as const;
}
