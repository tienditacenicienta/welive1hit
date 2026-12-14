const CATALOG={"SAKURA JPN":3,"BONUM":59,"CLASSIC ONE HIT":45,"I LOVE HATERS":59,"HEART":59,"NIGHT FLOW":59,"HAKUNA":59};
const json=(data,status=200)=>new Response(JSON.stringify(data),{status,headers:{"Content-Type":"application/json; charset=utf-8","Cache-Control":"no-store"}});
export async function onRequestPost({request,env}){
 if(!env.CULQI_SECRET_KEY||!env.CULQI_PUBLIC_KEY)return json({error:"Culqi no está configurado. Verifica CULQI_PUBLIC_KEY y CULQI_SECRET_KEY en Cloudflare."},503);
 if(!env.DB)return json({error:"La base de datos de pedidos no está conectada."},503);
 let body;try{body=await request.json()}catch{return json({error:"Solicitud inválida."},400)}
 if(!Array.isArray(body.items)||!body.items.length||body.items.length>30)return json({error:"La bolsa no contiene productos válidos."},400);
 const phone=String(body.phone||"").replace(/\D/g,""),email=String(body.email||"").trim().toLowerCase();
 if(!/^9\d{8}$/.test(phone))return json({error:"Ingresa un celular peruano válido."},400);
 if(!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)||email.length>120)return json({error:"Ingresa un correo electrónico válido."},400);
 const items=[];let subtotal=0;
 for(const item of body.items){
  const unit=CATALOG[item?.name],quantity=Number(item?.quantity);
  if(!unit||!Number.isInteger(quantity)||quantity<1||quantity>20||!["S","M","L","XL"].includes(item?.size)||!["Blanco","Negro","Gris","Arena"].includes(item?.color))return json({error:"Uno de los productos no es válido. Revisa talla, color y cantidad."},400);
  subtotal+=unit*quantity;items.push({name:item.name,color:item.color,size:item.size,quantity,unit_price:unit});
 }
 const testFree=items.length===1&&items[0].name==="SAKURA JPN"&&items[0].quantity===1,free=testFree||subtotal>199;
 const shipping=free?{label:"ENVÍO GRATIS",cost:0}:{delivery:{label:"Domicilio (Solo Lima)",cost:15},shalom:{label:"Recojo en Shalom",cost:10}}[body.shipping_method];
 if(!shipping||(free&&body.shipping_method!=="free")||(!free&&body.shipping_method==="free"))return json({error:"Selecciona un método de envío válido."},400);
 const total=subtotal+shipping.cost;if(!Number.isFinite(total)||total<=0||total>10000)return json({error:"El total del pedido no es válido."},400);
 const reference="1HIT-"+crypto.randomUUID(),saved=[...items,{name:shipping.label,color:"—",size:"—",quantity:1,unit_price:shipping.cost,is_shipping:true},{_meta:{shipping_label:shipping.label,shipping_cost:shipping.cost,products_total:subtotal,phone,email}}];
 try{await env.DB.prepare("INSERT INTO orders (id, external_reference, status, amount, currency, items) VALUES (?, ?, 'pending', ?, 'PEN', ?)").bind(reference,reference,total,JSON.stringify(saved)).run()}
 catch(error){console.error("Could not save ONE HIT order",String(error));return json({error:"No pudimos guardar tu pedido."},503)}
 return json({reference,amount:Math.round(total*100),public_key:env.CULQI_PUBLIC_KEY});
}
