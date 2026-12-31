import fs from 'node:fs';
import vm from 'node:vm';
import assert from 'node:assert/strict';
const context={window:{},console,setInterval:()=>0,setTimeout:()=>0,document:{addEventListener(){},querySelectorAll(){return[]}},MutationObserver:class{observe(){}}};vm.createContext(context);vm.runInContext(fs.readFileSync(new URL('../patches/dajie-delete-refs-guard.js',import.meta.url),'utf8'),context);
const rules=context.window.__mesOrderRules;
const ds=(id,columns,rows)=>({id,data:{columns,rows}});
const primary=ds('mes-work-orders',['工单编号','状态'],[['P','新建']]);
const secondary=ds('mes-secondary-work-orders',['二级工单编号','一级工单编号','工序编码','状态','产线','工位','来源模块','完成数量','开工时间'],[['S','P','OP20','新建','L','T','M','0','']]);
const reports=ds('mes-work-reports',['任务编号','工单编号','完成数量'],[]);
const operations=ds('mes-operations',['工序编码','绑定产线'],[['OP20','L']]);
const data=[primary,secondary,reports,operations,ds('mes-order-tasks',['任务编号','工单编号'],[['T-S','S']])];
assert.equal(rules.edit(data,'mes-operations',{工序编码:'OP20'}),null);
for(const status of ['已下发','进行中','已完成']){secondary.data.rows[0][3]=status;assert.equal(rules.edit(data,'mes-operations',{工序编码:'OP20'}),'被S工单引用并已下发/已完成');assert.ok(rules.canDelete(data,'mes-work-orders',{工单编号:'P',状态:'新建'}));}
secondary.data.rows.push(...[1,2,3].map(i=>['N'+i,'P','OP20','新建','L','T','M']));assert.equal(rules.edit(data,'mes-operations',{工序编码:'OP20'}),'被S工单引用并已下发/已完成','mixed reference locks');
secondary.data.rows[0][3]='已下发';assert.equal(rules.canWithdraw(data,secondary.data.rows[0],secondary),true);
for(const report of [['S','P','0'],['T-S','P','0'],['device-report','S','0']]){reports.data.rows=[report];assert.equal(rules.canWithdraw(data,secondary.data.rows[0],secondary),false,'any report record blocks, including zero qty');}
reports.data.rows=[];secondary.data.rows[0][7]='100';secondary.data.rows[0][8]='2026-12-01';assert.equal(rules.canWithdraw(data,secondary.data.rows[0],secondary),true,'only report records are used');
secondary.data.rows[0][3]='新建';assert.equal(rules.canWithdraw(data,secondary.data.rows[0],secondary),false);assert.equal(rules.edit(data,'mes-operations',{工序编码:'OP20'}),null,'withdraw releases final lock');
for(const status of ['已下发','进行中','已完成','待下发','草稿'])assert.ok(rules.canDelete(data,'mes-work-orders',{工单编号:'P',状态:status}));
assert.equal(rules.canDelete(data,'mes-work-orders',{工单编号:'P',状态:'新建'}),null);
assert.equal(rules.edit(data,'mes-operations',{工序编码:'OP99'}),null,'unrelated operation unaffected');
console.log('PASS mixed references, executing/completed locks, withdrawal unlocks, new-only delete, any report blocks withdrawal, unrelated operation unchanged');

// Production editing locks must never become deletion rules.
for(const id of ["mes-operations","mes-products","factory"]){for(const status of ["新建","已下发","进行中","已完成"]){secondary.data.rows[0][3]=status;assert.equal(rules.canDelete(data,id,{工序编码:"OP20",状态:status}),null)}}
console.log("PASS production editing and deletion remain independent across all work-order states");

const manyOrders=JSON.parse(JSON.stringify(data));
const manySecondary=manyOrders.find(d=>d.id==='mes-secondary-work-orders');
manySecondary.data.rows=[1,2,3,4,5].map(i=>['REF-'+i,'P','OP20','已下发','L','T','M']);
assert.equal(rules.edit(manyOrders,'mes-operations',{工序编码:'OP20'}),'被REF-1、REF-2、REF-3等工单引用并已下发/已完成');
console.log('PASS reference copy shows at most three order numbers');

const tree=[{id:'shop',name:'车间'},{id:'line',name:'L',parentId:'shop'},{id:'fresh',name:'新产线',parentId:'shop'}];
secondary.data.rows[0][3]='已下发';
assert.ok(rules.factory(data,tree,'shop'),'referenced descendant locks workshop');
assert.ok(rules.factory(data,tree,'line'),'referenced line stays locked');
assert.equal(rules.factory(data,tree,'fresh'),null,'new child does not inherit parent lock');
assert.equal(context.window.__dajieFactoryDeleteRefs(data,tree,'fresh'),null,'new child can independently delete');
assert.ok(context.window.__dajieFactoryDeleteRefs(data,tree,'line'),'existing referenced line keeps delete reference guard');
console.log('PASS new child is editable and deletable under a referenced parent; referenced nodes retain protection');

const nestingTasks=ds('mes-nesting-tasks',['任务编号','任务名称'],[['NM-1','HY-套料-1'],['NM-2','HY-套料-2']]);
const nestingOrders=ds('mes-secondary-work-orders',['二级工单编号','管材套料','状态'],[['WO-NEST','NM-1','新建']]);
for(const reference of ['NM-1','HY-套料-1','OTHER|NM-1']){nestingOrders.data.rows[0][1]=reference;assert.ok(context.window.__mesNestingDeleteRefs({datasets:[nestingTasks,nestingOrders]},{任务名称:'HY-套料-1'}),'ID/name/multiple references all block deletion')}
assert.equal(context.window.__mesNestingDeleteRefs({datasets:[nestingTasks,nestingOrders]},{任务名称:'HY-套料-2'}),null,'unreferenced task keeps original deletion rules');
console.log('PASS nesting deletion reference guard covers IDs, names and multi-task work orders regardless of new order status');
