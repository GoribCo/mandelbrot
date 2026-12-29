import { BASE_PATH } from "@/lib/config/site";
import { OTHER_LANGS } from "@/lib/i18n/languages";

/**
 * Runs before the page is painted, so that a saved theme or text size never flashes. It also takes
 * people who chose another language from the English home page, where the installed app opens, to theirs.
 */
const SCRIPT = `try{var s=localStorage,p="fractal-charts-",d=document.documentElement,l=s.getItem(p+"lang"),a=location;
["theme","size","colours"].forEach(function(n){d.setAttribute("data-"+n,s.getItem(p+n)||"")});
if(a.pathname===${JSON.stringify(`${BASE_PATH}/`)}&&${JSON.stringify(OTHER_LANGS)}.indexOf(l)>-1)a.replace(a.pathname+l+"/"+a.search+a.hash)}catch(e){}`;

export function EarlyScript() {
  return <script dangerouslySetInnerHTML={{ __html: SCRIPT }} />;
}
