"use client";

import { useMemo, useState } from "react";
import {
  normalizePqcInventoryItem,
  PQC_ALGORITHMS,
  PQC_EXPOSURE,
  PQC_MIGRATION_CHECKLIST,
  PQC_PRIORITY,
  PQC_RETENTION,
  PQC_ROLES,
  PQC_STATUS
} from "@/lib/pqc-inventory.mjs";

type RecordInput = {
  assetName: string;
  owner: string;
  product: string;
  role: string;
  algorithm: string;
  retention: string;
  exposure: string;
  status: string;
  priority: string;
  migrationDate: string;
  referenceUrl: string;
  notes: string;
};
type InventoryRecord = {
  id: string;
  assetName: string;
  owner: string;
  product: string;
  role: string;
  algorithm: string;
  algorithmClass: string;
  retention: string;
  exposure: string;
  status: string;
  priority: string;
  migrationDate: string | null;
  referenceUrl: string | null;
  notes: string;
  assessmentBasis: string;
  cryptographicDiscoveryPerformed: boolean;
  complianceVerified: boolean;
  certificationClaimed: boolean;
};

const emptyRecord: RecordInput = {
  assetName: "",
  owner: "",
  product: "",
  role: "key_establishment",
  algorithm: "unknown",
  retention: "unknown",
  exposure: "unknown",
  status: "not_inventoried",
  priority: "not_assessed",
  migrationDate: "",
  referenceUrl: "",
  notes: ""
};

const copy = {
  en: {
    title: "Post-quantum migration planner",
    subtitle: "Cryptographic inventory and owner-led transition planning",
    disclosure: "Self-reported planning only. This tool does not scan systems, inspect certificates, test algorithms, generate keys, change TLS, or certify compliance.",
    add: "Add inventory record",
    export: "Export migration plan",
    inventory: "Cryptographic inventory",
    empty: "No inventory records have been entered.",
    checklist: "Migration readiness checklist",
    addRecord: "Add record",
    asset: "System / asset name",
    owner: "Responsible owner or team",
    product: "Product / protocol / component",
    role: "Cryptographic role",
    algorithm: "Algorithm observed by owner",
    retention: "Data confidentiality / retention period",
    exposure: "System exposure",
    status: "Self-reported migration status",
    priority: "Owner-assessed priority",
    date: "Target migration date (optional)",
    reference: "Evidence / vendor documentation URL (HTTPS)",
    notes: "Notes and dependencies",
    attested: "Self-reported",
    notVerified: "Not independently verified",
    remove: "Remove",
    standards: "NIST reference standards",
    sourceNote: "FIPS 203 defines ML-KEM for key establishment; FIPS 204 defines ML-DSA and FIPS 205 defines SLH-DSA for digital signatures. HQC and FALCON remain in standardization/development status in the current NIST material.",
    exported: "Migration plan exported locally.",
    invalid: "Review the highlighted validation messages before exporting.",
    noScore: "No automatic risk score, compliance grade, or certification is generated."
  },
  ar: {
    title: "مخطط الانتقال إلى تشفير ما بعد الكم",
    subtitle: "جرد تشفيري وخطة انتقال يحددها مالك النظام",
    disclosure: "تخطيط وإدخال ذاتي فقط. الأداة لا تفحص الأنظمة ولا الشهادات ولا تختبر الخوارزميات ولا تولّد المفاتيح ولا تغيّر TLS ولا تمنح شهادة امتثال.",
    add: "إضافة سجل جرد",
    export: "تصدير خطة الانتقال",
    inventory: "الجرد التشفيري",
    empty: "لم تتم إضافة سجلات جرد بعد.",
    checklist: "قائمة جاهزية الانتقال",
    addRecord: "إضافة سجل",
    asset: "اسم النظام أو الأصل",
    owner: "المالك أو الفريق المسؤول",
    product: "المنتج أو البروتوكول أو المكوّن",
    role: "دور التشفير",
    algorithm: "الخوارزمية التي يحددها المالك",
    retention: "حساسية البيانات وفترة الاحتفاظ",
    exposure: "مدى تعرض النظام",
    status: "حالة الانتقال المبلّغ عنها ذاتياً",
    priority: "الأولوية التي يحددها المالك",
    date: "موعد الانتقال المستهدف (اختياري)",
    reference: "رابط الأدلة أو توثيق المورّد (HTTPS)",
    notes: "ملاحظات وتبعيات",
    attested: "مبلّغ عنه ذاتياً",
    notVerified: "غير متحقق منه بصورة مستقلة",
    remove: "حذف",
    standards: "مراجع NIST",
    sourceNote: "يحدد FIPS 203 معيار ML-KEM لتأسيس المفاتيح، ويحدد FIPS 204 معيار ML-DSA وFIPS 205 معيار SLH-DSA للتوقيعات الرقمية. ما زال HQC وFALCON ضمن مسار التقييس/التطوير وفق مواد NIST الحالية.",
    exported: "تم تصدير الخطة محلياً.",
    invalid: "راجع رسائل التحقق قبل التصدير.",
    noScore: "لا تُنشأ درجة مخاطر أو درجة امتثال أو شهادة تلقائية."
  }
};

const labels: Record<string, Record<string, string>> = {
  roles: {
    key_establishment: "Key establishment / تأسيس المفاتيح",
    digital_signature: "Digital signature / التوقيع الرقمي",
    symmetric_encryption: "Symmetric encryption / التشفير المتماثل",
    hashing: "Hashing / التجزئة",
    other: "Other / آخر"
  },
  algorithms: {
    unknown: "Unknown / غير معروف",
    RSA: "RSA",
    "ECDH/ECDSA": "ECDH / ECDSA",
    "Finite-field DH/DSA": "Finite-field DH / DSA",
    "ML-KEM (FIPS 203)": "ML-KEM · FIPS 203",
    "ML-DSA (FIPS 204)": "ML-DSA · FIPS 204",
    "SLH-DSA (FIPS 205)": "SLH-DSA · FIPS 205",
    "HQC (standardization underway)": "HQC · standardization underway",
    "FALCON (FIPS 206 in development)": "FALCON · FIPS 206 in development",
    AES: "AES",
    "SHA-2/SHA-3": "SHA-2 / SHA-3",
    other: "Other / آخر"
  },
  retention: {
    less_than_1_year: "< 1 year / أقل من سنة",
    "1_to_5_years": "1–5 years / ١–٥ سنوات",
    more_than_5_years: "> 5 years / أكثر من ٥ سنوات",
    unknown: "Unknown / غير معروف"
  },
  exposure: {
    public_network: "Public network / شبكة عامة",
    internal_network: "Internal network / شبكة داخلية",
    offline: "Offline / غير متصل",
    unknown: "Unknown / غير معروف"
  },
  status: {
    not_inventoried: "Not inventoried / لم يُجرد",
    inventory_started: "Inventory started / بدأ الجرد",
    migration_planned: "Migration planned / الانتقال مخطط",
    pilot_testing: "Pilot testing / اختبار تجريبي",
    transitioned_self_reported: "Transitioned · self-reported / انتقل وفق إفادة المالك",
    blocked: "Blocked / متعثر"
  },
  priority: {
    not_assessed: "Not assessed / غير محدد",
    low: "Low / منخفض",
    medium: "Medium / متوسط",
    high: "High / مرتفع"
  }
};

export default function PqcMigrationPlanner() {
  const [locale, setLocale] = useState<"en" | "ar">("en");
  const [form, setForm] = useState<RecordInput>(emptyRecord);
  const [records, setRecords] = useState<InventoryRecord[]>([]);
  const [checks, setChecks] = useState<Record<string, boolean>>({});
  const [errors, setErrors] = useState<string[]>([]);
  const [message, setMessage] = useState("");
  const t = copy[locale];

  const completed = useMemo(
    () => PQC_MIGRATION_CHECKLIST.filter(item => checks[item.id] === true).length,
    [checks]
  );

  function update<K extends keyof RecordInput>(key: K, value: RecordInput[K]) {
    setForm(current => ({ ...current, [key]: value }));
    setErrors([]);
    setMessage("");
  }

  function addRecord(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const result = normalizePqcInventoryItem(form);
    setErrors(result.errors);
    if (!result.ok) return;
    setRecords(current => [...current, { ...result.item, migrationDate: result.item.migrationDate ?? null, referenceUrl: result.item.referenceUrl ?? null, id: crypto.randomUUID() }]);
    setForm(emptyRecord);
    setErrors([]);
    setMessage("");
  }

  function removeRecord(id: string) {
    setRecords(current => current.filter(item => item.id !== id));
  }

  function exportPlan() {
    const payload = {
      schemaVersion: 1,
      exportedAtUtc: new Date().toISOString(),
      scope: "Owner-supplied inventory and migration planning. Not cryptographic discovery, certification, compliance verification, or proof of deployment.",
      checklist: PQC_MIGRATION_CHECKLIST.map(item => ({
        id: item.id,
        completedByOwner: checks[item.id] === true
      })),
      inventory: records
    };
    const blob = new Blob([JSON.stringify(payload, null, 2)], { type: "application/json" });
    const href = URL.createObjectURL(blob);
    const anchor = document.createElement("a");
    anchor.href = href;
    anchor.download = "foresight-pqc-migration-plan.json";
    anchor.click();
    URL.revokeObjectURL(href);
    setMessage(t.exported);
  }

  const listItems = {
    roles: PQC_ROLES,
    algorithms: PQC_ALGORITHMS,
    retention: PQC_RETENTION,
    exposure: PQC_EXPOSURE,
    status: PQC_STATUS,
    priority: PQC_PRIORITY
  };

  return (
    <section className="cyber-section pqc-section" dir={locale === "ar" ? "rtl" : "ltr"}>
      <div className="cyber-section-head pqc-title-row">
        <div><h2>{t.title}</h2><p className="cyber-muted">{t.subtitle}</p></div>
        <select aria-label="PQC planner language" value={locale} onChange={event => setLocale(event.target.value as "en" | "ar")}>
          <option value="en">English</option>
          <option value="ar">العربية</option>
        </select>
      </div>

      <div className="pqc-disclosure"><strong>{t.disclosure}</strong><p>{t.noScore}</p></div>

      <div className="pqc-form-wrap">
        <form className="pqc-form" onSubmit={addRecord}>
          <div className="pqc-grid">
            <label>{t.asset}<input required maxLength={140} value={form.assetName} onChange={event => update("assetName", event.target.value)} /></label>
            <label>{t.owner}<input maxLength={100} value={form.owner} onChange={event => update("owner", event.target.value)} /></label>
            <label>{t.product}<input maxLength={160} value={form.product} onChange={event => update("product", event.target.value)} /></label>
            <label>{t.role}<select value={form.role} onChange={event => update("role", event.target.value)}>{listItems.roles.map(value => <option key={value} value={value}>{labels.roles[value]}</option>)}</select></label>
            <label>{t.algorithm}<select value={form.algorithm} onChange={event => update("algorithm", event.target.value)}>{listItems.algorithms.map(value => <option key={value} value={value}>{labels.algorithms[value]}</option>)}</select></label>
            <label>{t.retention}<select value={form.retention} onChange={event => update("retention", event.target.value)}>{listItems.retention.map(value => <option key={value} value={value}>{labels.retention[value]}</option>)}</select></label>
            <label>{t.exposure}<select value={form.exposure} onChange={event => update("exposure", event.target.value)}>{listItems.exposure.map(value => <option key={value} value={value}>{labels.exposure[value]}</option>)}</select></label>
            <label>{t.status}<select value={form.status} onChange={event => update("status", event.target.value)}>{listItems.status.map(value => <option key={value} value={value}>{labels.status[value]}</option>)}</select></label>
            <label>{t.priority}<select value={form.priority} onChange={event => update("priority", event.target.value)}>{listItems.priority.map(value => <option key={value} value={value}>{labels.priority[value]}</option>)}</select></label>
            <label>{t.date}<input type="date" value={form.migrationDate} onChange={event => update("migrationDate", event.target.value)} /></label>
          </div>
          <label className="pqc-full-field">{t.reference}<input type="url" value={form.referenceUrl} onChange={event => update("referenceUrl", event.target.value)} placeholder="https://vendor.example.org/pqc-guidance" /></label>
          <label className="pqc-full-field">{t.notes}<textarea rows={3} maxLength={1200} value={form.notes} onChange={event => update("notes", event.target.value)} placeholder={locale === "ar" ? "التبعيات، المورّد، إصدار المكتبة، وخطة الاستعادة..." : "Dependencies, vendor, library version and recovery plan..."} /></label>
          {errors.length > 0 ? <ul className="pqc-errors" role="alert">{errors.map((error, index) => <li key={index}>{error}</li>)}</ul> : null}
          <button className="cyber-button" type="submit">{t.add}</button>
        </form>
      </div>

      <div className="pqc-inventory-head">
        <div><h3>{t.inventory}</h3><span>{records.length} · {t.attested}</span></div>
        <button className="cyber-button secondary" type="button" onClick={exportPlan}>{t.export}</button>
      </div>

      {records.length === 0 ? <p className="cyber-muted">{t.empty}</p> : (
        <div className="pqc-records">
          {records.map(record => (
            <article className="pqc-record" key={record.id}>
              <div className="pqc-record-head"><strong>{record.assetName}</strong><button type="button" onClick={() => removeRecord(record.id)}>{t.remove}</button></div>
              <div className="pqc-record-tags">
                <span>{record.algorithm}</span><span>{labels.roles[record.role]}</span><span>{labels.status[record.status]}</span><span>{labels.priority[record.priority]}</span>
              </div>
              <p>{record.product || "—"} · {record.exposure} · {record.retention}</p>
              {record.owner ? <small>{record.owner}</small> : null}
              {record.migrationDate ? <small>{record.migrationDate}</small> : null}
              {record.referenceUrl ? <a href={record.referenceUrl} target="_blank" rel="noopener noreferrer">{record.referenceUrl}</a> : null}
              <small>{t.attested} · {t.notVerified}</small>
            </article>
          ))}
        </div>
      )}

      <div className="pqc-checklist">
        <div className="pqc-inventory-head"><div><h3>{t.checklist}</h3><span>{completed}/{PQC_MIGRATION_CHECKLIST.length}</span></div></div>
        <div className="pqc-progress"><span style={{ width: ((completed / PQC_MIGRATION_CHECKLIST.length) * 100) + "%" }} /></div>
        {PQC_MIGRATION_CHECKLIST.map(item => (
          <label className="pqc-check" key={item.id}>
            <input type="checkbox" checked={checks[item.id] === true} onChange={event => setChecks(current => ({ ...current, [item.id]: event.target.checked }))} />
            <span><strong>{item.title}</strong><small>{item.detail}</small></span>
          </label>
        ))}
      </div>

      <div className="pqc-standards">
        <h3>{t.standards}</h3>
        <p>{t.sourceNote}</p>
        <ul>
          <li><a href="https://csrc.nist.gov/pubs/fips/203/final" target="_blank" rel="noopener noreferrer">FIPS 203 · ML-KEM</a></li>
          <li><a href="https://csrc.nist.gov/pubs/fips/204/final" target="_blank" rel="noopener noreferrer">FIPS 204 · ML-DSA</a></li>
          <li><a href="https://csrc.nist.gov/pubs/fips/205/final" target="_blank" rel="noopener noreferrer">FIPS 205 · SLH-DSA</a></li>
          <li><a href="https://csrc.nist.gov/pubs/ir/8547/final" target="_blank" rel="noopener noreferrer">NIST IR 8547 · Transition to PQC Standards (2026)</a></li>
        </ul>
      </div>
      {message ? <p className="cyber-muted" role="status">{message}</p> : null}
    </section>
  );
}
