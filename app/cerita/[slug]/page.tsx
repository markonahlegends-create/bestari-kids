import {redirect} from 'next/navigation';
// Old static reading pages no longer bypass CMS draft/delete decisions.
export default function LegacyStory(){redirect('/redaksi');}
