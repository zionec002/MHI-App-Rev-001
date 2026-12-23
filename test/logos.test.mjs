// The partner logos come from the private program file. This checks where they show once it is loaded.
import test from 'node:test';import assert from 'node:assert/strict';import {IPad} from './ipad.mjs';
const PNG='data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mNk+M9QDwADhgGAWjR9awAAAABJRU5ErkJggg==';
test('Partner logos show after the program file is loaded, and not before',async()=>{
 const d=await new IPad().open();
 assert.equal(d.$$('.plate img').length,0,'a practice copy shows no partner logos');
 await d.close();
 d.ls['mhiaudit.pack']=JSON.stringify({mhiProgramFile:1,brand:{logo:PNG,mark:PNG,implLogo:PNG,org:'O',prog:'P',impl:'I'}});
 await d.open();
 assert.ok(d.$$('#band .plate img').length>=1,'the small banner shows them');
 assert.ok(d.w.localStorage.getItem('mhiaudit.pl'),'the loading screen remembers them');
 await d.close();
});
