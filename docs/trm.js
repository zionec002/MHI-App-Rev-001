// IL TRM v15.0 (2027) savings engine — a direct port of the "9 Summary" + "TRM" tabs of the
// MHI Field Audit Workbook (iPad). Every constant below is copied from the workbook's TRM tab,
// with the TRM section and page it cites. Zones are 1–5 (1 Rockford … 5 Marion), index 0 unused.
window.TRM=(()=>{
const COUNTY={"Adams":[3,3],"Alexander":[5,5],"Bond":[3,4],"Boone":[1,1],"Brown":[3,3],"Bureau":[2,2],"Calhoun":[3,3],"Carroll":[2,1],"Cass":[3,3],"Champaign":[3,3],"Christian":[3,3],"Clark":[3,3],"Clay":[3,4],"Clinton":[4,4],"Coles":[3,3],"Cook":[2,2],"Crawford":[3,3],"Cumberland":[3,3],"DeKalb":[2,1],"De Witt":[3,3],"Douglas":[3,3],"DuPage":[2,2],"Edgar":[3,3],"Edwards":[4,4],"Effingham":[3,3],"Fayette":[3,4],"Ford":[3,3],"Franklin":[4,4],"Fulton":[3,3],"Gallatin":[4,4],"Greene":[3,3],"Grundy":[2,2],"Hamilton":[4,4],"Hancock":[3,3],"Hardin":[4,5],"Henderson":[2,2],"Henry":[2,2],"Iroquois":[2,2],"Jackson":[4,4],"Jasper":[3,3],"Jefferson":[4,4],"Jersey":[3,4],"Jo Daviess":[1,1],"Johnson":[4,5],"Kane":[2,1],"Kankakee":[2,2],"Kendall":[2,2],"Knox":[2,2],"Lake":[2,1],"LaSalle":[2,2],"Lawrence":[4,4],"Lee":[2,2],"Livingston":[2,2],"Logan":[3,3],"Macon":[3,3],"Macoupin":[3,4],"Madison":[4,4],"Marion":[4,4],"Marshall":[2,2],"Mason":[3,3],"Massac":[5,5],"McDonough":[3,3],"McHenry":[2,1],"McLean":[3,3],"Menard":[3,3],"Mercer":[2,2],"Monroe":[4,4],"Montgomery":[3,4],"Morgan":[3,3],"Moultrie":[3,3],"Ogle":[2,1],"Peoria":[2,2],"Perry":[4,4],"Piatt":[3,3],"Pike":[3,3],"Pope":[4,5],"Pulaski":[5,5],"Putnam":[2,2],"Randolph":[4,5],"Richland":[4,4],"Rock Island":[2,2],"Saline":[4,4],"Sangamon":[3,3],"Schuyler":[3,3],"Scott":[3,3],"Shelby":[3,3],"St. Clair":[4,4],"Stark":[2,2],"Stephenson":[1,1],"Tazewell":[3,3],"Union":[5,5],"Vermilion":[3,3],"Wabash":[4,4],"Warren":[2,2],"Washington":[4,4],"Wayne":[4,4],"White":[4,4],"Whiteside":[2,2],"Will":[2,2],"Williamson":[4,4],"Winnebago":[1,1],"Woodford":[2,2]}; // county → [heating zone, cooling zone]
const T={
 EFLH:[0,1022,976,836,645,656],            // §5.3.7 gas furnace EFLH
 AFUE_EX:.644, AFUE_EFF:.96, DER_FB:.064, DER_FE:.064, CAP_F:67200,   // §5.3.7
 FLHC:[0,547,709,779,1082,956], SEER_EX:9.2, SEER_EFF:17, DER_CB:.1, DER_CE:.1, CAP_C:24000, // §5.3.3
 RAC_N:3, RAC_CAP:8500, RAC_CEER:9.8, AGE:.01, AGE_MAX:30, S2:.95,
 BPM:[null,[247,229,210,223],[245,230,208,222],[249,231,203,221],[247,235,196,222],[242,231,196,219]], // §5.3.5 kWh/ton [ASHP,CAC,none,unknown]
 T1:2,T2:3,T3:4,
 FLHH:[0,1924,1726,1708,1195,1270], HCADJ:[0,.77,.77,.91,.91,.91], HLF:1, PDADJ:1, DER_HB:.1, DER_HE:.1, // §5.3.1
 HSPF_EXHP:4.91, HSPF_ER:3.41, HSPF_EFF:7.8, SEER_HPEFF:15.2, FE_EX:.0314, RAC_N1:1, PCT_ELEC:.5,
 CEER_EX:10.9,                               // §5.1.7
 TS_HR_MAN:.102, TS_HR_PROG:.071, TS_HR_UNK:.08, TS_HF:.83, TS_ISR:1, TS_CR:.084, TS_CAP:24000, TS_ETA:9.7, KWH_TH:29.3, // §5.3.16
 TS_GAS:[0,1052,1005,861,664,676], TS_ER:[0,21748,20777,17794,13726,13970], TS_HP:[0,12793,12222,10467,8074,8218],
 WH_GPD:17.6, WH_HH:2.76, WH_TOUT:125, WH_TIN:50.7, WH_LF:.22, WH_COPC:2.8, WH_COPH:1.74, WH_ETAH:.68, WH_DEH:72, WH_UEF:3.3, // §5.4.3
 FAN_CONT:164.6, FAN_STD:26.9,               // §5.3.9
 BPM_HEAT:[0,61,59,50,39,39],                // §5.3.5 heating penalty kWh/ton
 CDD:[0,877,1047,1183,1641,1450], HDD:[0,5230,4798,4266,3188,3390], NCOOL:[0,39.5,38.9,41.2,40.4,43.6], NHEAT:[0,23.8,23.9,24.2,25.4,27.8], LM:[0,3.3,3.2,3.7,3.6,3.7], // §5.6.1
 DUA:.9, LF_RAC:.41, ETAH_GAS:.72, DIST:.85, COP_HP:1.62, AS_ADJC:1.14, AS_ADJG:.76, AS_ADJF:1.13,
 FL_R0:2.61, FL_ADJC:.75, FL_ADJH:.63,      // §5.6.3
 AT_FF:.07, AT_ADJC:1.14, AT_ADJE:.63, AT_ADJG:.76, AT_ADJF:1.13, // §5.6.5
 DE_CA:.94, DE_HA:.92, DE_CB:.78, DE_CBP:.76, DE_CBA:.93, DE_CBPA:.91, DE_HB:.8, DE_HBP:.74, DE_HBA:.9, DE_HBPA:.82, TRF:.92, // §5.3.4
 IQ:true, IE:1.1
};
const n=v=>{const x=parseFloat(String(v??'').replace(/,/g,''));return isFinite(x)?x:0};
// map the app's answers to the workbook's lists
function inputs(j){const v=j.v,L=j.scope||[];const q=c=>L.filter(l=>l.code===c).reduce((s,l)=>s+n(l.q),0);const has=re=>L.some(l=>re.test(l.code)&&n(l.q)>0);
 const heat={'Natural gas furnace':'Natural Gas Furnace','Propane furnace':'Propane Furnace','Electric furnace':'Central Electric Resistance','Baseboard electric':'Baseboard Electric Resistance','Air source heat pump':'ASHP','None':'NA'}[v.heat]||'';
 const cool={'None':'NA','Central AC':'CAC','Heat pump':'ASHP','Window unit(s)':n(v.wincount)>1?'2+ Window Units':'Window Unit'}[v.cool]||'';
 const z=COUNTY[v.county]||[];const yr=n(String(v.adate||'').slice(0,4))||new Date().getFullYear();
 const att=L.find(l=>/^EE-ATT/.test(l.code)&&n(l.q)>0);
 return{v,L,q,has,heat,cool,hz:z[0]||0,cz:z[1]||0,yr,att};}
// method 'aleet' matches how ALEET credits each measure: each measure stands alone
// (no envelope-before-HVAC interaction), belly is deemed from R-0 to R-30, duct sealing carries no savings.
function calc(j,opt){const M=(opt&&opt.method)||'aleet',AL=M==='aleet';const I=inputs(j),{v,q,has,heat,cool,hz,cz,yr}=I;const out={zones:{hz,cz},lines:{},notes:[],trace:{},method:M};
 if(!hz||!cz){out.notes.push('Pick the county (Job step) to set the TRM heating and cooling zones.');return out}
 const tr=(k,rows)=>{out.trace[k]=rows};
 // shared
 const fossil=/Natural Gas Furnace|Propane Furnace/.test(heat)?1:0, elec=/ASHP|Electric Resistance/.test(heat)?1:0, ffur=fossil, efur=heat==='Central Electric Resistance'?1:0;
 const hasCool=!cool||cool==='NA'?0:1, lfc=/Window/.test(cool)?T.LF_RAC:1;
 const afueRaw=n(v.afue);const ageH=n(v.hyear)?Math.min(T.AGE_MAX,Math.max(0,yr-n(v.hyear))):0;
 const afueEx=(afueRaw>0?afueRaw/(afueRaw>1?100:1):T.AFUE_EX)*(1-T.AGE*(n(v.hyear)?ageH:0));
 const seerRaw=n(v.seer);const ageC=n(v.cyear)?Math.min(T.AGE_MAX,Math.max(0,yr-n(v.cyear))):0;
 const seerEx=(seerRaw>0?seerRaw*T.S2:T.SEER_EX)*(1-T.AGE*ageC);
 const etaC=lfc<1?T.CEER_EX:seerEx*T.DIST, etaHg=afueRaw>0?afueEx*T.DIST:T.ETAH_GAS, etaHe=heat==='ASHP'?T.COP_HP:1;
 const attic=!!I.att, asIn=has(/^EE-AS$/);const ie=(!AL&&attic&&asIn&&T.IQ)?T.IE:1;
 // ---- Air sealing §5.6.1
 const c50=n(v.cfm_pre), c50a=n(v.cfm_post)>0?n(v.cfm_post):c50-q('EE-AS'), red=asIn?Math.max(0,c50-c50a):0;
 const asC=red?(red/T.NCOOL[cz])*1440*T.CDD[cz]*T.DUA*lfc*.018/(1000*etaC)*T.LM[cz]*(attic?T.AS_ADJC:1)*hasCool*ie:0;
 const asE=red?(red/T.NHEAT[hz])*1440*T.HDD[hz]*.018/(etaHe*3412)*elec:0;
 const asG=red?(red/T.NHEAT[hz])*1440*T.HDD[hz]*.018/(etaHg*100000)*(attic?T.AS_ADJG:1)*fossil*ie:0;
 const asF=(asG*ffur*T.FE_EX*T.KWH_TH+asE*efur*T.FE_EX)*(attic?T.AS_ADJF:1);
 if(asIn){out.lines['EE-AS']={kwh:asC+asE+asF,thm:asG,ref:'§5.6.1'};tr('EE-AS',[['CFM50 existing → after',`${c50} → ${Math.round(c50a)}${n(v.cfm_post)>0?' (final test)':' (estimated)'}`],['ΔCFM50',Math.round(red)],['Cooling kWh',asC],['Electric heat kWh',asE],['Gas heat therms',asG],['Furnace fan kWh',asF],['Attic in scope (ADJ) · IQ IE',`${attic?'yes':'no'} · ×${ie}`]])}
 // ---- Belly §5.6.3
 const bA=q('EE-BELLY');let blC=0,blE=0,blG=0,blF=0;
 if(bA>0){const r0=T.FL_R0+(AL?0:n(v.bellyR)),r1=T.FL_R0+(AL?30:Math.max(n(v.bellyR),n(v.bellyRpost)||30));const du=(1/r0-1/r1)*bA;
  blC=du*24*T.CDD[cz]*T.DUA*lfc/(1000*etaC)*T.FL_ADJC*hasCool;blE=du*24*T.HDD[hz]/(3412*etaHe)*T.FL_ADJH*elec;blG=du*24*T.HDD[hz]/(100000*etaHg)*T.FL_ADJH*fossil;blF=blG*ffur*T.FE_EX*T.KWH_TH+blE*efur*T.FE_EX;
  out.lines['EE-BELLY']={kwh:blC+blE+blF,thm:blG,ref:'§5.6.3'};tr('EE-BELLY',[['Area',bA+' sq ft'],['R assembly before → after',`${r0.toFixed(2)} → ${r1.toFixed(2)} (2.61 MH floor + insulation${AL?'; deemed R-0 → R-30 as ALEET credits it':''})`],['ΔU × area',du],['Cooling kWh',blC],['Electric heat kWh',blE],['Gas heat therms',blG],['Furnace fan kWh',blF]])}
 // ---- Attic §5.6.5
 let atC=0,atE=0,atG=0,atF=0;
 if(attic){const A=n(I.att.q),ro=Math.max(3,n(v.attR)),rn=n(v.attRpost)||(v.era==='Pre-HUD'?30:38);const du=rn<=ro?0:(1/ro-1/rn)*A*(1-T.AT_FF);
  atC=du*24*T.CDD[cz]*T.DUA*lfc/(1000*etaC)*T.AT_ADJC*hasCool*ie;atE=du*24*T.HDD[hz]/(3412*etaHe)*T.AT_ADJE*elec;atG=du*24*T.HDD[hz]/(100000*etaHg)*T.AT_ADJG*fossil*ie;atF=(atG*ffur*T.FE_EX*T.KWH_TH+atE*efur*T.FE_EX)*T.AT_ADJF;
  out.lines[I.att.code]={kwh:atC+atE+atF,thm:atG,ref:'§5.6.5'};tr(I.att.code,[['Area',A+' sq ft'],['R old → new',`R-${ro} → R-${rn}${n(v.attRpost)?'':' (target by HUD era)'}`],['ΔU × area (less 7% framing)',du],['Cooling kWh',atC],['Electric heat kWh',atE],['Gas heat therms',atG],['Furnace fan kWh',atF]])}
 // ---- Ducts §5.3.4 Method 3 (mobile home defaults)
 let dC=0,dE=0,dG=0,dF=0;const dCode=['RCM-DPKG','RCM-DRUN','RCM-PLEN','RCM-XOVER'].find(c=>q(c)>0);
 if(dCode){const poor=v.belly==='Poor';const deC=asIn?(poor?T.DE_CBPA:T.DE_CBA):(poor?T.DE_CBP:T.DE_CB),deH=asIn?(poor?T.DE_HBPA:T.DE_HBA):(poor?T.DE_HBP:T.DE_HB);
  const capC=n(v.ccap)>0?n(v.ccap):T.CAP_C,capH=n(v.hinput)>1000?n(v.hinput):T.CAP_F;
  dC=(T.DE_CA-deC)/T.DE_CA*T.FLHC[cz]*capC*hasCool*(lfc<1?0:1)/1000/seerEx;dE=(T.DE_HA-deH)/T.DE_HA*T.FLHH[hz]*capH*T.TRF*elec/etaHe/3412;dG=(T.DE_HA-deH)/T.DE_HA*T.EFLH[hz]*capH*T.TRF*fossil/T.DE_HA/100000;dF=dG*ffur*T.FE_EX*T.KWH_TH;
  if(AL){dC=dE=dG=dF=0}
  out.lines[dCode]={kwh:dC+dE+dF,thm:dG,ref:AL?'ALEET: no savings claimed':'§5.3.4'};tr(dCode,[['Distribution efficiency before (cool / heat)',`${deC} / ${deH}${poor?' (very poor belly)':''}${asIn?' with air sealing':''}`],['After (MH default)',`${T.DE_CA} / ${T.DE_HA}`],['Cooling kWh (central only)',dC],['Electric heat kWh',dE],['Gas heat therms',dG],['Furnace fan kWh',dF]])}
 // ---- HVAC after envelope
 const capH0=n(v.hinput)>1000?n(v.hinput):T.CAP_F;const baseG=fossil?T.EFLH[hz]*capH0/100000:0,baseE=elec?T.FLHH[hz]*capH0/3412/etaHe:0;
 const envH=fossil?asG+blG+atG+dG:asE+blE+atE+dE;const hRed=AL?0:Math.min(.5,Math.max(0,fossil?(baseG>0?envH/baseG:0):(baseE>0?envH/baseE:0)));
 const capC0=n(v.ccap)>0?n(v.ccap):T.CAP_C;const baseC=hasCool?T.FLHC[cz]*capC0/1000/etaC:0;const cRed=AL?0:Math.min(.5,Math.max(0,baseC>0?(asC+blC+atC+dC)/baseC:0));
 out.reduction={heat:hRed,cool:cRed};
 const qi=v.qi==='Yes';
 // ---- Furnace §5.3.7 + BPM §5.3.5
 const fCode=['HVAC-F40','HVAC-F60','HVAC-F70'].find(c=>q(c)>0);
 if(fCode){const cap={'HVAC-F40':40000,'HVAC-F60':60000,'HVAC-F70':70000}[fCode],afR=n(v.newafue),afN=afR>0?afR/(afR>1?100:1):T.AFUE_EFF;
  let th=cap*T.EFLH[hz]*((afN*(1-(qi?0:T.DER_FE)))/(afueEx*(1-T.DER_FB))-1)/100000*(1-hRed);
  const tons=n(v.ccap)>0?n(v.ccap)/12000:cap<70000?T.T1:cap<90000?T.T2:T.T3;const col=/ASHP/.test(cool)?0:cool==='CAC'?1:(cool==='NA'||/Window/.test(cool))?2:3;
  const bk=tons*T.BPM[hz][col];const bt=-T.BPM_HEAT[hz]*((cool==='NA'||/Window/.test(cool))?3:tons)*.03412/afN;
  if(!/Natural Gas/.test(heat))out.notes.push('Furnace savings use the existing furnace as baseline; the existing furnace here is not natural gas — check eligibility.');
  out.lines[fCode]={kwh:bk,thm:th+bt,ref:'§5.3.7 + §5.3.5'};tr(fCode,[['Input',cap+' Btu/h'],['AFUE existing (age-derated) → new',`${(afueEx*100).toFixed(1)}% → ${(afN*100).toFixed(0)}%${afR>0?'':' (TRM default)'}`],['EFLH zone '+hz,T.EFLH[hz]],['Envelope heating reduction',`${(hRed*100).toFixed(1)}% (cap 50%)`],['Furnace therms',th],['BPM blower kWh',bk],['Blower heating penalty therms',bt],['Quality installation',qi?'verified (no efficient derate)':'not verified (6.4% derate)']])}
 // ---- ASHP §5.3.1
 const hp=['HVAC-HP15','HVAC-HP20','HVAC-HP25','HVAC-HP30'].find(c=>q(c)>0);
 if(hp){const tons={'HVAC-HP15':1.5,'HVAC-HP20':2,'HVAC-HP25':2.5,'HVAC-HP30':3}[hp],capH=n(v.hpcaph)>0?n(v.hpcaph):tons*12000,capC=n(v.hpcapc)>0?n(v.hpcapc):tons*12000,seer=n(v.hpseer)>0?n(v.hpseer):T.SEER_HPEFF,hspf=n(v.hphspf)>0?n(v.hphspf):T.HSPF_EFF,der=qi?0:T.DER_HE;
  const win=/Window/.test(cool);const bC=win?T.FLHC[cz]*T.RAC_CAP*(cool==='Window Unit'?T.RAC_N1:T.RAC_N)/T.CEER_EX/1000:(cool==='NA'?0:T.FLHC[cz]*capC/(seerEx*(1-T.DER_CB))/1000);
  const eC=win?T.FLHC[cz]*T.RAC_CAP*(cool==='Window Unit'?T.RAC_N1:T.RAC_N)/(seer*(1-der))/1000:T.FLHC[cz]*capC/(seer*(1-der))/1000;
  const cI=(bC-eC)*(1-cRed);const load=T.FLHH[hz]*capH*T.HLF*(1-hRed);
  const base=fossil?(heat==='Propane Furnace'?'Propane fuel switch':'Gas fuel switch'):heat==='ASHP'?'Heat pump':/Resistance/.test(heat)?'Resistance':'No existing heat';
  let hI=0;if(base==='Heat pump'||base==='Resistance')hI=load*(1/((base==='Heat pump'?T.HSPF_EXHP:T.HSPF_ER)*T.HCADJ[hz]*(1-T.DER_HB))-1/(hspf*T.HCADJ[hz]*(1-der)))/1000;
  const ff=heat==='Central Electric Resistance'?hI*T.FE_EX:0;
  const gas=/fuel switch/.test(base)?load/afueEx/1e6:0,fan=gas>0?gas*T.FE_EX:0,used=gas>0?load/(hspf*T.HCADJ[hz]*T.PDADJ*(1-der))/1000*3412/1e6:0,site=gas>0?gas+fan-used+cI*3412/1e6:0;
  const share=base==='Propane fuel switch'?1:/^Ameren gas & electric/i.test(v.service||'')?T.PCT_ELEC:/^Ameren gas only/i.test(v.service||'')?0:1;
  const kwh=gas===0?cI+hI+ff:Math.max(site,0)*share*1e6/3412,thm=gas===0?0:Math.max(site,0)*(1-share)*10;
  if(gas>0&&site<=0)out.notes.push('Heat pump fuel switch shows no site-energy savings — it would not qualify as modeled.');
  out.lines[hp]={kwh,thm,ref:'§5.3.1'};tr(hp,[['Size',`${tons} ton · heat ${capH} / cool ${capC} Btu/h · SEER2 ${seer} · HSPF2 ${hspf}${n(v.hpseer)>0&&n(v.hphspf)>0?'':' (program defaults where blank)'}`],['Heating baseline',base],['Cooling impact kWh',cI],['Heat load displaced Btu',load],['Heating impact kWh',hI],['Fuel switch: gas replaced / HP used MMBtu',gas?`${gas.toFixed(2)} / ${used.toFixed(2)}`:'—'],['Site savings MMBtu · share as kWh',gas?`${site.toFixed(2)} · ${share*100}%`:'—']])}
 // ---- Smart thermostat §5.3.16
 if(q('HVAC-TSTAT')>0){const hr=v.tstat==='Manual'?T.TS_HR_MAN:v.tstat==='Programmable'?T.TS_HR_PROG:v.tstat==='Smart'?0:T.TS_HR_UNK;
  const g=fossil?T.TS_GAS[hz]*hr*T.TS_HF*T.TS_ISR*(1-hRed):0;const e=(heat==='ASHP'?T.TS_HP[hz]:/Resistance/.test(heat)?T.TS_ER[hz]:0)*hr*T.TS_HF*T.TS_ISR*(1-hRed);
  const f=ffur?g*T.FE_EX*T.KWH_TH:efur?e*T.FE_EX:0;const c=/ASHP|CAC/.test(cool)?T.FLHC[cz]*(n(v.ccap)>0?n(v.ccap):T.TS_CAP)/(seerRaw>0?seerEx*.85:T.TS_ETA)/1000*T.TS_CR*T.TS_ISR*(1-cRed):0;
  out.lines['HVAC-TSTAT']={kwh:e+f+c,thm:heat==='Propane Furnace'?0:g,ref:'§5.3.16'};tr('HVAC-TSTAT',[['Existing thermostat → heating reduction',`${v.tstat||'unknown'} → ${(hr*100).toFixed(1)}%`],['Gas heat therms',g],['Electric heat kWh',e],['Furnace fan kWh',f],['Cooling kWh',c]])}
 // ---- HPWH §5.4.3 (50 gal)
 if(q('HVAC-HPWH')>0){const gal=50,uef=n(v.hpwhuef)>0?n(v.hpwhuef):T.WH_UEF;const load=T.WH_GPD*T.WH_HH*365.25*8.33*(T.WH_TOUT-T.WH_TIN)/3412;const fs=/gas|propane/i.test(v.whfuel||'');
  const exU=n(v.whuef),bU=exU>0?exU:fs?.6483-.0017*(n(v.whgal)>0?n(v.whgal):50):(gal<=55?.9307-.0002*gal:.9299);const pull=load*(1-1/uef)*T.WH_LF;
  const cb=cool==='NA'||!cool?0:pull*.27/(/ASHP/.test(cool)?3:T.WH_COPC)*1.33;const ep=heat==='ASHP'?pull*.37/T.WH_COPH:/Resistance/.test(heat)?pull*.37:0;const gp=fossil?pull*.37*.03412/T.WH_ETAH:0;
  const site=fs?load*3412/bU/1e6-load*3412/uef/1e6+(cb-ep+T.WH_DEH)*3412/1e6-gp/10:0;const share=/propane/i.test(v.whfuel||'')?1:/^Ameren gas & electric/i.test(v.service||'')?T.PCT_ELEC:/^Ameren gas only/i.test(v.service||'')?0:1;
  const kwh=fs?Math.max(site,0)*share*1e6/3412:(1/bU-1/uef)*load+cb-ep+T.WH_DEH,thm=fs?Math.max(site,0)*(1-share)*10:(gp?-gp:0);
  out.lines['HVAC-HPWH']={kwh,thm,ref:'§5.4.3'};tr('HVAC-HPWH',[['Hot water load',`${load.toFixed(0)} kWh-equiv/yr`],['Baseline UEF → HPWH UEF',`${bU.toFixed(3)}${exU>0?' (label)':' (federal standard)'} → ${uef}`],['Cooling benefit / electric heat penalty kWh',`${cb.toFixed(0)} / ${ep.toFixed(0)}`],['Gas heat penalty therms',gp],['Fuel switch',fs?'yes · '+share*100+'% as kWh':'no']])}
 // ---- Exhaust fans §5.3.9
 const fans=q('EE-FAN')+q('EE-FANL');if(fans>0){['EE-FAN','EE-FANL'].forEach(c=>{if(q(c)>0)out.lines[c]={kwh:q(c)*T.FAN_CONT,thm:0,ref:'§5.3.9'}});tr('EE-FAN',[['Continuous ventilation fan',T.FAN_CONT+' kWh per fan']])}
 if(AL&&attic)out.notes.push('Attic: treat this figure as an upper estimate.');
 if(heat==='Propane Furnace')out.notes.push('Propane heat: therm savings shown follow the workbook, but propane therms are not Ameren gas savings.');
 if(/^Ameren electric only/i.test(v.service||'')&&fossil)out.notes.push('Electric-only Ameren customer: gas therms are not Ameren-claimable.');
 if(/^Ameren gas only/i.test(v.service||''))out.notes.push('Gas-only Ameren customer: kWh shown are not Ameren-claimable.');
 // custom lines with entered savings
 (j.scope||[]).forEach((l,i)=>{if(l.code==='CUSTOM'&&(n(l.kwh)||n(l.thm)))out.lines['CUSTOM#'+i]={kwh:n(l.kwh),thm:n(l.thm),ref:'entered: '+(l.src||'no source')}});
 return out}
return{calc,T,COUNTY};
})();
