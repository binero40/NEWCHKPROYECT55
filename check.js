// functions/api/check.js
export async function onRequestPost({request, env}){
  const cors={'Access-Control-Allow-Origin':'*'};
  const j=(o,s=200)=>new Response(JSON.stringify(o),{status:s,headers:{...cors,'Content-Type':'application/json'}});
  let b; try{b=await request.json();}catch{return j({ok:false,code:'bad_json',msg:'json inválido'},400);}
  const {pan,m,an,cvv}=b||{};
  if(!pan||!m||!an||!cvv) return j({ok:false,code:'falta_dato',msg:'faltan campos'},400);

  const auth={'Authorization':'Bearer '+env.STRIPE_RK,'Content-Type':'application/x-www-form-urlencoded'};
  const p=new URLSearchParams({
    amount:'1',currency:'usd','capture_method':'manual','confirm':'true',
    'automatic_payment_methods[enabled]':'true','automatic_payment_methods[allow_redirects]':'never',
    'payment_method_data[type]':'card',
    'payment_method_data[card][number]':pan,
    'payment_method_data[card][exp_month]':m,
    'payment_method_data[card][exp_year]':an,
    'payment_method_data[card][cvc]':cvv
  });
  const r=await fetch('https://api.stripe.com/v1/payment_intents',{method:'POST',headers:auth,body:p});
  const d=await r.json();

  if(d.error){
    const code=d.error.decline_code||d.error.code||'error';
    const muerta=['incorrect_number','invalid_number','expired_card'].includes(code);
    return j({ok:false,live:!muerta,code,msg:d.error.message||''});
  }
  if(d.status==='succeeded') return j({ok:true,live:true,code:'aprobada'});
  if(d.status==='requires_action') return j({ok:true,live:true,code:'requiere_3ds'});
  const e=d.last_payment_error||{};
  return j({ok:false,live:true,code:e.decline_code||e.code||'declinada',msg:e.message||''});
}
