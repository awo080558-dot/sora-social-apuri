import { NextResponse } from "next/server";

const instruction = `あなたはSNS投稿の感情を天気に分類する分類器です。読者の印象ではなく投稿者の感情を判定してください。
晴れ=喜び、楽しさ、安心、満足、達成感、期待など肯定的感情が中心。
曇り=中立、戸惑い、軽い不満、複雑な気持ち、または否定的出来事が受容や立ち直りで弱まっている。
雨=悲しみ、不安、落胆、苛立ち、不満など否定的感情が中心。ただし攻撃性や精神的苦痛は極端ではない。
雷雨=極端に強い否定感情、日常生活への深刻な影響、強い攻撃・人格否定・排除や加害願望。
複数感情は投稿全体で最も強い感情を優先し、中心を特定できなければ曇り。
自分の成功を喜ぶ軽い優越感は晴れ。他人の失敗や不幸を喜ぶ軽い悪意は曇り、相手のさらなる不幸や苦痛を望む場合は雷雨。
JSONのみで返してください: {"weather":"sunny|cloudy|rainy|storm","reason":"短い理由"}`;

export async function POST(request:Request){
  const apiKey=process.env.GEMINI_API_KEY;
  if(!apiKey)return NextResponse.json({available:false},{status:200});
  try{
    const {text}=await request.json() as {text?:string};
    if(!text?.trim())return NextResponse.json({available:false},{status:400});
    const response=await fetch("https://generativelanguage.googleapis.com/v1beta/models/gemini-2.5-flash-lite:generateContent",{
      method:"POST",
      headers:{"Content-Type":"application/json","x-goog-api-key":apiKey},
      body:JSON.stringify({contents:[{parts:[{text:`${instruction}\n\n投稿:\n${text}`}]}],generationConfig:{responseMimeType:"application/json",temperature:0}}),
    });
    if(!response.ok)return NextResponse.json({available:false},{status:200});
    const payload=await response.json() as {candidates?:{content?:{parts?:{text?:string}[]}[]}[]};
    const raw=payload.candidates?.[0]?.content?.parts?.[0]?.text||"";
    const result=JSON.parse(raw) as {weather?:string;reason?:string};
    if(!["sunny","cloudy","rainy","storm"].includes(result.weather||""))return NextResponse.json({available:false});
    return NextResponse.json({available:true,weather:result.weather,reason:result.reason||""});
  }catch{
    return NextResponse.json({available:false},{status:200});
  }
}
