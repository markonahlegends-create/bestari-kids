import {chromium} from 'playwright';
import sc from '@sparticuz/chromium';
const args=[...sc.args.filter(a=>!a.includes('disable-web-security')&&!a.includes('allow-running-insecure-content')&&!a.startsWith('--use-gl=')&&!a.startsWith('--use-angle=')&&a!=='--in-process-gpu'),'--disable-gpu','--disable-software-rasterizer'];
const browser=await chromium.launch({executablePath:process.env.CHROMIUM_PATH??await sc.executablePath(),args,headless:true});
try{const page=await browser.newPage();await page.goto('file://'+process.cwd()+'/public/proposal-kerja-sama.html');await page.pdf({path:'public/proposal-kerja-sama-bestari-kids.pdf',format:'A4',printBackground:true});}finally{await browser.close();}
