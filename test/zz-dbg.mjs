import {IPad} from './ipad.mjs';
const PNG='data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mNk+M9QDwADhgGAWjR9awAAAABJRU5ErkJggg==';
const d=await new IPad().open();await d.close();d.ls['mhiaudit.pack']=JSON.stringify({mhiProgramFile:1,brand:{logo:PNG,mark:PNG,implLogo:PNG,org:'O',prog:'P',impl:'I'}});await d.open();
const l=d.w.localStorage;for(let i=0;i<l.length;i++)console.log(l.key(i),l.getItem(l.key(i)).slice(0,120));console.log(d.$$('.plate').map(x=>x.parentElement.id+x.parentElement.className));await d.close();process.exit()
