class Trial {
 constructor(sensor,condition,config){
   this.id='S'+Date.now()
   this.started=new Date().toISOString()
   this.start=performance.now()
   this.sensor=sensor
   this.condition=condition
   this.config=config
   this.rows=[]
   this.count=this.invalid=this.sum=this.quiet=0
   this.last=null
   this.base=null
   this.armed=true
   this.end=''
 }
 add(sample){
   if(this.end) return
   if(!sample){this.invalid++;return}
   const {max,min}=sample
   const [press,release,noise,gap,windows]=this.config
   const t=Math.round(performance.now()-this.start)
   let hit=0, ambiguous=0, interval=''
   if(this.base===null){
     this.sum+=(max+min)/2
     if(this.rows.length===39) this.base=this.sum/40
   } else {
     const down=this.base-min, up=max-this.base
     if(this.armed && down>=press){
       this.armed=false
       this.quiet=0
       if(up>=release) ambiguous=1
       else {
         hit=1
         this.count++
         if(this.last!==null) interval=t-this.last
         this.last=t
         this.interval=interval
       }
     } else if(!this.armed){
       this.quiet=Math.max(down,up)<=noise ? this.quiet+1 : 0
       if(this.quiet>=windows && (this.last===null || t-this.last>=gap)) this.armed=true
     }
   }
   this.rows.push([t,max,min,this.base??'',max-min,hit,ambiguous,this.count,interval,''])
 }
}
