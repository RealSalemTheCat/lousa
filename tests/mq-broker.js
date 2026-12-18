// broker MQTT 3.1.1 mínimo para teste: CONNECT/SUBSCRIBE/PUBLISH QoS0/PINGREQ
const WS=require('ws');const WebSocketServer=WS.Server||WS.WebSocketServer;
const wss=new WebSocketServer({port:+process.argv[2]||18830,handleProtocols:p=>'mqtt'});
const subs=new Map(); // ws -> Set(topic)
const rl=n=>{const a=[];do{let d=n%128;n=Math.floor(n/128);if(n)d|=128;a.push(d)}while(n);return Buffer.from(a)};
wss.on('connection',ws=>{subs.set(ws,new Set());
 ws.on('close',()=>subs.delete(ws));
 ws.on('message',buf=>{let b=Buffer.from(buf);while(b.length>1){let i=1,len=0,m=1,d;do{d=b[i++];len+=(d&127)*m;m*=128}while(d&128);const body=b.subarray(i,i+len);const t=b[0]>>4;b=b.subarray(i+len);
  if(t===1)ws.send(Buffer.from([0x20,2,0,0]));
  else if(t===8){const id=body.subarray(0,2);let p=2;const rc=[];while(p<body.length){const l=body.readUInt16BE(p);subs.get(ws).add(body.subarray(p+2,p+2+l).toString());p+=l+3;rc.push(0)}ws.send(Buffer.concat([Buffer.from([0x90,2+rc.length]),id,Buffer.from(rc)]))}
  else if(t===10){const l=body.readUInt16BE(0);subs.get(ws).delete(body.subarray(2,2+l).toString())}
  else if(t===12)ws.send(Buffer.from([0xD0,0]));
  else if(t===3){const l=body.readUInt16BE(0);const tp=body.subarray(2,2+l).toString();const pkt=Buffer.concat([Buffer.from([0x30]),rl(body.length),body]);for(const[w,s]of subs)if(s.has(tp)&&w.readyState===1)setTimeout(()=>{if(w.readyState===1)w.send(pkt)},+process.env.LAT||0)}}});});
console.log('up');
