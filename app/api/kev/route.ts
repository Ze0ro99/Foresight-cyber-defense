import { NextResponse } from "next/server";
export const runtime="nodejs";
export const dynamic="force-dynamic";
export const maxDuration=10;

export async function GET(){
  try{
    const response=await fetch("https://www.cisa.gov/sites/default/files/feeds/known_exploited_vulnerabilities.json",{
      headers:{Accept:"application/json"},cache:"force-cache",next:{revalidate:300},signal:AbortSignal.timeout(8000)
    });
    if(!response.ok)throw new Error("CISA HTTP "+response.status);
    const payload=await response.json() as {vulnerabilities?:Array<Record<string,unknown>>};
    const vulnerabilities=(Array.isArray(payload.vulnerabilities)?payload.vulnerabilities:[])
      .filter(item=>typeof item.cveID==="string"&&/^CVE-\d{4}-\d{4,}$/.test(item.cveID))
      .sort((a,b)=>String(b.dateAdded??"").localeCompare(String(a.dateAdded??"")))
      .slice(0,100)
      .map(item=>({
        cveID:String(item.cveID),vendorProject:String(item.vendorProject??""),product:String(item.product??""),
        vulnerabilityName:String(item.vulnerabilityName??""),shortDescription:String(item.shortDescription??""),
        requiredAction:String(item.requiredAction??""),dateAdded:String(item.dateAdded??""),dueDate:String(item.dueDate??""),
        knownRansomwareCampaignUse:String(item.knownRansomwareCampaignUse??"Unknown"),
        nvdUrl:"https://nvd.nist.gov/vuln/detail/"+String(item.cveID)
      }));
    return NextResponse.json({status:"ok",fetchedAtUtc:new Date().toISOString(),vulnerabilities},{
      headers:{"Cache-Control":"public, s-maxage=300, stale-while-revalidate=600"}
    });
  }catch{
    return NextResponse.json({status:"unavailable",fetchedAtUtc:null,vulnerabilities:[]},{status:503,headers:{"Cache-Control":"no-store"}});
  }
}
