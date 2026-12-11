'use strict';
(() => {
  const $ = (s) => document.querySelector(s);
  const $$ = (s) => [...document.querySelectorAll(s)];
  const scales = {
    C:['C','D','E','F','G','A','B'], G:['G','A','B','C','D','E','F♯'],
    D:['D','E','F♯','G','A','B','C♯'], A:['A','B','C♯','D','E','F♯','G♯'],
    F:['F','G','A','B♭','C','D','E'], 'B♭':['B♭','C','D','E♭','F','G','A']
  };
  const state = {exercise:null, answered:0, correct:0, currentFiles:new Map(), files:[], selectedProcess:null};
  const store = (key, value) => { try { localStorage.setItem(key, JSON.stringify(value)); } catch (_) {} };
  const load = (key, fallback) => { try { const x=localStorage.getItem(key); return x ? JSON.parse(x) : fallback; } catch (_) { return fallback; } };
  const esc = (s) => String(s).replace(/[&<>"']/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
  const pick = a => a[Math.floor(Math.random()*a.length)];
  const shuffled = a => [...a].sort(()=>Math.random()-.5);
  function navigate(view) {
    $$('.view').forEach(v => v.classList.toggle('visible', v.id === `view-${view}`));
    $$('.nav-item').forEach(b => b.classList.toggle('active', b.dataset.view === view));
    window.scrollTo({top:0,behavior:'smooth'});
    if (view==='practice' && !state.exercise) nextExercise();
    if (view==='library') renderFiles();
  }
  document.addEventListener('click', e => {
    const go=e.target.closest('[data-go]'); if(go) navigate(go.dataset.go);
    const nav=e.target.closest('[data-view]'); if(nav) navigate(nav.dataset.view);
  });
  function makeExercise() {
    const type=$('#exercise-type').value, clef=$('#clef-select').value;
    $('#clef-control').hidden=type!=='staff';
    if(type==='scales') {
      const key=pick(Object.keys(scales)), answer=scales[key].join(' · ');
      const choices=shuffled([answer,...shuffled(Object.keys(scales).filter(k=>k!==key).map(k=>scales[k].join(' · '))).slice(0,3)]);
      return {type,key,answer,question:`Choose the notes of the ${key} major scale, ascending.`,choices};
    }
    if(type==='names') {
      const letter=pick(['A','B','C','D','E','F','G']), accidental=pick(['','♯','♭']), answer=`${letter}${accidental}4`;
      const choices=shuffled(['', '♯', '♭'].map(a=>`${letter}${a}4`));
      return {type,answer,question:`How do you write ${letter} ${accidental==='♯'?'sharp':accidental==='♭'?'flat':'natural'} in octave 4?`,choices};
    }
    const letters=['C','D','E','F','G','A','B'];
    const notes=clef==='treble'?['C4','D4','E4','F4','G4','A4','B4','C5','D5','E5','F5','G5','A5']:['E2','F2','G2','A2','B2','C3','D3','E3','F3','G3','A3','B3','C4'];
    const answer=pick(notes);
    const choices=shuffled([answer,...shuffled(notes.filter(n=>n!==answer)).slice(0,3)]);
    return {type,clef,answer,question:`Name the note shown in ${clef} clef.`,choices,letters};
  }
  function noteIndex(note) { const m=/^([A-G])(\d+)$/.exec(note); return Number(m[2])*7+['C','D','E','F','G','A','B'].indexOf(m[1]); }
  function staffSVG(ex) {
    const bottom=ex.clef==='treble'?'E4':'G2', step=noteIndex(ex.answer)-noteIndex(bottom), y=87-step*6.5;
    const lines=[35,48,61,74,87].map(n=>`<line x1="50" y1="${n}" x2="350" y2="${n}" stroke="#9b9f94" stroke-width="1"/>`).join('');
    const ledger=[]; for(let yy=22;yy>=y;yy-=13) ledger.push(`<line x1="188" y1="${yy}" x2="212" y2="${yy}" stroke="#858a80"/>`); for(let yy=100;yy<=y;yy+=13) ledger.push(`<line x1="188" y1="${yy}" x2="212" y2="${yy}" stroke="#858a80"/>`);
    return `<svg class="staff-svg" viewBox="0 0 400 130" role="img" aria-label="${ex.clef} clef staff with one note">${lines}${ledger.join('')}<text x="65" y="${ex.clef==='treble'?82:80}" font-family="serif" font-size="54" fill="#56745a">${ex.clef==='treble'?'𝄞':'𝄢'}</text><ellipse cx="200" cy="${y}" rx="9" ry="6.5" transform="rotate(-20 200 ${y})" fill="#34463a"/><line x1="208" y1="${y}" x2="208" y2="${y-37}" stroke="#34463a" stroke-width="1.5"/></svg>`;
  }
  function nextExercise() {
    state.exercise=makeExercise(); const ex=state.exercise;
    $('#exercise-label').textContent=ex.type==='staff'?'NOTE READING':ex.type==='scales'?'MAJOR SCALES':'NOTE NAMES';
    $('#question-text').textContent=ex.question;
    $('#staff-display').innerHTML=ex.type==='staff'?staffSVG(ex):'';
    $('#feedback').textContent=''; $('#feedback').className='feedback';
    $('#choice-list').innerHTML=ex.choices.map((c,i)=>`<button class="choice-button" data-choice="${i}">${esc(c)}</button>`).join('');
    $('#session-count').textContent=state.answered;
  }
  $('#choice-list').addEventListener('click',e=>{
    const btn=e.target.closest('[data-choice]'); if(!btn||!state.exercise)return;
    const ex=state.exercise, chosen=ex.choices[Number(btn.dataset.choice)], ok=chosen===ex.answer;
    state.answered++; if(ok)state.correct++;
    $$('#choice-list button').forEach(b=>{b.disabled=true;const val=ex.choices[Number(b.dataset.choice)];if(val===ex.answer)b.classList.add('correct');else if(b===btn)b.classList.add('incorrect');});
    const f=$('#feedback');f.textContent=ok?'That’s right. Nicely done.':`Not quite — the answer is ${ex.answer}.`;f.classList.toggle('wrong',!ok);
    $('#answered-count').textContent=state.answered;$('#correct-count').textContent=state.correct;
    const acc=state.answered?`${Math.round(state.correct/state.answered*100)}%`:'—';$('#accuracy').textContent=acc;$('#aside-accuracy').textContent=acc;
  });
  $('#new-exercise').addEventListener('click',nextExercise);
  $('#exercise-type').addEventListener('change',nextExercise);$('#clef-select').addEventListener('change',nextExercise);
  function fileKind(file) { const n=file.name.toLowerCase();return file.type==='application/pdf'||n.endsWith('.pdf')?'pdf':file.type.startsWith('image/')?'image':file.type.startsWith('audio/')||/\.(wav|mp3|m4a|ogg|flac)$/.test(n)?'audio':'file'; }
  function fileIcon(kind) { return {pdf:'PDF',image:'▧',audio:'♫',file:'FILE'}[kind]||'FILE'; }
  function formatSize(n) { return n<1024?`${n} B`:n<1048576?`${(n/1024).toFixed(0)} KB`:`${(n/1048576).toFixed(1)} MB`; }
  function renderFiles() {
    const list=$('#library-list'),empty=$('#empty-library');empty.hidden=state.files.length>0;
    list.innerHTML=state.files.map(f=>`<article class="file-row"><span class="file-type">${fileIcon(f.kind)}</span><div class="file-info"><b title="${esc(f.name)}">${esc(f.name)}</b><small>${formatSize(f.size)} · ${f.kind==='pdf'?'PDF score':f.kind==='image'?'Image score':f.kind==='audio'?'Audio recording':'File'}${state.currentFiles.has(f.id)?' · ready to preview':' · select again to preview'}</small></div><div class="file-actions">${state.currentFiles.has(f.id)?`<button class="small-button" data-open-file="${esc(f.id)}">Preview</button>`:`<button class="small-button" data-reselect="${esc(f.id)}">Select again</button>`}<button class="small-button remove" data-remove-file="${esc(f.id)}" aria-label="Remove ${esc(f.name)}">Remove</button></div></article>`).join('');
  }
  function persistFiles(){store('sonora-library',state.files.map(({id,name,size,kind})=>({id,name,size,kind})));}
  function addFile(file) {
    const id=`${Date.now()}-${Math.random().toString(36).slice(2)}`, row={id,name:file.name,size:file.size,kind:fileKind(file)};
    state.files.unshift(row);state.currentFiles.set(id,{file,url:URL.createObjectURL(file)});persistFiles();renderFiles();
  }
  const oldFiles=load('sonora-library',[]);if(Array.isArray(oldFiles))state.files=oldFiles.filter(f=>f&&f.id&&f.name&&Number.isFinite(f.size));
  renderFiles();
  $('#library-input').addEventListener('change',e=>{[...e.target.files].forEach(addFile);e.target.value='';});
  $('#library-list').addEventListener('click',e=>{
    const remove=e.target.closest('[data-remove-file]');if(remove){const id=remove.dataset.removeFile,active=state.currentFiles.get(id);if(active)URL.revokeObjectURL(active.url);state.currentFiles.delete(id);state.files=state.files.filter(f=>f.id!==id);persistFiles();renderFiles();return;}
    const preview=e.target.closest('[data-open-file]');if(preview){const active=state.currentFiles.get(preview.dataset.openFile);if(active)showPreview(active);return;}
    const reselect=e.target.closest('[data-reselect]');if(reselect){const row=state.files.find(f=>f.id===reselect.dataset.reselect);const input=$('#library-input');input.onchange=()=>{const file=[...input.files].find(x=>x.name===row.name&&x.size===row.size);if(file){state.currentFiles.set(row.id,{file,url:URL.createObjectURL(file)});renderFiles();showPreview(state.currentFiles.get(row.id));}else if(input.files[0])addFile(input.files[0]);input.value='';input.onchange=null;};input.click();}
  });
  function showPreview(active) {
    const {file,url}=active,kind=fileKind(file);let w=window.open('','_blank');
    if(!w){$('#process-status').textContent='Your browser blocked the preview window. Allow pop-ups for this app, then try again.';return;}
    w.document.title=file.name;w.document.body.style='margin:0;background:#171916;color:#f5f5f1;font:14px system-ui,sans-serif';
    if(kind==='image'){w.document.body.innerHTML=`<img alt="${esc(file.name)}" src="${url}" style="display:block;max-width:100%;max-height:100vh;margin:auto;object-fit:contain">`;}
    else if(kind==='audio'){w.document.body.innerHTML=`<main style="padding:30px"><h2>${esc(file.name)}</h2><audio controls autoplay src="${url}" style="width:min(700px,90vw)"></audio></main>`;}
    else if(kind==='pdf'){w.document.body.innerHTML=`<iframe title="${esc(file.name)}" src="${url}" style="width:100vw;height:100vh;border:0;background:#fff"></iframe>`;}
    else {w.close();$('#process-status').textContent='This file type has no built-in preview.';}
  }
  $('#process-input').addEventListener('change',e=>{state.selectedProcess=e.target.files[0]||null;$('#process-file-name').textContent=state.selectedProcess?`${state.selectedProcess.name} · ${formatSize(state.selectedProcess.size)}`:'No file selected';$('#process-button').disabled=!state.selectedProcess;});
  function serviceRoot(){return ($('#service-url').value.trim().replace(/\/+$/,'')||'');}
  $('#service-url').value=load('sonora-service-url','');
  $('#save-service').addEventListener('click',()=>{const value=$('#service-url').value.trim().replace(/\/+$/,'');store('sonora-service-url',value);$('#service-url').value=value;$('#settings-message').textContent='Service address saved on this device.';});
  $('#process-button').addEventListener('click',async()=>{
    const file=state.selectedProcess;if(!file)return;
    const name=file.name.toLowerCase(),isWav=name.endsWith('.wav'),isScore=/\.(pdf|png|jpe?g|tiff?)$/.test(name);
    if(!isWav&&!isScore){setStatus('Choose a PDF, PNG, JPEG, TIFF, or WAV file.','error');return;}
    if(isWav&&!file.type.toLowerCase().includes('wav')&&!name.endsWith('.wav')){setStatus('Melody processing accepts PCM WAV only.','error');return;}
    const endpoint=isWav?'/api/melody':'/api/score',root=serviceRoot();
    const url=root?`${root}${endpoint}`:endpoint;
    $('#process-button').disabled=true;setStatus('Sending file to the configured processing service…','');
    try {
      const data=new FormData();data.append('file',file,file.name);
      const response=await fetch(url,{method:'POST',body:data});
      if(!response.ok){let msg=`Service returned HTTP ${response.status}.`;try{const body=await response.json();msg=body.detail?`${body.error} ${body.detail}`:body.error||msg;}catch(_){}throw new Error(msg);}
      const blob=await response.blob();if(!blob.size)throw new Error('The service returned an empty result.');
      const resultURL=URL.createObjectURL(blob),a=document.createElement('a');a.href=resultURL;a.download=isWav?'melody.musicxml':'score.musicxml';document.body.appendChild(a);a.click();a.remove();setTimeout(()=>URL.revokeObjectURL(resultURL),60000);
      setStatus('MusicXML returned by the service and downloaded. Check your downloads.','success');
    } catch(err) {
      const secure=location.protocol==='https:'&&root.startsWith('http://');
      const prefix=secure?' The browser blocked an insecure HTTP service from this HTTPS page.':'';
      setStatus(`${err.message||'Could not reach the service.'}${prefix} Ensure the backend is running and allows browser CORS requests; the file was not processed by this app alone.`,'error');
    } finally {$('#process-button').disabled=!state.selectedProcess;}
  });
  function setStatus(text,kind){const el=$('#process-status');el.textContent=text;el.className=`process-status ${kind||''}`;}
  const installButton=$('#install-button'),installMessage=$('#install-message');
  let installPrompt=null;
  const isIOS=/iphone|ipad|ipod/i.test(navigator.userAgent)||(navigator.platform==='MacIntel'&&navigator.maxTouchPoints>1);
  const isInstalled=()=>window.matchMedia('(display-mode: standalone)').matches||navigator.standalone===true;
  if(isIOS&&!isInstalled()){installButton.hidden=false;installButton.textContent='Add to Home Screen';}
  window.addEventListener('beforeinstallprompt',event=>{event.preventDefault();installPrompt=event;if(!isInstalled()){installButton.hidden=false;installButton.textContent='Install app';}});
  window.addEventListener('appinstalled',()=>{installPrompt=null;installButton.hidden=true;installMessage.textContent='Sonora is installed on this device.';installMessage.hidden=false;});
  installButton.addEventListener('click',async()=>{
    if(isIOS&&!installPrompt){installMessage.textContent='On iPhone or iPad, tap Share in Safari, then choose “Add to Home Screen”.';installMessage.hidden=false;return;}
    if(!installPrompt){installMessage.textContent='Use your browser menu and choose “Install app” or “Add to Home screen”.';installMessage.hidden=false;return;}
    const prompt=installPrompt;installPrompt=null;await prompt.prompt();
    const result=await prompt.userChoice;
    installMessage.textContent=result.outcome==='accepted'?'Sonora is being installed.':'Install was cancelled; you can try again from this button.';
    installMessage.hidden=false;
  });
  $('#offline-button').addEventListener('click',async()=>{
    const msg=$('#settings-message');if(!('serviceWorker'in navigator)){msg.textContent='This browser does not support service workers; offline caching is unavailable here.';return;}
    if(!window.isSecureContext){msg.textContent='Offline caching needs HTTPS or localhost.';return;}
    try{
      const regs=await navigator.serviceWorker.getRegistrations(),scope=new URL('./',location.href).href;
      const reg=regs.find(item=>item.scope===scope),cacheNames=await caches.keys(),shellName=cacheNames.find(name=>name==='sonora-shell-v2');
      const cache=shellName?await caches.open(shellName):null,entries=cache?await cache.keys():[];
      msg.textContent=reg?.active&&entries.length>=8?`Offline app shell is ready (${entries.length} files cached).`:'Service worker is not active or the complete app shell is not cached yet. Reload while online and check again.';
    }catch(_){msg.textContent='Service worker or cache access is blocked in this browser; offline status could not be verified.';}
  });
  if('serviceWorker'in navigator && window.isSecureContext) {
    window.addEventListener('load',()=>navigator.serviceWorker.register('./sw.js').catch(()=>{}));
  }
  nextExercise();
})();
