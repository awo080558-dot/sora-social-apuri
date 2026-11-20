import { NextResponse } from "next/server";

const instruction = `【天気判定のルール】
天気の判定では、読者が受ける印象ではなく、投稿に表れている投稿者の感情を判断してください。
晴れ：喜び、楽しさ、安心、満足、達成感、期待など、肯定的な感情が中心となっている。
曇り：中立、戸惑い、軽い不満、複雑な気持ちなどが中心となっている。また、否定的な出来事があっても、受容や立ち直りによって感情が弱まっている。
雨：悲しみ、不安、落胆、苛立ち、不満など、否定的な感情が中心となっている。ただし、攻撃性や精神的苦痛は極端に強くない。
雷雨：否定的な感情が極端に強い、日常生活に深刻な影響が出ている、または他人への強い攻撃や人格否定を含んでいる。
【複数の感情が含まれる場合】
投稿全体で最も強く表れている感情を優先する。中心となる感情を特定できない場合は「曇り」とする。
【雨と雷雨の区別】
「性格が悪い」「人として終わっている」などの人格否定、「消えてほしい」「もっと苦しめばいい」などの排除・加害願望を含む場合は「雷雨」とする。
また、「何も手につかない」「眠れない」「自分には価値がない」「明日が来るのが苦しい」など、精神的苦痛や日常生活への影響が極めて強い場合も「雷雨」とする。
単なる批判、苛立ち、落胆、悲しみで、これらの強さに達していない場合は「雨」とする。
【悪意を含む喜び】
自分の成功や達成を喜ぶことと、他人の失敗や不幸そのものを喜ぶことを明確に区別する。
自分の成功を喜ぶ中で、他人との比較や軽い優越感が含まれていても、肯定的な感情が中心であれば「晴れ」とする。
他人の失敗や不幸そのものを喜び、軽い悪意や満足感を示している場合は「曇り」とする。
相手を強く侮辱している場合や、さらなる不幸や苦痛を望んでいる場合は「雷雨」とする。
必ずJSONのみで返してください: {"weather":"sunny|cloudy|rainy|storm","reason":"短い理由"}`;

export async function POST(request:Request){
  const openAiKey=process.env.OPENAI_API_KEY;
  const apiKey=process.env.GEMINI_API_KEY;
  if(!openAiKey&&!apiKey)return NextResponse.json({available:false},{status:200});
  try{
    const {text}=await request.json() as {text?:string};
    if(!text?.trim())return NextResponse.json({available:false},{status:400});
    if(openAiKey){
      const response=await fetch("https://api.openai.com/v1/chat/completions",{
        method:"POST",
        headers:{"Content-Type":"application/json","Authorization":`Bearer ${openAiKey}`},
        body:JSON.stringify({model:"gpt-4o-mini",messages:[{role:"system",content:instruction},{role:"user",content:`投稿:\n${text}`}],response_format:{type:"json_object"},temperature:0}),
      });
      if(!response.ok)return NextResponse.json({available:false},{status:200});
      const payload=await response.json() as {choices?:{message?:{content?:string}}[]};
      const raw=payload.choices?.[0]?.message?.content||"";
      const result=JSON.parse(raw) as {weather?:string;reason?:string};
      if(!["sunny","cloudy","rainy","storm"].includes(result.weather||""))return NextResponse.json({available:false});
      return NextResponse.json({available:true,weather:result.weather,reason:result.reason||""});
    }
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
