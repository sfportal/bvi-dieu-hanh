/* Supabase giả cho việc chụp ảnh hướng dẫn: thay thư viện supabase-js, trả dữ liệu mẫu trong window.__FX.
   Không gọi mạng, không chạm dữ liệu thật. Ghi (insert, update, upsert, delete) chỉ đổi bộ nhớ trong trang. */
(function(){
  const FX=window.__FX||{tables:{},rpc:{},user:{id:"u-demo",email:"demo@vidu.vn"}};
  const T=FX.tables;
  const get=(r,k)=>r==null?undefined:r[k];
  function Q(table){
    this.t=table; this.f=[]; this.op="select"; this.one=0; this.lim=0; this.ord=null; this.payload=null;
  }
  const P=Q.prototype;
  P.select=function(){ return this; };
  ["insert","upsert","update"].forEach(op=>P[op]=function(p){ this.op=op; this.payload=p; return this; });
  P.delete=function(){ this.op="delete"; return this; };
  P.eq=function(k,v){ this.f.push(r=>String(get(r,k))===String(v)); return this; };
  P.neq=function(k,v){ this.f.push(r=>String(get(r,k))!==String(v)); return this; };
  P.in=function(k,a){ const s=new Set((a||[]).map(String)); this.f.push(r=>s.has(String(get(r,k)))); return this; };
  P.gte=function(k,v){ this.f.push(r=>get(r,k)==null||String(get(r,k))>=String(v)); return this; };
  P.gt=function(k,v){ this.f.push(r=>get(r,k)==null||String(get(r,k))>String(v)); return this; };
  P.lte=function(k,v){ this.f.push(r=>get(r,k)==null||String(get(r,k))<=String(v)); return this; };
  P.lt=function(k,v){ this.f.push(r=>get(r,k)==null||String(get(r,k))<String(v)); return this; };
  P.is=function(k,v){ this.f.push(r=>v===null?get(r,k)==null:get(r,k)===v); return this; };
  P.not=function(k,op,v){ if(op==="is"&&v===null) this.f.push(r=>get(r,k)!=null); return this; };
  P.or=function(q){ const F=(q.match(/[a-z_]+\.(?:eq\.[^,()]+|in\.\([^)]*\))/g)||[]).map(x=>{ const [,k,op,v]=x.match(/^([a-z_]+)\.(eq|in)\.(.*)$/), A=op==="eq"?[v]:v.slice(1,-1).split(","); return r=>A.includes(String(get(r,k))); }); if(F.length) this.f.push(r=>F.some(f=>f(r))); return this; };
  ["filter","match","ilike","like","contains","overlaps","textSearch","range","returns","abortSignal"].forEach(m=>P[m]=function(){ return this; });
  P.order=function(k,o){ this.ord=[k,!o||o.ascending!==false]; return this; };
  P.limit=function(n){ this.lim=n; return this; };
  P.single=function(){ this.one=1; return this; };
  P.maybeSingle=function(){ this.one=2; return this; };
  P.run=function(){
    const rows=T[this.t]||(T[this.t]=[]);
    if(this.op!=="select"){
      if(this.op==="delete"){ const keep=rows.filter(r=>!this.f.every(fn=>fn(r))); T[this.t]=keep; return {data:null,error:null}; }
      const arr=Array.isArray(this.payload)?this.payload:[this.payload];
      if(this.op==="update"){ rows.filter(r=>this.f.every(fn=>fn(r))).forEach(r=>Object.assign(r,this.payload)); return {data:this.one?Object.assign({},this.payload):[this.payload],error:null}; }
      const out=arr.map(x=>Object.assign({id:"x"+Math.random().toString(36).slice(2,10),created_at:new Date().toISOString()},x)); out.forEach(x=>rows.push(x));
      return {data:this.one?out[0]:out,error:null};
    }
    let d=rows.filter(r=>this.f.every(fn=>fn(r)));
    if(this.ord){ const [k,a]=this.ord; d=d.slice().sort((x,y)=>{ const p=x[k],q=y[k]; return (p==null)-(q==null)||(p<q?-1:p>q?1:0)*(a?1:-1); }); }
    if(this.lim) d=d.slice(0,this.lim);
    d=JSON.parse(JSON.stringify(d));
    if(this.one) return {data:d[0]||null,error:this.one===1&&!d[0]?{message:"not found"}:null};
    return {data:d,error:null,count:d.length};
  };
  P.then=function(res,rej){ let r; try{ r=this.run(); }catch(e){ r={data:null,error:{message:String(e)}}; } return Promise.resolve(r).then(res,rej); };

  const session={access_token:"demo-token",user:{id:FX.user.id,email:FX.user.email}};
  function client(){
    return {
      from:t=>new Q(t),
      rpc:(n,a)=>{ const v=FX.rpc[n]; let data=typeof v==="function"?v(a||{}):v; if(data===undefined) data=null; return Promise.resolve({data:JSON.parse(JSON.stringify(data)),error:null}); },
      auth:{
        getSession:async()=>({data:{session},error:null}),
        getUser:async()=>({data:{user:session.user},error:null}),
        onAuthStateChange:()=>({data:{subscription:{unsubscribe(){}}}}),
        signInWithPassword:async()=>({data:{session},error:null}),
        signOut:async()=>({error:null}), updateUser:async()=>({data:{},error:null})
      },
      channel:()=>{ const c={on(){ return c; },subscribe(){ return c; },unsubscribe(){}}; return c; },
      removeChannel(){},
      storage:{from:()=>({upload:async()=>({data:{},error:null}),remove:async()=>({error:null}),getPublicUrl:p=>({data:{publicUrl:"data:,"}}),
        createSignedUrl:async()=>({data:{signedUrl:FX.photo||"data:,"},error:null}),createSignedUrls:async(a)=>({data:(a||[]).map(p=>({path:p,signedUrl:FX.photo||"data:,"})),error:null})})},
      functions:{invoke:async()=>({data:{},error:null})}
    };
  }
  window.supabase={createClient:client};
})();
