(()=>{
function drawFootMap(gId, heelHot, ballHot){
  var g = document.getElementById(gId);
  var zones = [
    {cx:45, cy:26, r:16, val:0.5},
    {cx:45, cy:60, r:20, val:ballHot},
    {cx:45, cy:112, r:16, val:0.35},
    {cx:45, cy:142, r:22, val:heelHot}
  ];
  var path = 'M45 4c14 0 20 12 20 24 0 10-5 13-2 22 3 10 12 18 12 40 0 22-14 38-30 38S15 112 15 90c0-22 9-30 12-40 3-9-2-12-2-22C25 16 31 4 45 4Z';
  g.innerHTML = '<clipPath id="'+gId+'clip"><path d="'+path+'"/></clipPath>' +
    '<path d="'+path+'" fill="#EEF3F0" stroke="#DEE7E1" stroke-width="1.5"/>' +
    zones.map(function(z){
      var color = z.val>0.55 ? '#E85A3B' : (z.val>0.4 ? '#F4A93D' : '#12946F');
      var op = 0.25+z.val*0.6;
      return '<circle cx="'+z.cx+'" cy="'+z.cy+'" r="'+z.r+'" fill="'+color+'" opacity="'+op+'" clip-path="url(#'+gId+'clip)"/>';
    }).join('') +
    '<path d="'+path+'" fill="none" stroke="#5C7268" stroke-width="1.2"/>';
}
drawFootMap('foot-left', 0.45, 0.5);
drawFootMap('foot-right', 0.68, 0.55);

function drawHistory(elId){
  var el = document.getElementById(elId);
  var days = ['月','火','水','木','金','土','日'];
  var vals = [0.62, 0.71, 0.55, 0.80, 0.68, 0.40, 0.30];
  el.innerHTML = vals.map(function(v,i){
    var h = Math.round(v*80);
    return '<div class="hbar-wrap"><div class="hbar" style="height:'+h+'px"><span>'+(v*1.4).toFixed(2)+'</span></div><div class="hbar-day">'+days[i]+'</div></div>';
  }).join('');
}
drawHistory('history-bars');
var coupons = [
  {shop:'みんなのマート', title:'お惣菜10%引きクーポン', cost:800, icon:'🛒'},
  {shop:'スマイルコンビニ', title:'ドリンク1本無料', cost:500, icon:'🥤'},
  {shop:'カフェ・ノキ', title:'コーヒー50円引き', cost:300, icon:'☕'},
  {shop:'みんなのマート', title:'冷凍食品まとめ買い割引', cost:1200, icon:'🧊'}
];

let balance=1240
function render(){
 document.querySelector('#points').textContent=balance+' pt'
 const list=document.querySelector('#offers')
 list.innerHTML=''
 for(const c of coupons){
  const row=document.createElement('div')
  row.className='row'
  row.innerHTML='<div>'+c.shop+'<br>'+c.title+'<br>'+c.cost+' pt</div><button>交換</button>'
  const btn=row.lastElementChild
  btn.disabled=balance<c.cost
  btn.onclick=()=>{
   if(balance<c.cost)return
   balance-=c.cost
   document.querySelector('#redeemed').textContent=c.title+'を模擬交換しました'
   render()
  }
  list.append(row)
 }
}
render()
})()
