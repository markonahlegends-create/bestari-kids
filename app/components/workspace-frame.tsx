"use client";
import Link from 'next/link';
import {usePathname} from 'next/navigation';
import {useEffect,useState} from 'react';
import {BarChart3,ShieldCheck,FilePenLine,UsersRound,Megaphone,Mail,UserRound,ArrowUpRight,Handshake} from 'lucide-react';
import Brand from './brand';
export default function WorkspaceFrame({children}:{children:React.ReactNode}){
 const path=usePathname();const admin=path.startsWith('/admin');const [search,setSearch]=useState('');
 useEffect(()=>{const sync=()=>setSearch(window.location.search);void Promise.resolve().then(sync);window.addEventListener('popstate',sync);window.addEventListener('workspaceviewchange',sync);return()=>{window.removeEventListener('popstate',sync);window.removeEventListener('workspaceviewchange',sync);};},[path]);
 const items=admin?[
 {href:'/admin',label:'Moderasi karya',icon:ShieldCheck,group:'REDAKSI'},
 {href:'/admin/kelola?tab=stats',label:'Statistik & laporan',icon:BarChart3,group:''},
 {href:'/admin/kelola?tab=editorial',label:'Pos / Artikel',icon:FilePenLine,group:''},
 {href:'/admin/komik',label:'Komik',icon:FilePenLine,group:''},
 {href:'/admin/lomba',label:'Info Lomba',icon:FilePenLine,group:''},
 {href:'/admin/peserta',label:'Review peserta',icon:UsersRound,group:'PENGELOLAAN'},
 {href:'/admin/kelola?tab=users',label:'Direktori akun',icon:UserRound,group:''},
 {href:'/admin/kelola?tab=ads',label:'Iklan & mitra',icon:Megaphone,group:''},
 {href:'/admin/kelola?tab=forms',label:'Kiriman Google Form',icon:FilePenLine,group:''},
 {href:'/admin/kelola?tab=inquiries',label:'Permintaan kerja sama',icon:Handshake,group:''},
 {href:'/dashboard/profil',label:'Profil saya',icon:UserRound,group:'AKUN'}
 ]:[
 {href:'/kirim-karya',label:'Penerimaan bahan via Form',icon:FilePenLine,group:'REDAKSI'},
 {href:'/dashboard/profil',label:'Profil akun',icon:UserRound,group:''}
 ];
 const isActive=(href:string)=>{const [p,q]=href.split('?');if(p!==path)return false;if(!q)return true;const param=admin?'tab':'view';return new URLSearchParams(q).get(param)===(new URLSearchParams(search).get(param)??(admin?'stats':'ringkasan'));};
 const wordpress=path==='/admin/komik'||path==='/admin/lomba'||(path==='/admin/kelola'&&new URLSearchParams(search).get('tab')==='editorial');
 const active=items.find(i=>isActive(i.href));
 return <div className={"studio-shell"+(wordpress?" wp-workspace":"")}><a className="skip-link" href="#studio-content">Lewati navigasi ruang kerja</a><aside className="studio-sidebar"><div className="studio-identity"><Brand/><span>{admin?'MEJA REDAKSI':'RUANG KREATIF'}</span></div><nav aria-label={admin?'Navigasi ruang kerja admin':'Navigasi ruang kerja pengguna'}>{items.map(({href,label,icon:Icon,group})=><div key={href}>{group&&<h2>{group}</h2>}<a href={href} aria-current={isActive(href)?'page':undefined}><Icon size={18}/><span>{label}</span></a></div>)}</nav><div className="studio-sidebar-end"><Link href="/">Lihat magazine <ArrowUpRight size={16}/></Link><Link href="/kontak">Hubungi redaksi <Mail size={15}/></Link><p>Seni, cerita, budaya.<br/>Satu ruang untuk tumbuh bersama.</p></div></aside><div className="studio-body"><header className="studio-topbar"><div><small>BESTARI KIDS / {admin?'ADMIN':'PENGGUNA'}</small><strong>{active?.label??'Ruang kerja'}</strong></div><div><Link href={admin?'/dashboard':'/admin'}>{admin?'Akun saya':'Akses pengelola'}</Link><Link className="studio-public-link" href="/">Buka magazine <ArrowUpRight size={15}/></Link></div></header><div className="studio-intro"><span>{admin?'PENGELOLAAN & PUBLIKASI':'BELAJAR & BEREKSPRESI'}</span><h1>{admin?'Di balik setiap cerita yang terbit.':'Tempat ide bertumbuh menjadi karya.'}</h1><p>{admin?'Tinjau karya, rawat komunitas, dan kelola publikasi dengan cermat.':'Pantau kiriman, baca catatan redaksi, dan kelola peserta dampingan Anda.'}</p></div><div id="studio-content" className="studio-content">{children}</div><footer className="studio-footer"><span>Bestari Kids · Ruang kerja {admin?'redaksi':'pengguna'}</span><Link href="/kontak">Bantuan & kontak →</Link></footer></div></div>;
}
