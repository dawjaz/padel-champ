import playersData from '../src/data/players.json';
import { SHOTS } from '../src/game/catalog';
import { stepHit, startPoint, specialAnswerChance } from '../src/game/point';
import { practicePoint } from '../src/game/practice';
import { seededRng } from '../src/game/rng';
import { STAT_KEYS, gutsFor } from '../src/game/attributes';
const mk=(id:string,v:number)=>({...(playersData.you[0] as any),id,stats:Object.fromEntries(STAT_KEYS.map(k=>[k,v])),maxGuts:gutsFor(v)});
const base:any={ball:'mid',glass:false,weakLob:false,me:'back',opp:'back',bounced:false,hard:false,atWall:false};
const S:any={sp_scorpion:{...base,me:'net',hard:true},sp_granwilly:{...base,bounced:true,opp:'net'},sp_freeze:{...base,me:'net'},sp_skyrocket:{...base,ball:'high',me:'mid'},sp_venom:{...base,ball:'high',me:'mid'},sp_cornerlock:{...base,ball:'high',me:'mid'},volley:{...base,me:'net',hard:true},bounce_shot:{...base,bounced:true,opp:'net'}};
const rng=seededRng(4);
for(const [me,opp] of [[6,6],[7.5,7.5],[8.5,9.5]])for(const [id,s] of Object.entries(S)){const T:any=[[mk('a',me),mk('b',me)],[mk('c',opp),mk('d',opp)]];const g=Object.fromEntries(T.flat().map((p:any)=>[p.id,p.maxGuts]));const row=[];
for(const q of [1,undefined,.3]){let w=0,e=0,a=0;const N=4000;for(let i=0;i<N;i++){const st=practicePoint(startPoint(g,0,0,0),s as any,0,0,0);st.ball.pressure=.15;const r=stepHit(T,st,SHOTS.find(x=>x.id===id)!,(['parallel','middle','cross'] as const)[i%3],rng,undefined,{timing:q});if(r.step.outcome==='winner')w++;if(r.step.outcome==='error')e++;if(r.step.answered)a++}row.push(`${(w/40).toFixed(0)}/${(e/40).toFixed(0)}/${(a/40).toFixed(0)}`)}
console.log(me,opp,id.padEnd(14),'perfect',row[0],' cpu',row[1],' poor',row[2])}
