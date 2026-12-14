import test from "node:test";
import assert from "node:assert/strict";
import { buildCyberDefenseIndicatorDraft, getCyberDefensePlaybooks } from "../lib/cyber-defense-playbooks.mjs";
import { readFileSync } from "node:fs";

for (const locale of ["en", "ar"]) {
  test(locale+" defense playbooks contain five operational layers", () => {
    const copy=getCyberDefensePlaybooks(locale);
    assert.equal(copy.stages.length,5);
    assert.deepEqual(copy.stages.map(stage=>stage.id),["isolate","support","clean-layer","migrate","monitor"]);
    assert.ok(copy.stages.every(stage=>stage.tasks.length>=4));
    assert.ok(copy.safety.length>40);
  });
}
test("unsupported locale falls back to English",()=>assert.deepEqual(getCyberDefensePlaybooks("fr"),getCyberDefensePlaybooks("en")));
test("playbooks are planning checklists, not automated containment commands",()=>{
 const serialized=JSON.stringify(getCyberDefensePlaybooks("en")).toLowerCase();
 assert.match(serialized,/does not isolate devices/);
 assert.match(serialized,/owner-approved/);
 assert.doesNotMatch(serialized,/\b(rm -rf|iptables -f|format c:|wipe disk)\b/);
});
const kevItems=[
 {cveID:"CVE-2026-1010",vendorProject:"Vendor A",product:"Product X",vulnerabilityName:"Example vulnerability",shortDescription:"Affected versions require review.",requiredAction:"Apply vendor mitigation after validating exposure.",dateAdded:"2026-12-01",dueDate:"2026-12-10",knownRansomwareCampaignUse:"Known",nvdUrl:"https://nvd.nist.gov/vuln/detail/CVE-2026-1010"},
 {cveID:"CVE-2026-2020",vendorProject:"Vendor B",product:"Product Y",vulnerabilityName:"Another vulnerability",shortDescription:"Product mitigation required.",requiredAction:"Update to vendor-supported fixed release.",dateAdded:"2026-12-02",dueDate:"2026-12-20",knownRansomwareCampaignUse:"Unknown",nvdUrl:"https://nvd.nist.gov/vuln/detail/CVE-2026-2020"}
];
test("indicator draft includes selected CISA records and owner-approved tasks",()=>{
 const draft=buildCyberDefenseIndicatorDraft(kevItems,["CVE-2026-2020"],"2026-12-08T12:00:00Z");
 assert.equal(draft.status,"draft_only");assert.equal(draft.evidence.length,1);
 assert.equal(draft.evidence[0].cveID,"CVE-2026-2020");assert.equal(draft.tasks.length,3);
 assert.ok(draft.tasks.every(task=>task.ownerApprovalRequired===true));assert.match(draft.notice,/nothing is executed/i);
});
test("known ransomware context comes only from the catalog and adds no severity score",()=>{
 const draft=buildCyberDefenseIndicatorDraft(kevItems,["CVE-2026-1010"],null);
 assert.equal(draft.evidence[0].ransomwareCampaignUse,"Known");assert.equal(draft.tasks[2].ransomwareContext,true);
 assert.equal("severity" in draft.evidence[0],false);
});
test("draft rejects empty selection and limits the selection to five",()=>{
 assert.equal(buildCyberDefenseIndicatorDraft(kevItems,[]),null);
 const many=Array.from({length:7},(_,i)=>({...kevItems[0],cveID:"CVE-2026-"+(3000+i)}));
 assert.equal(buildCyberDefenseIndicatorDraft(many,many.map(x=>x.cveID)).evidence.length,5);
});
test("UI uses live CISA API and remains non-executing",()=>{
 const component=readFileSync(new URL("../components/CyberDefensePlaybooks.tsx",import.meta.url),"utf8");
 const route=readFileSync(new URL("../app/api/kev/route.ts",import.meta.url),"utf8");
 assert.ok(component.includes('fetch("/api/kev"'));
 assert.ok(component.includes("buildCyberDefenseIndicatorDraft(items,selected,fetchedAt)"));
 assert.ok(component.includes("no device isolation"));
 assert.ok(route.includes("cveID"));
 assert.ok(route.includes("nvd.nist.gov"));
 assert.ok(!component.includes("applyMitigation("));
 assert.ok(!component.includes("executePlaybook("));
});
