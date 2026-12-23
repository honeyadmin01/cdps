"use client";
import {createClient} from "@/utils/supabase/client";
export default function ParentLogout(){return <button onClick={async()=>{await createClient().auth.signOut();location.assign("/login")}} className="text-sm text-gray-500 underline">Keluar</button>}
