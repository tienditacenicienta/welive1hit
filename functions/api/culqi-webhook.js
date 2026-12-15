const json=(d,s=200)=>new Response(JSON.stringify(d),{status:s,headers:{"Content-Type":"application/json; charset=utf-8","Cache-Control":"no-store"}});
export async function onRequestPost({request,env}){
 if(!env.CULQI_SECRET_KEY||!env.DB)return json({error:"Webhook no configurado."},503);
 let event;try{event=await request.json()}catch{return json({error:"Evento inválido."},400)}
 const orderId=String(event?.data?.object?.id||event?.data?.id||event?.object?.id||"");
 if(!orderId.startsWith("ord_"))return json({received:true,ignored:true});
 let response,data;
 try{
  response=await fetch("https://api.culqi.com/v2/orders/"+encodeURIComponent(orderId),{headers:{"Authorization":"Bearer "+env.CULQI_SECRET_KEY,"Accept":"application/json"}});
  data=await response.json();
 }catch(e){console.error("Culqi webhook verification failed",String(e));return json({error:"No se pudo verificar la orden."},502)}
 if(!response.ok)return json({error:"Culqi no permitió verificar la orden."},502);
 if(String(data.state||"").toLowerCase()!=="paid")return json({received:true,verified:false,state:data.state||"unknown"});
 const reference=String(data.metadata?.onehit_reference||data.order_number||"");
 if(!/^1HIT-[0-9a-f-]{36}$/i.test(reference))return json({received:true,ignored:true,reason:"reference_missing"});
 const row=await env.DB.prepare("SELECT items,amount,status FROM orders WHERE id=?").bind(reference).first();
 if(!row)return json({received:true,ignored:true,reason:"local_order_missing"});
 let items=[];try{items=JSON.parse(row.items)}catch{}
 const meta=items.find(item=>item?._meta)?._meta||{};
 if(meta.culqi_order_id!==orderId||Number(data.amount)!==Math.round(Number(row.amount)*100))return json({error:"La orden de Culqi no coincide con el pedido local."},409);
 if(row.status==="paid")return json({received:true,verified:true,already_paid:true});
 await env.DB.prepare("UPDATE orders SET status='paid',payment_id=?,updated_at=CURRENT_TIMESTAMP WHERE id=? AND status='pending'").bind(orderId,reference).run();
 return json({received:true,verified:true,status:"paid",reference});
}
export async function onRequestGet(){return json({service:"ONE HIT Culqi webhook",status:"ready",event:"order.status.changed"})}
