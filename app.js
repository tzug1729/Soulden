const $=id=>document.getElementById(id)
const paths=['M3 10L12 3 21 10V21H15V14H9V21H3Z','M1 12H6L9 3 14 21 17 12H23','M6 4Q1 6 6 16V21H11V16Q15 1 6 4ZM17 9Q13 9 15 16V21H20V16Q24 9 17 9Z','M2 5H22V10Q18 12 22 14V19H2V14Q6 12 2 10ZM14 5V19','M7 8A5 5 0 1 0 17 8A5 5 0 1 0 7 8M3 22Q4 15 12 15T21 22']
const titles=['ホーム','波形','フォーム','クーポン','マイページ']
const nav=document.querySelector('nav')
titles.forEach((name,i)=>{
 const btn=document.createElement('button')
 btn.innerHTML='<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linejoin="round"><path d="'+paths[i]+'"/></svg>'+name
 btn.onclick=()=>show(i)
 nav.append(btn)
})
for(let i=0;i<22;i++){
 $('sole').innerHTML+='<path transform="scale('+(1-i*.041)+')" fill="none" stroke="url(#mint)" stroke-width="1.7" d="M-44 -20 C-76 -108 -26 -144 23 -119 C82 -92 48 -41 37 0 S58 109 12 122 S-46 81 -29 31 Q-21 10 -44 -20Z"/>'
}
const defaults=[150,150,55,250,3]
;['押下閾値','解放閾値','静止幅','最小間隔 (ms)','連続静止窓数'].forEach((name,i)=>{
 $('settings').innerHTML+='<label>'+name+'<input required type="number" min="1" max="'+(i===3?10000:4095)+'" value="'+defaults[i]+'"></label>'
})
const canvas=document.querySelector('canvas')
let closeDevice,trial,busy=false,points=[],frame=0
const active=()=>trial&&!trial.end
function show(index){
 document.querySelectorAll('section').forEach((el,i)=>{
   el.hidden=i!==index
   nav.children[i].classList.toggle('active',i===index)
 })
 document.querySelector('h1').textContent=titles[index]
 window.scrollTo(0,0)
 draw()
}
function draw(){
 if(!canvas.clientWidth)return
 const w=canvas.clientWidth,h=canvas.clientHeight,d=devicePixelRatio
 canvas.width=w*d;canvas.height=h*d
 const ctx=canvas.getContext('2d')
 ctx.scale(d,d)
 const y=v=>10+(4095-v)*(h-20)/4095
 for(const v of [0,1024,2048,3072,4095]){
   ctx.fillStyle='#607970';ctx.fillText(v,0,y(v)+4)
   ctx.fillStyle='#e4efea';ctx.fillRect(32,y(v),w-32,1)
 }
 if(!points.length){
   ctx.fillStyle='#49675e';ctx.font='14px sans-serif'
   ctx.fillText('受信待ち',w/2-18,h*.39)
 }
 for(const [key,color,dash] of [['max','#008457',[]],['min','#305dba',[6,3]],['base','#7f817d',[2,4]]]){
   if(key==='base'&&trial?.base==null)continue
   ctx.beginPath();ctx.strokeStyle=color;ctx.lineWidth=2;ctx.setLineDash(dash)
   points.forEach((p,i)=>ctx.lineTo(32+i*(w-34)/199,y(key==='base'?trial.base:p[key])))
   ctx.stroke()
 }
}
window.addEventListener('resize',draw)
function refresh(){
 frame=0
 const p=points[points.length-1]
 $('max').textContent=p?.max??'—'
 $('min').textContent=p?.min??'—'
 $('base').textContent=trial?.base?.toFixed(1)??'—'
 const rows=trial?.rows
 $('time').textContent=((rows?.[rows.length-1]?.[0]??0)/1000).toFixed(1)+' 秒'
 const html=[['押下回数',trial?.count,'回'],['振幅',p?p.max-p.min:null,'ADC'],['押下間隔',trial?.interval||null,'ms']].map(([name,v,unit])=>'<div>'+name+'<b>'+(v??'—')+'<small>'+unit+'</small></b></div>').join('')
 $('stats').innerHTML=$('summary').innerHTML=html
 if(active()) $('notice').textContent=trial.base===null?'手を離してください　'+rows.length+' / 40':'記録中　'+rows.length+' 件　｜　除外 '+trial.invalid+' 件'
 draw()
}
function sample(p){
 if(!active())return
 trial.add(p)
 if(p){points.push(p);if(points.length>200)points.shift()}
 if(!frame)frame=requestAnimationFrame(refresh)
}
function update(message){
 const done=!!trial?.end
 $('status').textContent=active()?'記録中 · 波形へ':busy?'接続中':closeDevice?'接続済み':'未接続'
 $('status').classList.toggle('live',!!closeDevice)
 $('go').textContent=trial?'波形を見る　→':closeDevice?'計測へ　→':'機器を接続　→'
 $('action').textContent=done?'CSVを保存':active()?'記録を停止':busy?'接続中…':closeDevice?'記録を開始':'機器を接続'
 $('action').disabled=busy||(done&&!trial.rows.length)
 $('disconnect').hidden=!closeDevice
 $('setup').hidden=!!trial
 $('next').hidden=$('result').hidden=!done
 $('notice').textContent=message
 refresh()
}
function stop(reason){
 if(active()) trial.end=reason
 update((reason==='interrupted'?'切断により中断':'停止')+'　'+trial.rows.length+' 件　除外 '+trial.invalid+' 件')
}
function lost(){
 closeDevice=null
 if(active()) stop('interrupted')
 else update('切断しました。'+(trial?'記録は保持しています。':'再接続できます。'))
}
const pair=$('pair')
let attempt=0
function connect(){
 if(closeDevice||trial)return show(1)
 const supported=!!navigator.bluetooth?.requestDevice
 $('pairMessage').textContent=supported
   ?'センサーの電源を入れ、次の画面で「Solden」を選択してください。'
   :'この環境ではBluetoothに接続できません。HTTPSでPCのChrome・Edge、またはiPhoneのBluefyをお試しください。'
 $('choose').disabled=!supported
 $('choose').textContent='機器を選択'
 pair.querySelector('details').open=false
 pair.showModal()
}
function dismiss(){
 attempt++
 busy=false
 pair.close()
 update('Solden に接続してください。')
}
$('dismiss').onclick=dismiss
pair.oncancel=e=>{e.preventDefault();dismiss()}
$('choose').onclick=async()=>{
 if(busy)return
 const id=++attempt
 busy=true
 $('choose').disabled=true
 $('choose').textContent='接続中…'
 $('pairMessage').textContent='機器を選択して、接続が完了するまでお待ちください。'
 try{
   const close=await Device.open(sample,()=>{if(id===attempt)lost()})
   if(id!==attempt)return close()
   closeDevice=close
   busy=false
   pair.close()
   show(1)
   update('接続しました。素子から手を離して記録を開始してください。')
   $('action').focus({preventScroll:true})
 }catch(e){
   if(id!==attempt)return
   busy=false
   $('pairMessage').textContent=e.name==='NotFoundError'?'機器が選択されませんでした。もう一度選択できます。':'接続できませんでした。電源と他の端末との接続を確認してください。'
   $('choose').disabled=false
   $('choose').textContent='もう一度選択'
 }
}
$('status').onclick=connect
$('go').onclick=connect
$('disconnect').onclick=()=>{
 if(active()&&!confirm('記録を中断して切断しますか？'))return
 closeDevice();lost()
}
$('reference').oninput=()=>{
 const input=$('reference')
 $('diff').textContent=input.value&&input.validity.valid?'検出 − 目視　'+(trial.count-Number(input.value))+' 回':''
}
$('next').onclick=()=>{
 if(trial.rows.length&&!confirm('CSVの保存を確認してください。現在の記録を破棄して次へ進みますか？'))return
 trial=null;points=[];$('reference').value='';$('diff').textContent=''
 update(closeDevice?'素子から手を離してください。':'Solden に接続してください。')
}
$('setup').onsubmit=e=>e.preventDefault()
$('action').onclick=async()=>{
 if(trial?.end){
   if(!$('reference').reportValidity())return
   try{
     await Csv.save(trial,$('reference').value)
     $('notice').textContent='保存先を確認してください。再出力もできます。'
   }catch(e){$('notice').textContent='保存を中止しました。記録は保持しています。'}
   return
 }
 if(active())return stop('completed')
 if(!closeDevice)return connect()
 if(!$('setup').checkValidity()){
   document.querySelector('details').open=true
   return $('setup').reportValidity()
 }
 const config=Array.from(document.querySelectorAll('#settings input'),el=>Number(el.value))
 if(config[2]>=Math.min(...config.slice(0,2)))return update('静止幅を押下・解放閾値より小さくしてください。')
 trial=new Trial($('sensor').value,$('condition').value,config)
 points=[]
 update('')
}
window.addEventListener('beforeunload',e=>{
 if(trial?.rows.length){e.preventDefault();e.returnValue=''}
})
show(0)
update('Solden に接続してください。')
