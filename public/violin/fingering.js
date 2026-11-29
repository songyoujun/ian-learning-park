import {record} from '/world/progress.js';
(() => {
  'use strict';
  const root = document.getElementById('finger-lab');
  if (!root) return;
  const $ = id => root.querySelector('#' + id);
  const groups = {
    G: { label:'第四弦 Sol / G', open:55, notes:[['G3',-5,55,'5','Sol',0],['A3',-4,57,'6','La',1],['B3',-3,59,'7','Si',2],['C4',-2,60,'1','Do',3],['Cs4',-2,61,'♯1','升 Do',3],['D4',-1,62,'2','Re',4]] },
    D: { label:'第三弦 Re / D', open:62, notes:[['D4',-1,62,'2','Re',0],['E4',0,64,'3','Mi',1],['F4',1,65,'4','Fa',2],['Fs4',1,66,'♯4','升 Fa',2],['G4',2,67,'5','Sol',3],['A4',3,69,'6','La',4]] },
    A: { label:'第二弦 La / A', open:69, notes:[['A4',3,69,'6','La',0],['B4',4,71,'7','Si',1],['C5',5,72,'1','Do',2],['Cs5',5,73,'♯1','升 Do',2],['D5',6,74,'2','Re',3],['E5',7,76,'3','Mi',4]] },
    E: { label:'第一弦 Mi / E', open:76, notes:[['E5',7,76,'3','Mi',0],['F5',8,77,'4','Fa',1],['Fs5',8,78,'♯4','升 Fa',1],['G5',9,79,'5','Sol',2],['A5',10,81,'6','La',3],['B5',11,83,'7','Si',4]] }
  };
  const strings = Object.keys(groups), fingerNames = ['空弦','食指','中指','无名指','小指'];
  const preferred = {G3:'G',A3:'G',B3:'G',C4:'G',Cs4:'G',D4:'D',E4:'D',F4:'D',Fs4:'D',G4:'D',A4:'A',B4:'A',C5:'A',Cs5:'A',D5:'A',E5:'E',F5:'E',Fs5:'E',G5:'E',A5:'E',B5:'E'};
  let string = 'D', selected = 'E4';
  const color='#7866d7', muted='#bcb5cf';
  const line = (x1,y1,x2,y2,stroke=muted,width=1.3) => `<line x1="${x1}" y1="${y1}" x2="${x2}" y2="${y2}" stroke="${stroke}" stroke-width="${width}"/>`;
  const text = (x,y,value,anchor='start',size=13) => `<text x="${x}" y="${y}" text-anchor="${anchor}" font-size="${size}">${value}</text>`;
  const noteName = n => n[0].replace('s','♯');
  function positionLabel(n) {
    const semitones=n[2]-groups[string].open, f=n[5];
    if(f===0)return '0 指 · 空弦';
    const qualifier = f===1&&semitones===1?'低 ':f===2&&semitones===3?'低 ':f===2&&semitones===4?'高 ':f===3&&semitones===6?'高 ':'';
    return `${qualifier}${f} 指 · ${fingerNames[f]}`;
  }
  function detail(n) {
    const semitones=n[2]-groups[string].open, f=n[5];
    if(f===0)return '左手不按弦，直接拉响这根弦。';
    if(f===2&&semitones===3)return '低 2 指：中指靠近食指。';
    if(f===2&&semitones===4)return '高 2 指：中指靠近常规位置的 3 指（无名指）。';
    if(f===1&&semitones===1)return '低 1 指：食指靠近琴枕，比升 Fa 的位置更低。';
    if(f===3&&semitones===6)return '高 3 指：无名指向琴身方向移动，靠近 4 指（小指）。';
    return `用${fingerNames[f]}按住高亮的位置。数字 ${n[3]} 表示唱名，${f} 才是手指编号。`;
  }
  function play() { window.dispatchEvent(new CustomEvent('violin-fingering-tone',{detail:selected})); }
  function select(key, nextString=string, audible=true) {
    string=nextString; record('violin.fingers',string,'solve'); selected=key; render(); if(audible)play();
  }
  function renderScore() {
    const score=$('finger-score'), width=Math.max(580,score.clientWidth), notes=groups[string].notes;
    const left=103, gap=(width-140)/notes.length;
    let svg='<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 '+width+' 244" aria-hidden="true">';
    [56,74,92,110,128].forEach(y=>{svg+=line(17,y,width-15,y,'#696078',1.5);});
    svg+='<text x="19" y="132" font-family="Apple Symbols,Segoe UI Symbol,serif" font-size="114" fill="#6251b1">𝄞</text>';
    notes.forEach((n,i)=>{
      const x=left+gap*i+gap/2,y=128-n[1]*9,active=n[0]===selected,fill=active?color:'#3b334f';
      if(active)svg+=`<circle cx="${x}" cy="${y}" r="21" fill="#e7e0ff"/>`;
      for(let s=-2;s>=n[1];s-=2)svg+=line(x-19,128-s*9,x+19,128-s*9,'#696078',1.5);
      for(let s=10;s<=n[1];s+=2)svg+=line(x-19,128-s*9,x+19,128-s*9,'#696078',1.5);
      if(n[0].includes('s'))svg+=`<text x="${x-27}" y="${y+7}" font-size="25" fill="${fill}">♯</text>`;
      svg+=`<ellipse cx="${x}" cy="${y}" rx="10.5" ry="7" transform="rotate(-18 ${x} ${y})" fill="${fill}"/>`;
      const up=n[1]<4;svg+=line(x+(up?9:-9),y+(up?-3:3),x+(up?9:-9),y+(up?-42:42),fill,2);
    });
    score.innerHTML=svg+'</svg>';
    notes.forEach((n,i)=>{
      const button=document.createElement('button');button.type='button';button.className='finger-note';
      button.style.left=((left+gap*i)/width*100)+'%';button.style.width=(gap/width*100)+'%';
      button.setAttribute('aria-label',`查看 ${n[4]}（${noteName(n)}）的指位`);button.setAttribute('aria-pressed',String(n[0]===selected));
      button.innerHTML=`<span class="finger-note-label">${n[3]} ${n[4]}<small>${noteName(n)}</small></span>`;
      button.addEventListener('click',()=>{const index=i;select(n[0]);$('finger-score').querySelectorAll('button')[index].focus({preventScroll:true});});score.appendChild(button);
    });
  }
  function renderBoard() {
    const board=$('finger-board'),width=Math.max(280,board.clientWidth),nut=111,end=width-24;
    const n=groups[string].notes.find(n=>n[0]===selected),semitones=n[2]-groups[string].open;
    const x=s=>nut+(end-nut)*(1-2**(-s/12))/(1-2**(-7/12));
    let svg=text(nut,23,'琴枕','middle',12)+text(end,23,'琴身方向 →','end',12)+line(nut,38,nut,209,'#6b6380',4);
    strings.forEach((key,i)=>{
      const y=56+i*47,active=key===string;
      if(active)svg+=`<rect x="3" y="${y-21}" width="${width-6}" height="42" rx="12" fill="#f0ecff"/>`;
      svg+=text(10,y-2,groups[key].label.split(' ')[0],'start',12)+text(10,y+14,groups[key].label.split(' ').slice(1).join(' '),'start',12);
      svg+=line(nut,y,end,y,active?color:muted,active?3:1.5);
      if(active){
        groups[key].notes.forEach(nn=>{svg+=`<circle cx="${x(nn[2]-groups[key].open)}" cy="${y}" r="3" fill="#b8a8e6"/>`;});
        svg+=`<circle cx="${x(semitones)}" cy="${y}" r="15" fill="${color}"/><text x="${x(semitones)}" y="${y+5}" text-anchor="middle" style="fill:white;font-weight:800" font-size="15">${n[5]}</text>`;
      }
    });
    board.setAttribute('viewBox',`0 0 ${width} 240`);board.innerHTML=svg;
    board.setAttribute('aria-label',`${groups[string].label} 弦，${positionLabel(n)}，发出 ${n[4]}（${noteName(n)}）`);
  }
  function render() {
    const n=groups[string].notes.find(n=>n[0]===selected);
    root.querySelectorAll('[data-string]').forEach(b=>b.setAttribute('aria-pressed',String(b.dataset.string===string)));
    $('finger-result-title').textContent=`${n[3]} ${n[4]}（${noteName(n)}） → ${groups[string].label} 弦 → ${positionLabel(n)}`;
    $('finger-result-detail').textContent=detail(n);
    const alternate=strings.find(key=>key!==string&&groups[key].notes.some(nn=>nn[0]===selected));
    const target=$('finger-alternative');target.replaceChildren();
    if(alternate){
      const other=groups[alternate].notes.find(nn=>nn[0]===selected);target.append('同一个音，也可以：');
      const button=document.createElement('button');button.type='button';button.textContent=`${groups[alternate].label} 弦 · ${other[5]===0?'空弦':other[5]+' 指'}`;
      button.addEventListener('click',()=>{select(selected,alternate);$('finger-listen').focus({preventScroll:true});});target.append(button);
    }
    renderScore();renderBoard();
  }
  root.querySelectorAll('[data-string]').forEach(b=>b.addEventListener('click',()=>select(groups[b.dataset.string].notes[0][0],b.dataset.string)));
  $('finger-listen').addEventListener('click',play);
  window.addEventListener('violin-show-fingering',e=>{
    if(!preferred[e.detail])return;
    select(e.detail,preferred[e.detail]);root.scrollIntoView({behavior:matchMedia('(prefers-reduced-motion: reduce)').matches?'auto':'smooth',block:'start'});
  });
  let lastWidth=0;
  new ResizeObserver(()=>{const width=root.clientWidth;if(width!==lastWidth){lastWidth=width;renderScore();renderBoard();}}).observe(root);
  render();
})();
