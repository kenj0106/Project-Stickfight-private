// Polyphonic procedural score. A short look-ahead keeps the beat independent of frame rate.
const scores={
  home:[111,45,[0,-5,3,-2],[0,7,12,15,10,7,3,7]],
  select:[121,46,[0,3,5,-2],[12,7,10,3,7,15,14,7]],
  training:[96,43,[0,5,3,-2],[0,7,14,10,5,7,10,7]],
  victory:[133,48,[0,5,7,0],[0,4,7,12,14,16,19,16]],
  final:[164,40,[0,1,3,-2],[12,0,7,12,3,15,10,7]],
  0:[132,45,[0,-2,3,5],[0,3,7,12,10,15,7,3]],
  1:[143,38,[0,1,0,-2],[0,7,3,1,12,3,1,7]],
  2:[138,42,[0,5,7,3],[12,10,7,3,5,12,15,19]],
  3:[119,47,[0,3,8,5],[15,7,10,14,12,19,7,10]],
  4:[147,40,[0,0,-2,3],[0,0,7,3,0,12,10,7]],
  5:[113,44,[0,7,5,10],[19,14,10,12,7,14,10,7]],
  6:[127,43,[0,5,3,7],[7,3,5,10,7,12,15,14]],
  7:[149,41,[0,-2,-5,3],[0,7,12,19,7,14,3,10]]
};
const hz=n=>440*2**((n-69)/12);
const cues={
  hover:[590,720,.054,.048],click:[398,798,.105,.125],jump:[236,551,.145,.09],double:[411,919,.19,.08],
  land:[119,48,.113,.17],dash:[520,128,.13,.09],dodge:[220,700,.137,.07],punch:[290,86,.12,.074],
  heavy:[212,52,.24,.145],kick:[410,82,.165,.09],pickup:[659,1330,.16,.1],empty:[851,352,.054,.08],
  explosion:[125,31,.5,.38],critical:[184,38,.34,.38],hit:[168,57,.155,.26],ko:[595,56,.66,.16],
  respawn:[329,988,.41,.13],count:[440,438,.16,.19],start:[880,885,.37,.2],warning:[622,466,.29,.08],
  throw:[481,144,.11,.1],shatter:[1405,233,.33,.06],sudden:[330,91,.69,.16],defeat:[392,196,.67,.13],
  win:[523,523,.23,.15]
};
export class AudioEngine {
  constructor(settings) {this.settings=settings;this.track='home';this.last=new Map();}
  unlock() {
    if(!window.AudioContext)return;
    if(!this.ctx) {
      const c=this.ctx=new AudioContext();
      this.music=c.createGain();this.fx=c.createGain();this.master=c.createGain();
      const limiter=c.createDynamicsCompressor();
      limiter.threshold.value=-14;limiter.knee.value=8;limiter.ratio.value=10;limiter.attack.value=.003;limiter.release.value=.16;
      this.music.connect(this.master);this.fx.connect(this.master);this.master.connect(limiter);limiter.connect(c.destination);
      this.noise=c.createBuffer(1,c.sampleRate,c.sampleRate);
      const data=this.noise.getChannelData(0);
      for(let i=0;i<data.length;i++)data[i]=Math.random()*2-1;
      this.mix();this.next=c.currentTime;this.index=0;
    }
    if(this.ctx.state==='suspended') this.ctx.resume().catch(()=>{});
  }
  mix() {
    if(!this.ctx)return;
    const s=this.settings,now=this.ctx.currentTime;
    for(const [node,volume] of [[this.master,s.mute?0:s.master],[this.fx,s.sfx],[this.music,s.music]]) {
      node.gain.setTargetAtTime(volume/100,now,.022);
    }
  }
  tone(start,end,length,vol,type='sine',at=this.ctx.currentTime,bus=this.fx) {
    const c=this.ctx,g=c.createGain(),noise=type==='noise';
    const src=noise?c.createBufferSource():c.createOscillator();
    let pitch;
    if(noise) {
      const filter=c.createBiquadFilter();filter.type='lowpass';src.buffer=this.noise;
      src.connect(filter);filter.connect(g);pitch=filter.frequency;
    } else {src.type=type;src.connect(g);pitch=src.frequency;}
    pitch.setValueAtTime(start,at);pitch.exponentialRampToValueAtTime(Math.max(15,end),at+length);
    g.gain.setValueAtTime(.0001,at);g.gain.linearRampToValueAtTime(vol,at+.006);
    g.gain.exponentialRampToValueAtTime(.0001,at+length);
    g.connect(bus);src.start(at);src.stop(at+length+.005);
  }
  play(e) {
    if(!this.ctx || this.settings.mute || !this.settings.sfx)return;
    const type=typeof e==='string'?e:e.type;
    const now=this.ctx.currentTime,rate=.95+Math.random()*.1;
    const key=type+(e.w?.id??'');
    if(now-(this.last.get(key)??-1)<(type==='hover'?.065:.027))return;
    this.last.set(key,now);
    if(type==='fire' || type==='swing') {
      const w=e.w,p=w.pitch*rate,d=.075+Math.min(w.rate,.86)*.335;
      this.tone(p,w.laser?68:p*.29,d,.182,w.laser?'sine':'triangle');
      this.tone(w.laser?580:p*8+1240,107,d*1.13,w.laser?.07:.26,'noise');
      this.tone(65+w.power*.15,36,d*.82,.26);
      if(w.kind==='melee')this.tone(p*2,p*2.26,d,.065,'sine',now+.05);
      return;
    }
    if(!cues[type])return;
    const [a,b,d,v]=cues[type];
    this.tone(a*rate,b*rate,d,v,['click','hover','win','pickup','double'].includes(type)?'triangle':'sine');
    if(['hit','critical','ko','explosion','shatter'].includes(type)) {
      this.tone(type==='explosion'?2300:5600,83,d*1.5,v*.99,'noise');
      this.tone((e.w?.pitch||372)*rate,85,d*.52,v*.42,'triangle');
      this.tone(91,33,d*1.23,v*.72,'sine',now+.027);
      if(e.v>1200)this.tone(1710,197,.44,.1,'triangle',now+.055);
    }
    if(['punch','kick','dash','heavy','dodge','land','throw','empty'].includes(type)) this.tone(a*7,b*2,d,.14,'noise');
    if(type==='pickup')this.tone(e.w.pitch*1.8,e.w.pitch*2,.18,.09,'triangle',now+.07);
    if(type==='win' || type==='defeat' || type==='start' || type==='respawn') {
      const notes=type==='defeat'?[67,64,60,55]:type==='win'?[72,76,79,84]:[69,76,81];
      notes.forEach((n,i)=>this.tone(hz(n),hz(n),.48,.125,'triangle',now+.085*i));
    }
  }
  tick(track) {
    const c=this.ctx;
    if(!c || c.state!=='running' || this.settings.mute || !this.settings.music)return;
    if(this.track!==track || this.next<c.currentTime-.15) {
      this.track=track;this.next=c.currentTime+.01;this.index=0;
    }
    const [bpm,root,chords,melody]=scores[track];
    const step=30/bpm;
    while(this.next<c.currentTime+.11) {
      const i=this.index%32,k=i%8,at=Math.max(this.next,c.currentTime);
      const n=root+chords[i>>3];
      const note=(key,len,vol,wave)=>this.tone(hz(key),hz(key),len,vol,wave,at,this.music);
      if(k===0) for(const v of [0,7,track==='victory'?16:15]) note(n+v,step*9,.063,'sine');
      if(k%2===0 || k===5) note(n-12+(k===5?7:0),step*2.1,.19,'triangle');
      if(k!==3 || track==='final') note(n+12+melody[(k+(i>=16?2:0))%8],step*1.82,k%2?.057:.082,i%3?'triangle':'sine');
      if(k%4===0 || (k===5 && track==='final')) this.tone(130,35,.225,.29,'sine',at,this.music);
      if(k%4===2)this.tone(3550,290,.165,.127,'noise',at,this.music);
      if(k%2)this.tone(8800,3980,.064,.034,'noise',at,this.music);
      this.next+=step;this.index++;
    }
  }
}
