const products=[
 {name:"SAKURA JPN",price:2,color:"Blanco"},
 {name:"BONUM",price:59,color:"Negro",colors:["Negro","Blanco"],imagesByColor:{Negro:"/public/models/model-black.png",Blanco:"/public/models/white-hero.png"}},
 {name:"I LOVE HATERS",price:59,color:"Blanco"},
 {name:"NIGHT FLOW",price:59,color:"Blanco"},
 {name:"HAKUNA",price:59,color:"Negro",colors:["Negro","Blanco"],imagesByColor:{Negro:"/public/models/model-hoodie.png",Blanco:"/public/models/model-hakuna-white.png"}}
];
let current=0,cart=[],timer,selectedSize=null,quantity=1,shippingMethod="",customerPhone="";
const $=s=>document.querySelector(s);
const CART_STORAGE_KEY="onehit-checkout-state-v1";

function persistCheckoutState(){
 try{
  localStorage.setItem(CART_STORAGE_KEY,JSON.stringify({cart,shippingMethod,customerPhone}));
 }catch(error){
  console.warn("No se pudo guardar la bolsa en este navegador.",error);
 }
}
function restoreCheckoutState(){
 try{
  const saved=JSON.parse(localStorage.getItem(CART_STORAGE_KEY)||"null");
  if(!saved||typeof saved!=="object")return;
  if(Array.isArray(saved.cart)){
   cart=saved.cart.filter(item=>
    item&&typeof item.name==="string"&&Number.isFinite(Number(item.price))&&
    typeof item.size==="string"&&Number.isFinite(Number(item.quantity))&&Number(item.quantity)>0
   ).map(item=>({
    name:item.name,price:Number(item.price),color:typeof item.color==="string"?item.color:"Blanco",
    size:item.size,quantity:Math.min(20,Math.max(1,Math.floor(Number(item.quantity))))
   }));
   const currentPrices={"SAKURA JPN":2,"BONUM":59,"CLASSIC ONE HIT":45,"I LOVE HATERS":59,"HEART":59,"NIGHT FLOW":59,"HAKUNA":59,"CREA TU 1HIT":79};
   cart.forEach(item=>{if(Object.prototype.hasOwnProperty.call(currentPrices,item.name))item.price=currentPrices[item.name];});
  }
  shippingMethod=["delivery","shalom","free"].includes(saved.shippingMethod)?saved.shippingMethod:"";
  customerPhone=typeof saved.customerPhone==="string"?saved.customerPhone.replace(/\D/g,"").slice(0,9):"";
 }catch(error){
  cart=[];shippingMethod="";customerPhone="";
  console.warn("No se pudo recuperar la bolsa guardada.",error);
 }
}

function updateHeroColor(){
 const p=products[current];
 const picker=$("#hero-color-picker");
 if(!picker)return;
 picker.hidden=!p.colors;
 if(!p.colors)return;
 picker.querySelectorAll("button").forEach(b=>{
  b.classList.toggle("active",b.dataset.color===p.color);
  b.setAttribute("aria-pressed",String(b.dataset.color===p.color));
 });
 const colorLabel=picker.querySelector("small");
 if(colorLabel)colorLabel.textContent=p.color;
 const slide=$("#model-track").children[current];
 const img=slide?.querySelector("img");
 if(img&&p.imagesByColor?.[p.color]){
  img.src=p.imagesByColor[p.color];
  img.alt="Robot con polo "+p.name+" color "+p.color.toLowerCase();
 }
}
function show(i){
 const next=(i+products.length)%products.length;
 if(next!==current){selectedSize=null;updateSelection()}
 current=next;
 $("#model-track").style.transform=`translateX(-${current*20}%)`;
 $("#slide-number").textContent=`${String(current+1).padStart(2,"0")} / 05`;
 $("#product-name").innerHTML=products[current].name==="I LOVE HATERS"?'I <span class="love-strike">LOVE</span> HATERS':products[current].name.toUpperCase();
 $("#product-price").textContent=`S/ ${products[current].price.toFixed(2)}`;
 updateHeroColor();
 document.querySelectorAll("#indicators button").forEach((b,n)=>b.classList.toggle("active",n===current));
 restart();
}
$("#hero-color-picker")?.querySelectorAll("button").forEach(button=>button.addEventListener("click",()=>{
 const p=products[current];
 if(!p.colors?.includes(button.dataset.color))return;
 p.color=button.dataset.color;
 updateHeroColor();
}));
function restart(){clearInterval(timer);timer=setInterval(()=>show(current+1),5500)}
$("#prev").onclick=()=>show(current-1);
$("#next").onclick=()=>show(current+1);
document.querySelectorAll("#indicators button").forEach((b,i)=>b.onclick=()=>show(i));

let drawerScrollY=0;
function lockPageForDrawer(){
 if(document.body.classList.contains("drawer-open"))return;
 drawerScrollY=window.scrollY||window.pageYOffset||0;
 document.body.classList.add("drawer-open");
 document.body.style.top=`-${drawerScrollY}px`;
}
function unlockPageForDrawer(){
 if(!document.body.classList.contains("drawer-open"))return;
 document.body.classList.remove("drawer-open");
 document.body.style.top="";
 window.scrollTo(0,drawerScrollY);
}
function open(){ lockPageForDrawer();$("#drawer").classList.add("open");$("#backdrop").classList.add("open") }
function close(){ $("#drawer").classList.remove("open");$("#backdrop").classList.remove("open");unlockPageForDrawer() }
$("#bag").onclick=open;
$("#lifestyle-cart-trigger").addEventListener("click",event=>{
 event.preventDefault();
 render();
 open();
});
$("#close").onclick=close;$("#backdrop").onclick=close;

function updateSelection(){
 document.querySelectorAll("#size-options button").forEach(b=>b.classList.toggle("selected",b.dataset.size===selectedSize));
 $("#quantity").textContent=quantity;
}
document.querySelectorAll("#size-options button").forEach(b=>{
 b.addEventListener("click",()=>{
  selectedSize=selectedSize===b.dataset.size?null:b.dataset.size;
  updateSelection();
 });
});
$("#qty-minus").onclick=()=>{quantity=Math.max(1,quantity-1);updateSelection()};
$("#qty-plus").onclick=()=>{quantity=Math.min(20,quantity+1);updateSelection()};

function render(){
 const units=cart.reduce((sum,p)=>sum+p.quantity,0);
 const subtotal=cart.reduce((sum,p)=>sum+p.price*p.quantity,0);
 const noShippingTest=cart.length===1&&cart[0].name==="SAKURA JPN"&&cart[0].quantity===1;
 const freeShipping=noShippingTest||subtotal>199;
 if(freeShipping)shippingMethod="free";
 else if(shippingMethod==="free")shippingMethod="";
 const shippingCost=shippingMethod==="delivery"?15:shippingMethod==="shalom"?10:0;
 persistCheckoutState();
 $("#bag-count").textContent=units;
 $("#subtotal").textContent=`S/ ${subtotal.toFixed(2)}`;
 $("#shipping-total").textContent=noShippingTest?"SIN ENVÍO (PRUEBA)":shippingMethod==="free"?"GRATIS":shippingMethod?`S/ ${shippingCost.toFixed(2)}`:"—";
 $("#grand-total").textContent=`S/ ${(subtotal+shippingCost).toFixed(2)}`;
 $("#shipping-panel").hidden=!cart.length;
 document.querySelectorAll('input[name="shipping"]').forEach(input=>{
  input.disabled=freeShipping;
  input.checked=!freeShipping&&input.value===shippingMethod;
 });
 $("#shipping-free-option").hidden=!freeShipping;
  $("#shipping-free-option").querySelector("b").textContent=noShippingTest?"SIN ENVÍO (PRUEBA)":"ENVÍO GRATIS";
  $("#shipping-free-option").querySelector("small").textContent=noShippingTest?"Prueba de pago sin costo de envío.":"Aplicado por superar S/ 199.";
 $("#checkout").disabled=!cart.length||!shippingMethod||!/^9\d{8}$/.test(customerPhone);
  $("#whatsapp-checkout").disabled=!cart.length||!shippingMethod;
 $("#cart-items").innerHTML=cart.length?cart.map((p,i)=>{
  const product=catalog.find(item=>item.name===p.name);
  const image=product?.imagesByColor?.[p.color]?.[0]||product?.listingImage||product?.images?.[0]||galleryImages[0];
  return `<div class="cart-line">
    <img class="cart-line-image" src="${image}" alt="${p.name}" loading="lazy">
    <div class="cart-line-info"><b>${p.name}</b><small>${p.color||"Blanco"} · Talla ${p.size} · Cant. ${p.quantity}</small></div>
    <div class="cart-line-price"><b>S/ ${(p.price*p.quantity).toFixed(2)}</b><button data-remove="${i}" aria-label="Quitar ${p.name} de la bolsa">×</button></div>
   </div>`;
 }).join(""):"Tu bolsa está vacía.";
 document.querySelectorAll("[data-remove]").forEach(b=>b.onclick=()=>{
  cart.splice(Number(b.dataset.remove),1);render();
 });
}
$("#buy").onclick=()=>{
 if(!selectedSize){
  return;
  return;
 }
 const p=products[current];
 const existing=cart.find(item=>item.name===p.name&&item.color===(p.color||"Blanco")&&item.size===selectedSize);
 if(existing) existing.quantity+=quantity;
 else cart.push({...p,color:p.color||"Blanco",size:selectedSize,quantity});
 render();
 selectedSize=null;quantity=1;updateSelection();
 open();
};
$("#customer-phone").addEventListener("input",event=>{
 customerPhone=event.target.value.replace(/\D/g,"").slice(0,9);
 event.target.value=customerPhone;
 render();
});
document.querySelectorAll('input[name="shipping"]').forEach(input=>input.addEventListener("change",()=>{
 shippingMethod=input.value;render();
}));
$("#whatsapp-checkout").onclick=()=>{
 if(!cart.length||!shippingMethod)return;
 const subtotal=cart.reduce((sum,p)=>sum+p.price*p.quantity,0);
 const freeShipping=subtotal>199;
 const shippingCost=freeShipping?0:shippingMethod==="delivery"?15:shippingMethod==="shalom"?10:0;
 const shippingLabel=freeShipping?"ENVÍO GRATIS":shippingMethod==="delivery"?"Domicilio (Solo Lima)":"Recojo en Shalom";
 const lines=cart.map(p=>`• ${p.name} — ${p.color||"Blanco"} / Talla ${p.size} / Cant. ${p.quantity} — S/ ${(p.price*p.quantity).toFixed(2)}`);
 const message=[
  "¡Hola, ONE HIT! Quiero realizar este pedido por WhatsApp.",
  "",
  "MI PEDIDO:",
  ...lines,
  "",
  `Subtotal productos: S/ ${subtotal.toFixed(2)}`,
  `Envío (${shippingLabel}): ${shippingCost===0?"GRATIS":`S/ ${shippingCost.toFixed(2)}`}`,
  `TOTAL A PAGAR: S/ ${(subtotal+shippingCost).toFixed(2)}`,
  "",
  "Quedo atento/a para coordinar el pago. ¡Gracias!"
 ].join("\n");
 window.location.href="https://wa.me/51960945765?text="+encodeURIComponent(message);
};
$("#checkout").onclick=async()=>{
 if(!cart.length||!shippingMethod||!/^9\d{8}$/.test(customerPhone))return;
 const button=$("#checkout"),label=button.textContent;button.disabled=true;button.textContent="CONECTANDO CON CULQI…";
 try{
  const r=await fetch("/api/create-order",{method:"POST",headers:{"Content-Type":"application/json"},body:JSON.stringify({items:cart.map(({name,color,size,quantity})=>({name,color,size,quantity})),phone:customerPhone,shipping_method:shippingMethod})});
  const d=await r.json();if(!r.ok||!d.reference||!d.public_key)throw Error(d.error||"No se pudo iniciar Culqi.");
  if(!window.CulqiCheckout)throw Error("No cargó Culqi Checkout. Recarga la página.");
  const settings={title:"1HIT",currency:"PEN",amount:d.amount};
  const options={lang:"es",installments:true,modal:true,paymentMethods:{tarjeta:true,yape:true,billetera:false},paymentMethodsSort:["tarjeta","yape"]};
  const Culqi=new CulqiCheckout(d.public_key,{settings,options,appearance:{theme:"default",menuType:"sidebar",buttonCardPayText:"Pagar",rules:{".Culqi-Input":{"font-size":"16px"},".Culqi-Input input":{"font-size":"16px"}}}});
  Culqi.culqi=async()=>{
   if(Culqi.order){Culqi.close();alert("Por ahora este método de billetera no está habilitado. Selecciona Yape o tarjeta.");button.disabled=false;button.textContent=label;return;}if(!Culqi.token){const msg=Culqi.error?.user_message||Culqi.error?.merchant_message||"No se pudo generar el token de pago.";alert(msg);button.disabled=false;button.textContent=label;return;}
   const token=Culqi.token.id;Culqi.close();button.textContent="PROCESANDO PAGO…";
   try{
    const p=await fetch("/api/charge",{method:"POST",headers:{"Content-Type":"application/json"},body:JSON.stringify({reference:d.reference,token,email:Culqi.token.email,phone:customerPhone})});
    const result=await p.json();if(!p.ok||result.status!=="paid")throw Error(result.error||"Culqi no confirmó el pago.");
    localStorage.removeItem(CART_STORAGE_KEY);window.location.assign("/?culqi_return=success&reference="+encodeURIComponent(d.reference));
   }catch(e){alert(e.message);button.disabled=false;button.textContent=label;}
  };
  Culqi.open();button.disabled=false;button.textContent=label;
 }catch(e){alert(e.message||"Error al iniciar el pago.");button.disabled=false;button.textContent=label;}
};

const catalog=[
 {name:"SAKURA JPN",price:2,colors:["Blanco"],images:["/public/models/sakura-jpn/sakura-jpn-front.png","/public/models/sakura-jpn/sakura-jpn-back.png","/public/models/sakura-jpn/sakura-jpn-onbody.png"],listingImage:"/public/models/sakura-jpn/sakura-jpn-back.png"},
 {name:"BONUM",price:59,colors:["Negro","Blanco"],imagesByColor:{Negro:["/public/models/bonum/black-back.png","/public/models/bonum/black-front.png","/public/models/bonum/black-model.png"],Blanco:["/public/models/bonum/white-back.png","/public/models/bonum/white-front.png","/public/models/bonum/white-model.png"]},listingImage:"/public/models/bonum/black-back.png"},
 {name:"CLASSIC ONE HIT",price:45,colors:["Negro","Blanco"],imagesByColor:{Negro:["/public/models/one-hit/black-back.png","/public/models/one-hit/black-front.png","/public/models/one-hit/black-model.png"],Blanco:["/public/models/one-hit/white-back.png","/public/models/one-hit/white-front.png","/public/models/one-hit/white-model.png"]},listingImage:"/public/models/one-hit/black-back.png"},
 {name:"I LOVE HATERS",price:59,colors:["Blanco"],imagesByColor:{Blanco:["/public/models/i-love-haters/white-back.png","/public/models/i-love-haters/white-front.png","/public/models/i-love-haters/white-model.png"]},listingImage:"/public/models/i-love-haters/white-back.png"},
 {name:"HEART",price:59,colors:["Negro","Blanco"],imagesByColor:{Negro:["/public/models/heart/black-back.png","/public/models/heart/black-front.png","/public/models/heart/black-model.png"],Blanco:["/public/models/heart/white-back.png","/public/models/heart/white-front.png","/public/models/heart/white-model.png"]},hoverImagesByColor:{Negro:"/public/models/heart/black-model.png",Blanco:"/public/models/heart/white-model.png"},listingImage:"/public/models/heart/black-back.png"},
 {name:"NIGHT FLOW",price:59,colors:["Blanco"],imagesByColor:{Blanco:["/public/models/night-flow/white-back.png","/public/models/night-flow/white-front.png","/public/models/night-flow/white-model.png"]},listingImage:"/public/models/night-flow/white-back.png"},
 {name:"HAKUNA",price:59,colors:["Blanco","Negro"],imagesByColor:{Blanco:["/public/models/hakuna/white-back.png","/public/models/hakuna/white-front.png","/public/models/hakuna/white-model.png"],Negro:["/public/models/hakuna/black-back.png","/public/models/hakuna/black-front.png","/public/models/hakuna/black-model.png"]},hoverImagesByColor:{Blanco:"/public/models/hakuna/white-model.png",Negro:"/public/models/hakuna/black-model.png"},listingImage:"/public/models/hakuna/white-back.png"},
 {name:"CREA TU 1HIT",price:79,colors:["Negro","Blanco"],imagesByColor:{Negro:["/public/models/crea-tu-1hit/black-front.png","/public/models/crea-tu-1hit/black-back.png"],Blanco:["/public/models/crea-tu-1hit/white-front.png","/public/models/crea-tu-1hit/white-back.png"]},listingImage:"/public/models/crea-tu-1hit/black-front.png",custom:true}
];
const colorHex={Blanco:"#fff",Negro:"#111",Gris:"#929292"};
const galleryImages=[
 "/public/models/mockup-front.svg",
 "/public/models/mockup-back.svg",
 "/public/models/mockup-print-detail.svg",
 "/public/models/mockup-fabric-detail.svg"
];
const productImages=(p,color=null)=>p.imagesByColor?.[color||p.colors[0]]||p.images||galleryImages;
$("#shop-grid").innerHTML=catalog.map((p,i)=>`<article class="shop-card ${p.custom?"is-custom":""}" data-product="${i}">
 <div class="shop-image ${p.custom?"is-custom":""}" role="button" tabindex="0" aria-label="Ver detalles de ${p.name}"><img class="shop-image-primary" src="${p.listingImage||(p.images||galleryImages)[0]}" alt="${p.name} — vista principal" loading="lazy">${(()=>{const hover=p.hoverImagesByColor?.[p.colors[0]]||(p.custom?p.imagesByColor?.[p.colors[0]]?.[1]:p.imagesByColor?p.imagesByColor[p.colors[0]]?.[2]:p.images?.[2]);return hover?`<img class="shop-image-hover" src="${hover}" alt="${p.name} — vista alternativa" loading="lazy" aria-hidden="true">`:""})()}</div>
 <div class="shop-info"><div class="shop-name-row"><h3 class="shop-open-detail" role="button" tabindex="0">${p.name==="I LOVE HATERS"?'I <span class="love-strike">LOVE</span> HATERS':p.name}</h3><b>S/ ${p.price.toFixed(2)}</b></div>
 <div class="shop-color-row"><span class="shop-label">COLOR</span><div class="shop-swatches">${p.colors.map((c,n)=>`<button type="button" class="swatch ${n===0?"active":""}" data-color="${c}" aria-label="${c}" title="${c}" style="--swatch:${colorHex[c]}"></button>`).join("")}</div><span class="selected-color">${p.colors[0]}</span></div>
 <div class="shop-controls"><div class="size-picker"><span class="option-label">TALLA</span><div class="size-options card-sizes"><button type="button" data-size="S">S</button><button type="button" data-size="M">M</button><button type="button" data-size="L">L</button><button type="button" data-size="XL">XL</button></div></div><div class="quantity-picker"><span class="option-label">CANTIDAD</span><div class="quantity-control"><button type="button" class="qty-minus" aria-label="Disminuir">−</button><output class="card-quantity">1</output><button type="button" class="qty-plus" aria-label="Aumentar">+</button></div></div></div>
 <button class="card-add" type="button">${p.custom?"PEDIR MI DISEÑO":"AÑADIR A LA BOLSA"}</button></div></article>`).join("");
let detailProduct=0,detailColor="",detailSize=null,detailQty=1,detailImage=0;
const modal=$("#product-modal"),modalBackdrop=$("#product-modal-backdrop");
function setDetailImage(index){
 detailImage=index;
 $("#detail-main-image").src=productImages(catalog[detailProduct],detailColor)[index];
 $("#detail-main-image").alt=catalog[detailProduct].name+" — vista "+(index+1);
 $("#detail-thumbnails").querySelectorAll("button").forEach((b,n)=>b.classList.toggle("active",n===index));
}
function updateDetailOptions(){
 $("#detail-color-name").textContent=detailColor;
 const p=catalog[detailProduct];
 if(p.imagesByColor){
  const imgs=productImages(p,detailColor);
  $("#detail-thumbnails").innerHTML=imgs.map((src,n)=>'<button type="button" class="'+(n===detailImage?'active':'')+'" data-image="'+n+'" aria-label="Ver imagen '+(n+1)+'"><img src="'+src+'" alt=""></button>').join("");
  $("#detail-thumbnails").querySelectorAll("button").forEach(b=>b.onclick=()=>setDetailImage(Number(b.dataset.image)));
  setDetailImage(Math.min(detailImage,imgs.length-1));
 }
 $("#detail-swatches").querySelectorAll("button").forEach(b=>b.classList.toggle("active",b.dataset.color===detailColor));
 $("#detail-sizes").querySelectorAll("button").forEach(b=>b.classList.toggle("selected",b.dataset.size===detailSize));
 $("#detail-quantity").textContent=detailQty;
}
function openDetail(index,color=null){
 detailProduct=index;
 const p=catalog[index];
 detailColor=color||p.colors[0];detailSize=null;detailQty=1;
 $("#detail-name").innerHTML=p.name==="I LOVE HATERS"?'I <span class="love-strike">LOVE</span> HATERS':p.name;
 $("#detail-price").textContent="S/ "+p.price.toFixed(2);
 $("#detail-main-image").parentElement.classList.toggle("is-custom",Boolean(p.custom));
 modal.classList.toggle("custom-product-open",Boolean(p.custom));
 $("#detail-add").textContent=p.custom?"PEDIR MI DISEÑO":"AÑADIR A LA BOLSA";
 $("#detail-note").textContent=p.custom?"Cuéntanos cómo imaginas tu estampado. Coordinaremos los detalles por WhatsApp.":"Selecciona tu color, talla y cantidad antes de añadir a tu bolsa.";
 $("#detail-swatches").innerHTML=p.colors.map(c=>`<button type="button" class="swatch ${c===detailColor?"active":""}" data-color="${c}" aria-label="${c}" title="${c}" style="--swatch:${colorHex[c]}"></button>`).join("");
 $("#detail-sizes").innerHTML=["S","M","L","XL"].map(size=>`<button type="button" data-size="${size}">${size}</button>`).join("");
 $("#detail-thumbnails").innerHTML=productImages(p,detailColor).map((src,n)=>`<button type="button" class="${n===0?"active":""}" data-image="${n}" aria-label="Ver imagen ${n+1}"><img src="${src}" alt=""></button>`).join("");
 $("#detail-thumbnails").querySelectorAll("button").forEach(b=>b.onclick=()=>setDetailImage(Number(b.dataset.image)));
 $("#detail-swatches").querySelectorAll("button").forEach(b=>b.onclick=()=>{detailColor=b.dataset.color;updateDetailOptions()});
 $("#detail-sizes").querySelectorAll("button").forEach(b=>b.onclick=()=>{detailSize=detailSize===b.dataset.size?null:b.dataset.size;updateDetailOptions()});
 setDetailImage(0);updateDetailOptions();
 modal.classList.add("open");modalBackdrop.classList.add("open");modal.setAttribute("aria-hidden","false");document.body.classList.add("modal-open");
}
function closeDetail(){modal.classList.remove("open");modalBackdrop.classList.remove("open");modal.setAttribute("aria-hidden","true");document.body.classList.remove("modal-open")}
function navigateDetail(direction){
 const next=(detailProduct+direction+catalog.length)%catalog.length;
 openDetail(next);
 modal.scrollTo({top:0,behavior:"smooth"});
}
$("#detail-prev").onclick=()=>navigateDetail(-1);
$("#detail-next").onclick=()=>navigateDetail(1);
$("#detail-close").onclick=closeDetail;modalBackdrop.onclick=closeDetail;
$("#detail-minus").onclick=()=>{detailQty=Math.max(1,detailQty-1);updateDetailOptions()};
$("#detail-plus").onclick=()=>{detailQty=Math.min(20,detailQty+1);updateDetailOptions()};
function requestCustomDesign(color,size,qty){
 const message=["¡Hola, ONE HIT! Quiero pedir mi diseño personalizado.","Producto: CREA TU 1HIT","Color: "+color,"Talla: "+size,"Cantidad: "+qty,"Quiero coordinar los detalles del estampado y confirmar mi pedido. ¡Gracias!"].join("\n");
 const url="https://wa.me/51960945765?text="+encodeURIComponent(message);
 window.location.href=url;
}
$("#detail-add").onclick=(event)=>{
 event.preventDefault();
 event.stopPropagation();
 if(catalog[detailProduct].custom){
  if(!detailSize){$("#detail-sizes").classList.add("needs-size");return}
  requestCustomDesign(detailColor,detailSize,detailQty);
  return;
 }
 if(!detailSize){$("#detail-sizes").classList.add("needs-size");return}
 const p=catalog[detailProduct],item={name:p.name,price:p.price,color:detailColor,size:detailSize,quantity:detailQty};
 const existing=cart.find(x=>x.name===item.name&&x.color===item.color&&x.size===item.size);
 if(existing)existing.quantity+=detailQty;else cart.push(item);
 render();closeDetail();open();
};
document.addEventListener("keydown",e=>{if(modal.classList.contains("open")&&(e.key==="ArrowLeft"||e.key==="ArrowRight")){e.preventDefault();navigateDetail(e.key==="ArrowRight"?1:-1);return}if(e.key==="Escape"){closeDetail();close()}});
document.querySelectorAll(".shop-card").forEach(card=>{
 let chosenColor=catalog[Number(card.dataset.product)].colors[0],chosenSize=null,qty=1;
 const index=Number(card.dataset.product);
 const sizeButtons=card.querySelectorAll(".card-sizes button"),quantityOut=card.querySelector(".card-quantity");
 const openCardDetail=()=>openDetail(index,chosenColor);
 const image=card.querySelector(".shop-image"),name=card.querySelector(".shop-open-detail");
 image.onclick=openCardDetail;image.onkeydown=e=>{if(e.key==="Enter"||e.key===" "){e.preventDefault();openCardDetail()}};
 name.onclick=openCardDetail;name.onkeydown=e=>{if(e.key==="Enter"||e.key===" "){e.preventDefault();openCardDetail()}};
 sizeButtons.forEach(btn=>btn.onclick=()=>{chosenSize=chosenSize===btn.dataset.size?null:btn.dataset.size;sizeButtons.forEach(x=>x.classList.toggle("selected",x.dataset.size===chosenSize))});
 card.querySelector(".qty-minus").onclick=()=>{qty=Math.max(1,qty-1);quantityOut.textContent=qty};
 card.querySelector(".qty-plus").onclick=()=>{qty=Math.min(20,qty+1);quantityOut.textContent=qty};
 card.querySelectorAll(".swatch").forEach(btn=>btn.onclick=()=>{
  chosenColor=btn.dataset.color;
  card.querySelectorAll(".swatch").forEach(x=>x.classList.toggle("active",x===btn));
  card.querySelector(".selected-color").textContent=chosenColor;
  const img=card.querySelector(".shop-image img");
    const product=catalog[index];
    if(product.imagesByColor){img.src=product.imagesByColor[chosenColor][0];img.style.filter="none";const hover=card.querySelector(".shop-image-hover");if(hover){hover.src=product.hoverImagesByColor?.[chosenColor]||(product.custom?product.imagesByColor[chosenColor][1]:product.imagesByColor[chosenColor][2]||product.imagesByColor[chosenColor][0]);}}
    else img.style.filter=chosenColor==="Negro"?"brightness(.72) contrast(1.15)":chosenColor==="Gris"?"grayscale(.7)":"none";
 });
 card.querySelector(".card-add").onclick=(event)=>{
  event.preventDefault();
  event.stopPropagation();
  const p=catalog[index];
  if(p.custom){
   if(!chosenSize){card.querySelector(".card-sizes").classList.add("needs-size");return}
   requestCustomDesign(chosenColor,chosenSize,qty);
   return;
  }
  if(!chosenSize){card.querySelector(".card-sizes").classList.add("needs-size");return}
  const item={name:p.name,price:p.price,color:chosenColor,size:chosenSize,quantity:qty};
  const existing=cart.find(x=>x.name===item.name&&x.color===item.color&&x.size===item.size);
  if(existing)existing.quantity+=qty;else cart.push(item);
  render();open();
 };
});
restoreCheckoutState();
$("#customer-phone").value=customerPhone;
document.querySelectorAll('input[name="shipping"]').forEach(input=>{
 input.checked=input.value===shippingMethod;
});
updateSelection();show(0);render();

/* ONE HIT manifesto: independent phrase and finale layers */
(()=>{
 const phrase=document.getElementById("manifesto-changing");
 const fixed=document.querySelector(".manifesto-fixed");
 const line=document.querySelector(".manifesto-line");
 const finale=document.getElementById("manifesto-finale");
 if(!phrase||!fixed||!line||!finale)return;
 const phrases=["toqué fondo.","fallé mil veces.","no me rendí.","encontré un camino."];
 const wait=ms=>new Promise(resolve=>window.setTimeout(resolve,ms));
 const showPhrase=async(text)=>{
  /* Only the changing phrase fades; the opening words never move or fade here */
  phrase.classList.add("is-changing");
  await wait(650);
  phrase.textContent=text;
  phrase.classList.remove("is-changing");
  await wait(2800);
 };
 const showFinale=async()=>{
  /* Fade both parts of the outgoing sentence together */
  phrase.classList.add("is-changing");
  fixed.classList.add("is-hidden");
  await wait(650);
  /* Remove both outgoing text nodes only after their fade has completed */
  fixed.style.display="none";
  phrase.style.display="none";
  line.classList.add("manifesto-final");
  finale.classList.add("is-visible");
  void finale.offsetWidth;
  finale.classList.add("manifesto-wipe");
  await wait(4200);
  finale.classList.remove("manifesto-wipe");
  finale.classList.add("is-changing");
  await wait(650);
  finale.classList.remove("is-visible","is-changing");
  line.classList.remove("manifesto-final");
  phrase.textContent=phrases[0];
  phrase.classList.remove("is-changing");
  phrase.style.display="";
  fixed.style.display="";
  fixed.classList.remove("is-hidden");
  await wait(2800);
 };
 const run=async()=>{
  await wait(2800);
  while(true){
   for(let i=1;i<phrases.length;i++) await showPhrase(phrases[i]);
   await showFinale();
  }
 };
 run();
})();


/* ONE HIT: confirm the payment from the server, then register shipping in LATAM5S. */
(()=>{
 const LATAM5S_FORM_URL="https://www.latam5s.com/form?merchant=u_ke3k4u5of";
 const params=new URLSearchParams(window.location.search);
 const result=params.get("culqi_return")||params.get("mp_return"),reference=params.get("reference"),preview=params.get("culqi_preview")==="success";
 if((!result||!reference)&&!preview)return;
 document.body.classList.add("onehit-payment-return");
 const banner=document.createElement("section");
 banner.id="onehit-order-result";
 banner.setAttribute("role","status");
 banner.innerHTML='<button type="button" class="onehit-banner-close" aria-label="Cerrar aviso" title="Cerrar aviso">×</button><div class="onehit-order-result-inner"><div class="onehit-confirm-heading"><strong class="onehit-order-result-title">Estamos verificando tu pago…</strong></div><p class="onehit-order-result-copy">Un momento, estamos consultando la confirmación de Culqi.</p><div class="onehit-order-result-detail"></div></div>';
 document.body.prepend(banner);
 const title=banner.querySelector(".onehit-order-result-title");
 const copy=banner.querySelector(".onehit-order-result-copy");
 const detail=banner.querySelector(".onehit-order-result-detail");
 const closeButton=banner.querySelector(".onehit-banner-close");
 closeButton.addEventListener("click",()=>{banner.remove();});
 if(result==="failure"){title.textContent="No se completó el pago.";copy.textContent="Puedes volver a la tienda e intentarlo nuevamente.";return;}
 if(result==="pending"){title.textContent="Tu pago está pendiente.";copy.textContent="Estamos esperando la confirmación de Culqi. No vuelvas a pagar mientras verificamos la operación.";}
 const wait=ms=>new Promise(resolve=>setTimeout(resolve,ms));
 let completed=false;
 async function verifyPayment(){
  if(completed)return;
  title.textContent="Estamos verificando tu pago…";
  copy.textContent="Consultamos el estado actualizado de tu pedido. No cierres esta página.";
  detail.replaceChildren();
  let order=null;
  for(let attempt=0;attempt<40;attempt++){
   try{
    const response=await fetch("/api/order-status?reference="+encodeURIComponent(reference),{cache:"no-store"});
    const data=await response.json();
    if(response.ok&&data.status==="paid"){order=data;break;}
    if(response.ok&&["cancelled","rejected","error"].includes(data.status)){
     title.textContent="El pago no fue aprobado.";
     copy.textContent="Tu pedido no figura como pagado. Puedes volver a la tienda e intentarlo nuevamente.";
     return;
    }
   }catch(error){}
   await wait(1500);
  }
  if(!order){
   title.textContent="Tu pago sigue en verificación.";
   copy.textContent="Aún no recibimos la confirmación definitiva de Culqi. No vuelvas a pagar. Puedes volver a comprobar el estado.";
   const retry=document.createElement("button");
   retry.type="button";retry.className="onehit-register-link";retry.textContent="VOLVER A COMPROBAR EL PAGO";
   retry.addEventListener("click",verifyPayment,{once:true});
   detail.append(retry);
   return;
  }
  completed=true;
  const shortId="1HIT-"+reference.replace(/^1HIT-/,"").slice(0,8).toUpperCase();
  title.textContent="¡Pago confirmado!";
  copy.textContent="";
  copy.hidden=true;
  title.insertAdjacentHTML("afterend",'<span class="onehit-confirm-check" aria-label="Pago aprobado"><svg viewBox="0 0 48 48" aria-hidden="true"><path d="M24 2.5 29.5 5l6-.2 3.1 5.1 5.2 3.1-.2 6 2.5 5.5-2.5 5.5.2 6-5.2 3.1-3.1 5.1-6-.2-5.5 2.5-5.5-2.5-6 .2-3.1-5.1-5.2-3.1.2-6L2 24.5 4.5 19l-.2-6 5.2-3.1 3.1-5.1 6 .2z"/><path d="m14.5 24.5 6.2 6.2 13-13"/></svg></span><div class="onehit-countdown-ring" aria-label="Redirección en 10 segundos"><svg viewBox="0 0 100 100" aria-hidden="true"><circle class="onehit-ring-track" cx="50" cy="50" r="44"/><circle class="onehit-ring-progress" cx="50" cy="50" r="44"/></svg><span><b id="onehit-countdown">10</b><small>seg</small></span></div>');
  detail.innerHTML='<div class="onehit-confirm-card"><h2>Tu compra está casi lista.</h2><p class="onehit-confirm-instruction">SERÁS REDIRIGIDO PARA COMPLETAR TUS DATOS DE ENVÍO</p><a class="onehit-register-link" href="'+LATAM5S_FORM_URL+'" id="onehit-register-link">SÍ, REGISTRAR MI ENVÍO</a></div>';
  const link=banner.querySelector("#onehit-register-link"),count=banner.querySelector("#onehit-countdown"),ring=banner.querySelector(".onehit-ring-progress");
  let seconds=10;
  requestAnimationFrame(()=>{if(ring)ring.classList.add("is-running");});
  const interval=setInterval(()=>{
   seconds--;if(count)count.textContent=String(seconds);
   if(seconds<=0){clearInterval(interval);window.location.assign(LATAM5S_FORM_URL);}
  },1000);
  link.addEventListener("click",()=>clearInterval(interval),{once:true});
 }
 if(preview){
  completed=true;
  title.textContent="¡Pago confirmado!";
  copy.textContent="";
  copy.hidden=true;
  title.insertAdjacentHTML("afterend",'<span class="onehit-confirm-check" aria-label="Pago aprobado"><svg viewBox="0 0 48 48" aria-hidden="true"><path d="M24 2.5 29.5 5l6-.2 3.1 5.1 5.2 3.1-.2 6 2.5 5.5-2.5 5.5.2 6-5.2 3.1-3.1 5.1-6-.2-5.5 2.5-5.5-2.5-6 .2-3.1-5.1-5.2-3.1.2-6L2 24.5 4.5 19l-.2-6 5.2-3.1 3.1-5.1 6 .2z"/><path d="m14.5 24.5 6.2 6.2 13-13"/></svg></span><div class="onehit-countdown-ring" aria-label="Vista previa del contador"><svg viewBox="0 0 100 100" aria-hidden="true"><circle class="onehit-ring-track" cx="50" cy="50" r="44"/><circle class="onehit-ring-progress" cx="50" cy="50" r="44"/></svg><span><b>10</b><small>seg</small></span></div>');
  detail.innerHTML='<div class="onehit-confirm-card"><h2>Tu compra está casi lista.</h2><p class="onehit-confirm-instruction">SERÁS REDIRIGIDO PARA COMPLETAR TUS DATOS DE ENVÍO</p><a class="onehit-register-link" href="#" id="onehit-register-link">SÍ, REGISTRAR MI ENVÍO</a></div>';
  banner.querySelector("#onehit-register-link").addEventListener("click",event=>event.preventDefault());
  const ring=banner.querySelector(".onehit-ring-progress");
  const previewCount=banner.querySelector(".onehit-countdown-ring b");
  let previewSeconds=10;
  if(previewCount)previewCount.textContent=String(previewSeconds);
  requestAnimationFrame(()=>{if(ring)ring.classList.add("is-running");});
  const previewInterval=setInterval(()=>{
   previewSeconds=Math.max(0,previewSeconds-1);
   if(previewCount)previewCount.textContent=String(previewSeconds);
   if(previewSeconds===0)clearInterval(previewInterval);
  },1000);
  return;
 }
 verifyPayment();
})();
 /* Ensure the muted lifestyle clips autoplay on mobile Safari when permitted. */
(()=>{
 const startLifestyleVideos=()=>document.querySelectorAll('.film-tile video').forEach(video=>{
  video.muted=true;video.defaultMuted=true;video.volume=0;video.loop=true;video.autoplay=true;video.controls=false;video.playsInline=true;
  const attempt=video.play();if(attempt&&typeof attempt.catch==='function')attempt.catch(()=>{});
 });
 if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',startLifestyleVideos,{once:true});else startLifestyleVideos();
 window.addEventListener('pageshow',startLifestyleVideos);
 document.addEventListener('visibilitychange',()=>{if(!document.hidden)startLifestyleVideos()});
 ['touchstart','scroll'].forEach(event=>window.addEventListener(event,startLifestyleVideos,{passive:true,once:true}));
})();

/* I LOVE HATERS assets are stored in public/models/i-love-haters. */
