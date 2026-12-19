import {random,clamp,pick} from './math.js';
import {path,dot,label,TAU,ink} from './art.js';

// Free ragdoll pose with distance-constrained joints, integrated independently of combat.
function ragdoll(e) {
  const nodes=[[0,-74],[0,-56],[0,-29],[-19,-42],[-27,-29],[17,-42],[36,-47],[-19,-17],[-25,0],[13,-15],[25,0]];
  const links=[[0,1],[1,2],[1,3],[3,4],[1,5],[5,6],[2,7],[7,8],[2,9],[9,10]];
  const x=clamp(e.x,90,1510),y=clamp(e.y,185,725);
  const pts=nodes.map(([dx,dy])=>({x:x+dx,y:y+dy,vx:random(-215,215)+(800-x)*.35,vy:random(-680,-300)}));
  return {pts,color:e.color,life:1,links:links.map(([a,b])=>[a,b,Math.hypot(nodes[a][0]-nodes[b][0],nodes[a][1]-nodes[b][1])])};
}
export class Effects {
  constructor(settings) {this.settings=settings;this.clear();}
  clear() {this.parts=[];this.dolls=[];this.flash=0;}
  emit(e) {
    const s=this.settings;
    const {type,x,y,color='#fff'}=e;
    const push=(kind,life,extra={})=>this.parts.push({x,y,life,max:life,color,kind,vx:0,vy:0,...extra});
    const big=['critical','explosion','ko'].includes(type);
    if(type==='ko' && !s.reduced) {
      this.dolls.push(ragdoll(e));
      push('ko',.46,{x:clamp(x,125,1475),y:clamp(y,110,670)});
    }
    if(e.damage && s.numbers) push('text',.61,{vx:random(-45,45),vy:-146,y:y-45,text:'+'+Math.round(e.damage)+'%',color:big?'#ffda35':'#fff'});
    if(type==='pickup') push('text',.73,{vy:-77,y:y-68,text:e.w.name});
    if(big && !s.flash) this.flash=.09;
    if(big || ['double','respawn','pickup','dash','dodge'].includes(type)) push('ring',.35,{r:e.r|| (big?140:60)});
    if(type==='fire') {
      if(!s.flash) push('star',.08,{r:28,color:e.w.color});
      push('case',.54,{x:x-e.face*36,vx:-e.face*random(60,135),vy:-144,gravity:780,color:'#ffd24b'});
    }
    const n=big?39:({hit:14,land:9,jump:5,shatter:18,fire:5,double:8,respawn:18,pickup:8,dodge:7,dash:9}[type]||0);
    const amount=n*s.particles*.01*(s.reduced?.25:1)*({Low:.32,Medium:.67,High:1,Ultra:1.5}[s.quality]);
    for(let i=0;i<amount;i++) {
      const a=random(0,TAU),speed=random(85,big?900:440);
      const dust=type==='land' || type==='jump';
      push(dust?'dust':'spark',random(.13,big?.6:.34),{vx:Math.cos(a)*speed,vy:dust?-random(5,97):Math.sin(a)*speed,
        gravity:330,color:dust?'#fff':pick([color,'#fff',e.w?.color||'#ffcf47'])});
    }
    if(this.parts.length>440) this.parts.splice(0,this.parts.length-440);
  }
  tick(dt) {
    this.flash=Math.max(0,this.flash-dt);
    for(const p of this.parts) {
      p.life-=dt;p.x+=p.vx*dt;p.y+=p.vy*dt;p.vy+=(p.gravity||0)*dt;
    }
    this.parts=this.parts.filter(p=>p.life>0);
    for(const d of this.dolls) {
      d.life-=dt;
      for(const p of d.pts) {p.px=p.x;p.py=p.y;p.vy+=dt*1380;p.x+=dt*p.vx;p.y+=dt*p.vy;}
      for(let i=0;i<5;i++) for(const [a,b,length] of d.links) {
        const p=d.pts[a],q=d.pts[b],dx=q.x-p.x,dy=q.y-p.y;
        const factor=.5*(1-length/(Math.hypot(dx,dy)||1));
        p.x+=dx*factor;p.y+=dy*factor;q.x-=dx*factor;q.y-=dy*factor;
      }
      for(const p of d.pts) {p.vx=(p.x-p.px)/dt;p.vy=(p.y-p.py)/dt;}
    }
    this.dolls=this.dolls.filter(d=>d.life>0);
  }
  draw(c) {
    for(const d of this.dolls) {
      c.globalAlpha=d.life;
      for(const col of [ink,d.color]) {
        for(const [a,b] of d.links) {
          const p=d.pts[a],q=d.pts[b];path(c,[p.x,p.y,q.x,q.y],col,col===ink?16:10);
        }
        dot(c,d.pts[0].x,d.pts[0].y,col===ink?20:17,col);
      }
    }
    for(const p of this.parts) {
      const a=p.life/p.max,{x,y,color}=p;
      c.globalAlpha=Math.min(1,a*2);
      switch(p.kind) {
        case 'dust':dot(c,x,y,a*7,'#fff9');break;
        case 'ring':c.beginPath();c.arc(x,y,p.r*(1-a*a),0,TAU);c.strokeStyle=color;c.lineWidth=8*a;c.stroke();break;
        case 'spark':path(c,[x,y,x-p.vx*.033*a,y-p.vy*.033*a],color,a*4);break;
        case 'case':path(c,[x,y,x+Math.cos(a*16)*8,y+Math.sin(a*16)*8],color,4);break;
        case 'text':label(c,p.text,x,y,25,color);break;
        case 'ko':label(c,'K.O.!',x,y,68+20*a,color,9);break;
        case 'star':for(let j=0;j<8;j++){
          const v=j*TAU/8;path(c,[x,y,x+p.r*a*Math.sin(v),y+p.r*a*Math.cos(v)],color,6);
        }break;
      }
    }
    c.globalAlpha=1;
  }
}
