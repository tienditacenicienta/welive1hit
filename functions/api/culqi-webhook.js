const json=(d,s=200)=>new Response(JSON.stringify(d),{status:s,headers:{"Content-Type":"application/json; charset=utf-8","Cache-Control":"no-store"}});
// Culqi card charges are confirmed synchronously by /api/charge after the API response.
// Do not trust unauthenticated webhook payloads to mark an order as paid.
export async function onRequestPost({request}){await request.text();return json({received:true,verification:"handled_by_charge_api"})}
export async function onRequestGet(){return json({service:"ONE HIT Culqi webhook",status:"ready"})}
