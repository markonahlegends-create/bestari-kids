"use client";
import {useEffect} from "react";
import {getSupabaseBrowserClient} from "./supabase/client";
/** Clear sensitive page state by navigating away when the current account changes. */
export function usePrivateSession(){useEffect(()=>{let first:string|undefined;const c=getSupabaseBrowserClient();const {data:{subscription}}=c.auth.onAuthStateChange((event,session)=>{const id=session?.user.id;if(event==='SIGNED_OUT'){window.location.replace('/auth?mode=login');return;}if(first&&id&&first!==id){window.location.reload();return;}if(id)first=id;});return()=>subscription.unsubscribe();},[]);}
