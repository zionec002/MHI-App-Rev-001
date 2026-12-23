// Program data: counties, weather stations, limits, the measure catalog with its built-in prices, and equipment fields.
// Ally names, known equipment, logos and terms are not in this code. They come from the program file (see README).
window.D = (() => {
const COUNTIES = "Adams,Alexander,Bond,Boone,Brown,Bureau,Calhoun,Carroll,Cass,Champaign,Christian,Clark,Clay,Clinton,Coles,Cook,Crawford,Cumberland,DeKalb,De Witt,Douglas,DuPage,Edgar,Edwards,Effingham,Fayette,Ford,Franklin,Fulton,Gallatin,Greene,Grundy,Hamilton,Hancock,Hardin,Henderson,Henry,Iroquois,Jackson,Jasper,Jefferson,Jersey,Jo Daviess,Johnson,Kane,Kankakee,Kendall,Knox,Lake,LaSalle,Lawrence,Lee,Livingston,Logan,McDonough,McHenry,McLean,Macon,Macoupin,Madison,Marion,Marshall,Mason,Massac,Menard,Mercer,Monroe,Montgomery,Morgan,Moultrie,Ogle,Peoria,Perry,Piatt,Pike,Pope,Pulaski,Putnam,Randolph,Richland,Rock Island,St. Clair,Saline,Sangamon,Schuyler,Scott,Shelby,Stark,Stephenson,Tazewell,Union,Vermilion,Wabash,Warren,Washington,Wayne,White,Whiteside,Will,Williamson,Winnebago,Woodford".split(',');
const WSF = [['Mount Vernon',.44],['Marion',.47],['Belleville / Scott AFB',.48],['Quincy',.51],['Peoria',.55],['Decatur',.56],['Springfield',.57],['Urbana / Champaign',.57],['Moline / Quad Cities',.58],['Bloomington / Normal',.60]];
const ALLIES = ['Sample Energy Services', 'Sample Heating and Air', 'Another ally (practice)'];
const CO_LIMIT = {'Water heater':[200,'af'],'Central furnace':[400,'af'],'Wall furnace (BIV)':[200,'af'],'Wall furnace (direct vent)':[400,'af'],'Vented room heater':[200,'af'],'Clothes dryer':[400,'af'],'Oven / broiler':[225,'am'],'Gas log (gas fireplace)':[25,'am']};

// Locked measure catalog. cat: EE = authorized energy-efficiency measure, RCM = collateral measure,
// HS = health & safety, FEE = testing / assessment, HVAC, ELEC.
// The category travels with the code, so a crew can't code the same work two ways.
const CAT = {EE:'Energy efficiency (REEM)',RCM:'Collateral (RCM)',HS:'Health & safety',FEE:'Testing & fees (H&S)',HVAC:'HVAC (REEM)',ELEC:'Electrification'};
const M = [
 // code, name, cat, unit, price, guide ref, options
 ['FEE-CST','Combustion safety testing','FEE','each',290,'RCM-26.4.2',{max:1}],
 ['FEE-INF','Infiltration testing','FEE','each',160,'RCM-26.4.1',{max:1}],
 ['FEE-AUD','Audit / walk-away fee','FEE','each',100,'',{max:1}],
 ['EE-AS','Air sealing (CFM50 reduction, tiered)','EE','CFM',null,'REEM-26.4.1',{tiered:1}],
 ['EE-BELLY','Subfloor (belly) insulation to R-30','EE','sq ft',3.65,'REEM-26.4.3'],
 ['EE-MEMB','Sub-floor membrane','EE','sq ft',1.30,'REEM-26.4.3'],
 ['EE-ATT11','Attic insulation, existing R-11 or less','EE','sq ft',1.90,'REEM-26.4.2'],
 ['EE-ATT19','Attic insulation, existing R-12 to R-19','EE','sq ft',1.55,'REEM-26.4.2'],
 ['EE-ATT30','Attic insulation, existing R-20 to R-30','EE','sq ft',1.20,'REEM-26.4.2'],
 ['RCM-DPKG','General duct seal package','RCM','per home',505,'RCM-26.4.5',{max:1}],
 ['RCM-DRUN','Add / replace duct run','RCM','room',480,'RCM-26.4.5'],
 ['RCM-PLEN','Supply plenum repair / seal','RCM','each',570,'RCM-26.4.5'],
 ['RCM-XOVER','Repair / replace crossover duct','RCM','duct',750,'RCM-26.4.5'],
 ['RCM-DINS','Insulate ductwork in unconditioned space','RCM','lin ft',6.55,'RCM-26.4.5'],
 ['RCM-VB','Ground vapor barrier','RCM','sq ft',1.30,'RCM-26.4.3'],
 ['RCM-VENT','Vent existing exhaust fan outside','RCM','each',190,'RCM-26.4.4'],
 ['RCM-WHDOOR','Water heater closet door','RCM','each',416,'RCM-26.4.7',{max:1}],
 ['RCM-NONHUD','Replace non-HUD water heater (HUD-approved)','RCM','each',2000,'RCM-26.4.6',{max:1}],
 ['EE-FAN','Exhaust fan w/o light (ENERGY STAR, 62.2)','EE','each',525,'REEM-26.4.4'],
 ['EE-FANL','Exhaust fan w/ light (ENERGY STAR, 62.2)','EE','each',590,'REEM-26.4.4'],
 ['HS-COMBO','Smoke / CO combo alarm','HS','each',100,''],
 ['HS-DRYER','Dryer vent kit','HS','each',92,''],
 ['HS-DRIP','Drip edge / guttering','HS','each',20,''],
 ['HS-SKIRT','Prep and finish skirting','HS','lin ft',0.40,''],
 ['HS-LABOR','Belly patching / duct repair labor (photos required)','HS','hour',80,''],
 ['HS-PLUMB','Emergency plumbing ($500 max)','HS','$',1,'',{money:1}],
 ['HS-CEIL','Interior pressure boundary repair','HS','$',1,'',{money:1}],
 ['HS-GAS','Gas leak repair / gas line replacement','HS','$',1,'',{money:1}],
 ['HS-WATER','Exterior water management','HS','$',1,'',{money:1}],
 ['HVAC-F40','95% AFUE furnace, 40k BTU','HVAC','each',4685,'REEM-26.4.8',{max:1}],
 ['HVAC-F60','95% AFUE furnace, 55/60k BTU','HVAC','each',5100,'REEM-26.4.8',{max:1}],
 ['HVAC-F70','95% AFUE furnace, 70k+ BTU','HVAC','each',5745,'REEM-26.4.8',{max:1}],
 ['HVAC-COILR','Remove / reinstall coil + recharge','HS','each',850,'',{max:1}],
 ['HVAC-COILN','Install new indoor coil','HS','each',2350,'',{max:1}],
 ['HVAC-HP15','Air source heat pump 1.5 ton','HVAC','each',9700,'REEM-26.4.10',{max:1}],
 ['HVAC-HP20','Air source heat pump 2 ton','HVAC','each',10000,'REEM-26.4.10',{max:1}],
 ['HVAC-HP25','Air source heat pump 2.5 ton','HVAC','each',10300,'REEM-26.4.10',{max:1}],
 ['HVAC-HP30','Air source heat pump 3 ton','HVAC','each',10700,'REEM-26.4.10',{max:1}],
 ['HVAC-REFR','ASHP refrigerant surcharge','HVAC','each',600,'REEM-26.4.10',{max:1}],
 ['HVAC-TSTAT','Smart thermostat','HVAC','each',380,'REEM-26.4.5',{max:1}],
 ['HVAC-HPWH','Heat pump water heater 50 gal','HVAC','each',5100,'REEM-26.4.6',{max:1}],
 ['HVAC-TANKLESS','Gas tankless water heater','HVAC','each',5000,'REEM-26.4.7',{max:1}],
 ['ELEC-DRYER','Heat pump clothes dryer (ENERGY STAR)','ELEC','each',800,'REEM-26.4.12',{max:1}],
 ['ELEC-RANGE','Induction range / cooktop','ELEC','each',800,'REEM-26.4.11',{max:1}],
 ['CUSTOM','Custom / non-standard measure (blank entry)','HS','unit',0,'',{custom:1}]
].map(([code,name,cat,unit,price,ref,o])=>({code,name,cat,unit,price,ref,...(o||{})}));

const WALK = ['Site for sale','Gas off and cannot be tested','Client refuses all measures, including the 62.2 fan','Access declined for the assessment','Client health condition prohibits insulation or materials','Structure or mechanicals beyond cost-effective repair','Sewage or sanitary problems','Condemned or red-tagged','Severe moisture or drainage','High CO that cannot be resolved within H&S limits','Uncooperative, abusive or threatening client','Lead-based paint hazard','Illegal activity','Unvented heater the client won\'t remove','Mold 10 sq ft or more','Clutter blocks access','Pest infestation hazardous to workers','VOCs or flammables hazardous to workers','Aggressive animal not contained','Other reason (describe below)'];
const HS = [['hs_ext','Missing operable fire extinguisher'],['hs_co','Missing operable CO alarm'],['hs_smoke','Missing operable smoke alarm'],['hs_pest','Pest / rodent infestation'],['hs_sewage','Sewage, waste or plumbing leaks'],['hs_ceiling','Damaged ceilings, walls or floors (pressure boundary)'],['hs_window','Cracked or damaged windows'],['hs_exhaust','Exhaust venting does not leave the pressure boundary'],['hs_asb','Suspected asbestos']];

// Direct install (DIMs) savings bundle, defaults from the MHI workbook
const DIMS=[['led','ENERGY STAR A19 LEDs',12],['led2','Additional ENERGY STAR A19 LEDs',0],['spec','Specialty LEDs',0],['kaer','1.0 GPM kitchen aerator',1],['baer','1.5 GPM bath aerator',1],['tsv','Thermostatic shower valve',1],['shower','1.5 GPM showerhead',1],['aps','Advanced power strip',1]];
const DIR=['Customer did not like how it looked','Customer did not need it','Product was broken','Not applicable to this home','Customer will install later','Other (note)'];
// HVAC Test Form (quality install), from the MHI workbook's HVAC Test Form tab.
// chk: pm10 = within ±10% of nameplate, le = at or below nameplate, range = inside nameplate min–max, man = tech judges
const QI={furnace:[['in','BTUH input','Btu/h','pm10'],['gip','Gas inlet pressure','in. w.c.','man'],['gmp','Gas manifold pressure','in. w.c.','man'],['rise','Air temperature rise','°F','range'],['esp','External static pressure','in. w.c.','le'],['v','Voltage','V','pm10'],['a','Current','A','le']],
 hp:[['cv','Compressor volts','V','pm10'],['ca','Compressor amps','A','le'],['fv','Condenser fan volts','V','pm10'],['fa','Condenser fan amps','A','le'],['ahv','Air handler voltage','V','pm10'],['aha','Air handler current','A','le'],['ccfm','Cooling airflow','CFM','pm10'],['ctesp','Cooling total external static','in. w.c.','le'],['hcfm','Heating airflow','CFM','pm10'],['htesp','Heating total external static','in. w.c.','le']],
 strip:[['skw','Strip heat kW','kW','pm10'],['sa','Strip heat amps','A','le']]};
// Equipment details required at install, by measure family
const EQ=[[/^HVAC-F/,'Furnace',['mfr','model','ahri','es','serial','afue']],[/^HVAC-HP\d/,'Heat pump',['mfr','model','ahri','es','serial','seer','hspf','caph','capc']],[/^HVAC-HPWH/,'Heat pump water heater',['mfr','model','es','serial','uef']],[/^HVAC-TANKLESS/,'Tankless water heater',['mfr','model','es','serial']],[/^HVAC-TSTAT/,'Smart thermostat',['mfr','model','es']],[/^EE-FAN/,'Exhaust fan',['mfr','model','es']],[/^RCM-NONHUD/,'HUD-approved water heater',['mfr','model','serial']],[/^ELEC-/,'Appliance',['mfr','model','es']]];
const EQF={mfr:['Manufacturer','txt'],model:['Model number','txt'],ahri:['AHRI reference #','txt'],es:['ENERGY STAR ID','txt'],serial:['Serial number','txt'],afue:['AFUE (%)','num',95,100],seer:['SEER2','num',14,40],hspf:['HSPF2','num',8.1,20],caph:['Heating capacity @ 47°F (Btu/h)','num',6000,80000],capc:['Cooling capacity (Btu/h)','num',6000,80000],uef:['UEF','num',1,6]};
// Equipment used before: comes from the program file.
const EQLIB=[];
const BRAND={logo:'',mark:'',implLogo:'',org:'Home energy field audit',prog:'Mobile home',impl:'Prototype'};
return {BRAND,EQLIB,COUNTIES,WSF,ALLIES,CO_LIMIT,CAT,M,WALK,HS,DIMS,DIR,QI,EQ,EQF};
})();
