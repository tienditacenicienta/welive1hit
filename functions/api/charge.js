const json=(d,s=200)=>new Response(JSON.stringify(d),{status:s,headers:{"Content-Type":"application/json; charset=utf-8","Cache-Control":"no-store"}});
export async function onRequestPost({request,env}){
 if(!env.CULQI_SECRET_KEY||!env.DB)return json({error:"Culqi no configurado."},503);
 let b;try{b=await request.json()}catch{return json({error:"Solicitud inválida."},400)}
 const ref=String(b.reference||""),token=String(b.token||""),email=String(b.email||"").trim().toLowerCase(),phone=String(b.phone||"").replace(/\D/g,"");
 if(!/^1HIT-[0-9a-f-]{36}$/i.test(ref)||!/^tkn_(test|live)_/.test(token)||!/^9\d{8}$/.test(phone)||!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email))return json({error:"Datos de pago inválidos."},400);
 const order=await env.DB.prepare("SELECT id,status,amount,items FROM orders WHERE id=?").bind(ref).first();if(!order)return json({error:"Pedido no encontrado."},404);if(order.status==="paid")return json({status:"paid",reference:ref});if(order.status!=="pending")return json({error:"Pedido no pendiente. Inicia una nueva compra."},409);
 let items=[];try{items=JSON.parse(order.items)}catch{}const meta=items.find(x=>x?._meta)?._meta||{};
 if((meta.phone&&meta.phone!==phone))return json({error:"Datos de comprador distintos al pedido."},400);
 let r;try{r=await fetch("https://api.culqi.com/v2/charges",{method:"POST",headers:{"Authorization":"Bearer "+env.CULQI_SECRET_KEY,"Content-Type":"application/json","Accept":"application/json","x-culqi-version":"17.01.89"},body:JSON.stringify({amount:Math.round(Number(order.amount)*100),currency_code:"PEN",email,source_id:token,description:"Compra ONE HIT "+ref,metadata:{order_id:ref},antifraud_details:{country_code:"PE",phone_number:Number(phone)}})})}catch(e){console.error("Culqi network error",String(e));return json({error:"No se pudo conectar con Culqi."},502)}
 const data=await r.json().catch(()=>({}));if(!r.ok){const msg=data.user_message||data.merchant_message||data.message||"Pago rechazado por Culqi.";await env.DB.prepare("UPDATE orders SET status='rejected',updated_at=CURRENT_TIMESTAMP WHERE id=? AND status='pending'").bind(ref).run();return json({error:msg},402)}
 const ok=String(data.state||"").toLowerCase()==="exitosa"||String(data.response_code||"").toLowerCase()==="venta_exitosa";if(!ok)return json({error:"Culqi no confirmó el pago. No vuelvas a pagar todavía."},202);
 await env.DB.prepare("UPDATE orders SET status='paid',payment_id=?,updated_at=CURRENT_TIMESTAMP WHERE id=? AND status='pending'").bind(String(data.id||""),ref).run();return json({status:"paid",reference:ref});
}