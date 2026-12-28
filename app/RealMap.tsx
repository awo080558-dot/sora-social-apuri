"use client";

import { ChartNoAxesColumnIncreasing, Heart, MessageCircle, Repeat2, Upload } from "lucide-react";
import { type MouseEvent, useEffect, useRef, useState } from "react";

const areaTrendWeather=(name:string)=>{
  const trends=[{key:"sunny",label:"晴れ"},{key:"cloudy",label:"曇り"},{key:"rainy",label:"雨"},{key:"storm",label:"雷雨"}];
  const hash=[...name].reduce((sum,char)=>sum+(char.codePointAt(0)||0),0);
  return trends[hash%trends.length];
};

const mapWeatherSvg=(weather:string)=>{
  if(weather==="sunny")return '<img class="forecast-map-icon weather-sun" src="/weather-sun.png" alt="">';
  if(weather==="cloudy")return '<img class="forecast-map-icon weather-cloud" src="/weather-cloud.png" alt="">';
  if(weather==="rainy")return '<span class="forecast-map-icon weather-rain"><img class="rain-cloud-piece" src="/weather-rain-cloud.png" alt=""><img class="rain-drop-piece drop-one" src="/weather-rain-drop-one.png" alt=""><img class="rain-drop-piece drop-two" src="/weather-rain-drop-two.png" alt=""><img class="rain-drop-piece drop-three" src="/weather-rain-drop-three.png" alt=""></span>';
  return '<img class="forecast-map-icon weather-storm" src="/weather-storm.png" alt="">';
};

type MapReplyPost={id:number;weather:"sunny"|"cloudy"|"rainy"|"storm";name:string;handle:string;avatar:string;time:string;body:string;replies:string;reposts:string;likes:string;views:string};

// 地図の投稿は「その地域にいる人の普段のつぶやき」として表示する。
// 地名や観光地を無理に入れず、場所を選んでも自然な日常投稿になるようにする。
const residentBodies=[
  "朝、近所のパン屋に寄ったら焼きたてが出ていて、予定より少しゆっくり帰ってきた。",
  "仕事帰りにスーパーへ。目当てのものは売り切れだったけど、別のお菓子を買ってしまった。",
  "今日は家で洗濯を片付けながら音楽を聴いていた。窓を開けたら風が気持ちよかった。",
  "いつもの道で季節の花が咲いているのに気づいた。こういう小さな変化がうれしい。",
  "昼休みに同僚と最近見た映画の話をした。帰りにおすすめされていた作品を探してみる。",
  "夕方に少し散歩した。特別なことはないけれど、歩くだけで気分が軽くなった。",
  "冷蔵庫の残り物で作った炒め物が思ったよりおいしかった。次も同じ味にできるかは分からない。",
  "朝の支度中に好きな曲が流れてきて、出かけるまでの気分が少し上向いた。",
  "読みかけの本をやっと最後まで読めた。寝る前の少しの時間でも続けてよかった。",
  "今日は作業が思うように進まなかったので、早めに切り上げて温かいものを食べた。",
  "友達から急に電話がきた。用事はなかったけど、声を聞けただけで安心した。",
  "いつも混んでいる時間を避けて出たら、電車で座れた。朝から小さく得をした気分。",
  "家の植物に新しい葉が出ていた。昨日まで気づかなかったことがうれしい。",
  "買い物の帰りに空がきれいだったので、少し遠回りしてから帰った。",
  "予定を詰め込みすぎていたので、ひとつだけ来週に回した。気持ちに余白ができた。",
  "近所の人におすすめの店を教えてもらった。今度、時間のある日に行ってみたい。",
  "洗濯物を取り込んでいたら、風に飛ばされた靴下がベランダの隅から出てきた。",
  "久しぶりに家で料理をした。手間はかかったけど、出来上がるまでの時間も楽しかった。",
  "仕事で小さなミスをした。落ち込んだけど、次に同じことをしない方法は考えられた。",
  "帰宅したら頼んでいた荷物が届いていた。箱を開ける前の時間がいちばん楽しい。",
  "休日の朝に掃除を始めたら、昔なくしたと思っていたものが棚の奥から出てきた。",
  "昼寝をしすぎてしまった。予定は少しずれたけど、久しぶりによく眠れた。",
  "家族と夕飯を食べながら、どうでもいい話で笑った。こういう時間がいちばん落ち着く。",
  "帰り道で犬の散歩をしている人と目が合った。犬がしっぽを振ってくれてうれしかった。",
  "明日の予定を確認していたら、楽しみにしていた約束が近づいていることに気づいた。",
];

export function RealMap({notify,onOpenReply}:{notify:(message:string)=>void;onOpenReply:(post:MapReplyPost)=>void}){
  const mapNode=useRef<HTMLDivElement>(null);
  const mapInstance=useRef<import("leaflet").Map|null>(null);
  const [area,setArea]=useState("日本");
  const [zoom,setZoom]=useState(4.5);

  useEffect(()=>{
    let active=true;
    import("leaflet").then(async L=>{
      if(!active||!mapNode.current||mapInstance.current)return;
      const map=L.map(mapNode.current,{
        zoomControl:false,minZoom:4.5,maxZoom:18,zoomSnap:.5,zoomDelta:1,
        wheelDebounceTime:10,wheelPxPerZoomLevel:42,inertia:true,
        inertiaDeceleration:2400,inertiaMaxSpeed:1200,easeLinearity:.18,
        zoomAnimation:true,fadeAnimation:true,markerZoomAnimation:true,
      }).setView([36.4,137.5],4.5);
      const boundary=await fetch("/japan-prefectures.geojson").then(response=>response.json());
      const japan=L.geoJSON(boundary,{
        style:{fillColor:"#c9e5c0",fillOpacity:1,color:"#ffffff",weight:.8},
        onEachFeature:(feature,layer)=>{
          layer.on("click",(event)=>{
            const name=feature?.properties?.nam_ja||"選択エリア";
            setArea(name);
            const bounds=(layer as {getBounds?:()=>import("leaflet").LatLngBounds}).getBounds?.();
            // Tokyo and a few island prefectures have a huge bounding box. If we
            // fit that entire box, the mainland moves to a corner and the map
            // becomes mostly blank. Focus on the point the user actually tapped.
            const extent=bounds?Math.max(bounds.getEast()-bounds.getWest(),bounds.getNorth()-bounds.getSouth()):0;
            if(bounds&&extent<=6){
              map.fitBounds(bounds,{padding:[42,42],animate:true,duration:.35,maxZoom:8});
            }else{
              map.flyTo(event.latlng,7.5,{animate:true,duration:.35});
            }
          });
        },
      }).addTo(map);
      const showWholeJapan=()=>{
        map.invalidateSize({animate:false});
        map.setView([37.2,137.5],4.5,{animate:false});
      };
      showWholeJapan();
      requestAnimationFrame(showWholeJapan);
      const nationalTrend=areaTrendWeather("日本");
      const nationalMarker=L.marker([36.88,138.82],{
        interactive:false,
        icon:L.divIcon({className:"pref-weather-marker national-weather-marker",html:`<span class="map-weather-icon ${nationalTrend.key}">${mapWeatherSvg(nationalTrend.key)}</span>`,iconSize:[52,58],iconAnchor:[26,29]}),
      }).addTo(map);
      const trendMarkers:import("leaflet").Marker[]=[];
      japan.eachLayer(layer=>{
        const featureLayer=layer as import("leaflet").Layer&{feature?:{properties?:{nam_ja?:string}};getBounds?:()=>import("leaflet").LatLngBounds};
        const name=featureLayer.feature?.properties?.nam_ja||"";
        const bounds=featureLayer.getBounds?.();
        if(!name||!bounds)return;
        const trend=areaTrendWeather(name);
        const marker=L.marker(bounds.getCenter(),{
          interactive:false,
          opacity:0,
          icon:L.divIcon({className:"pref-weather-marker",html:`<span class="map-weather-icon ${trend.key}">${mapWeatherSvg(trend.key)}</span>`,iconSize:[36,44],iconAnchor:[18,20]}),
        }).addTo(map);
        trendMarkers.push(marker);
      });
      const updateTrendMarkers=()=>{
        const z=map.getZoom(); setZoom(z);
        const iconScale=Math.min(3.2,Math.max(.88,.88+(z-6)*.45));
        map.getContainer().style.setProperty("--map-weather-scale",String(iconScale));
        const visibleBounds=map.getBounds().pad(-.08);
        nationalMarker.setOpacity(z<6&&visibleBounds.contains(nationalMarker.getLatLng())?1:0);
        trendMarkers.forEach(marker=>marker.setOpacity(z>=6&&visibleBounds.contains(marker.getLatLng())?1:0));
      };
      map.on("moveend zoomend",updateTrendMarkers);
      updateTrendMarkers();
      mapInstance.current=map;
    });
    return()=>{active=false;mapInstance.current?.remove();mapInstance.current=null};
  },[]);

  const areaTrend=areaTrendWeather(area);
  const areaHash=[...area].reduce((sum,char)=>sum+(char.codePointAt(0)||0),0);
  const variedBodies=Array.from({length:6},(_,index)=>residentBodies[(areaHash*3+index*5)%residentBodies.length]);
  const authorPool=[
    {avatar:"☀️",name:"朝の記録",handle:"@asa_no_kiroku"},
    {avatar:"☕",name:"仕事帰りのメモ",handle:"@kaeri_memo"},
    {avatar:"📷",name:"いつもの散歩",handle:"@itsumo_sanpo"},
    {avatar:"🥐",name:"台所から",handle:"@daidokoro_log"},
    {avatar:"🐕",name:"窓辺の人",handle:"@madobe_person"},
    {avatar:"🎧",name:"休日の余白",handle:"@kyujitsu_yohaku"},
  ];
  const times=["8分前","21分前","46分前","1時間前","2時間前","3時間前"];
  const regionalPosts=variedBodies.map((body,index)=>{
    const author=authorPool[(areaHash+index)%authorPool.length];
    return {...author,time:times[index],body};
  });
  const displayedPosts=regionalPosts;
  const engagement=regionalPosts.map((_,index)=>({
    replies:String(2+((areaHash+index*3)%10)),
    reposts:String((areaHash+index)%6),
    likes:String(34+((areaHash*3+index*29)%170)),
    views:String(180+((areaHash*7+index*91)%760)),
  }));
  const openCard=(event:MouseEvent<HTMLElement>,post:MapReplyPost)=>{
    if((event.target as HTMLElement).closest("button,a,input,textarea,label,.photo-avatar"))return;
    onOpenReply(post);
  };
  return <div className="real-map-view">
    <div className="live-area-title"><strong>{area}</strong><span>4月17日　投稿傾向 {areaTrend.label}</span></div>
    <div className="leaflet-map-shell"><div className="leaflet-map" ref={mapNode}/></div>
    <div className="region-feed" key={area}><div className="region-feed-title"><strong>{area}の投稿</strong><span>{displayedPosts.length}件を表示</span></div>{displayedPosts.map((post,index)=>{const counts=engagement[index];const replyPost:MapReplyPost={id:1000+index,weather:areaTrend.key as MapReplyPost["weather"],name:post.name,handle:post.handle,avatar:post.avatar,time:post.time,body:post.body,...counts};return <article className="sora-post unified-post-card region-post-in" style={{animationDelay:`${index*85}ms`}} key={`${area}-${post.handle}`} onClick={event=>openCard(event,replyPost)}><div className="post-head"><div className={`photo-avatar generated-avatar avatar-${(index%6)+1}`}/><div className="identity"><strong>{post.name}</strong><span>{post.handle}</span></div><time>{post.time}</time></div><p>{post.body}</p><div className="metric-row"><button onClick={()=>onOpenReply(replyPost)}><MessageCircle/><span>{counts.replies}</span></button><button onClick={()=>notify("リポストしました")}><Repeat2/><span>{counts.reposts}</span></button><button onClick={()=>notify("いいねしました")}><Heart/><span>{counts.likes}</span></button><button><ChartNoAxesColumnIncreasing/><span>{counts.views}</span></button><button onClick={()=>notify("共有メニューを開きました")}><Upload/></button></div></article>})}</div>
  </div>;
}
