const CATALOG={"SAKURA JPN":3,"BONUM":59,"CLASSIC ONE HIT":45,"I LOVE HATERS":59,"HEART":59,"NIGHT FLOW":59,"HAKUNA":59};
const json=(d,s=200)=>new Response(JSON.stringify(d),{status:s,headers:{"Content-Type":"application/json; charset=utf-8","Cache-Control":"no-store"}});
export async function onRequestPost({request,env}){
 if(!env.CULQI_PUBLIC_KEY||!env.CULQI_SECRET_KEY)return json({error:"Configura CULQI_PUBLIC_KEY y CULQI_SECRET_KEY en Cloudflare."},503);
 if(!env.DB)return json({error:"Base de datos de pedidos no conectada."},503);
 let b;try{b=await request.json()}catch{return json({error:"Solicitud inválida."},400)}
 if(!Array.isArray(b.items)||!b.items.length||b.items.length>30)return json({error:"Bolsa inválida."},400);
 const phone=String(b.phone||"").replace(/\D/g,""),email=String(b.email||"").trim().toLowerCase();
 if(!/^9\d{8}$/.test(phone)||!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email))return json({error:"Ingresa un celular y correo válidos."},400);
 let subtotal=0;const items=[];
 for(const i of b.items){const price=CATALOG[i?.name],q=Number(i?.quantity);if(!price||!Number.isInteger(q)||q<1||q>20||!["S","M","L","XL"].includes(i?.size)||!["Blanco","Negro","Gris","Arena"].includes(i?.color))return json({error:"Producto, talla o color inválido."},400);subtotal+=price*q;items.push({name:i.name,color:i.color,size:i.size,quantity:q,unit_price:price})}
 const free=(items.length===1&&items[0].name==="SAKURA JPN"&&items[0].quantity===1)||subtotal>199;
 const shipping=free?{label:"ENVÍO GRATIS",cost:0}:{delivery:{label:"Domicilio (Solo Lima)",cost:15},shalom:{label:"Recojo en Shalom",cost:10}}[b.shipping_method];
 if(!shipping||(free&&b.shipping_method!=="free")||(!free&&b.shipping_method==="free"))return json({error:"Selecciona un método de envío válido."},400);
 const total=subtotal+shipping.cost,ref="1HIT-"+crypto.randomUUID(),saved=[...items,{name:shipping.label,color:"—",size:"—",quantity:1,unit_price:shipping.cost,is_shipping:true},{_meta:{shipping_label:shipping.label,shipping_cost:shipping.cost,phone,email}}];
 try{await env.DB.prepare("INSERT INTO orders (id,external_reference,status,amount,currency,items) VALUES (?,?,'pending',?,'PEN',?)").bind(ref,ref,total,JSON.stringify(saved)).run()}catch(e){console.error("Order save failed",String(e));return json({error:"No se pudo guardar el pedido."},503)}
 return json({reference:ref,amount:Math.round(total*100),public_key:env.CULQI_PUBLIC_KEY});
}