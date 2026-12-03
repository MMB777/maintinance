import { useEffect, useState, type FormEvent } from 'react';
import { must, supabase } from '../sb';

const FIELDS = [
  { key: 'nameAr', label: 'اسم الشركة (عربي)', hint: 'يظهر في كل شاشات التطبيقين' },
  { key: 'nameEn', label: 'اسم الشركة (إنجليزي)' },
  { key: 'tagline', label: 'العبارة التعريفية', hint: 'تظهر تحت الاسم في شاشة البداية' },
  { key: 'crNumber', label: 'رقم السجل التجاري', ltr: true },
  { key: 'vatNumber', label: 'الرقم الضريبي', ltr: true, hint: '15 رقمًا، يظهر في الفاتورة الضريبية' },
  { key: 'phone', label: 'هاتف الشركة', ltr: true },
  { key: 'address', label: 'العنوان' },
] as const;

type Form = Record<(typeof FIELDS)[number]['key'], string> & { logoUrl: string; hqLat: string; hqLng: string };
const EMPTY: Form = { nameAr: '', nameEn: '', tagline: '', crNumber: '', vatNumber: '', phone: '', address: '', logoUrl: '', hqLat: '', hqLng: '' };

export default function Settings() {
  const [f, setF] = useState<Form>(EMPTY);
  const [msg, setMsg] = useState<{ ok: boolean; text: string } | null>(null);
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    supabase.from('company_settings').select('*').eq('id', 1).maybeSingle().then(({ data: d }) => {
      if (!d) return;
      setF({
        nameAr: d.name_ar, nameEn: d.name_en, tagline: d.tagline, crNumber: d.cr_number, vatNumber: d.vat_number,
        phone: d.phone, address: d.address, logoUrl: d.logo_url,
        hqLat: d.hq_lat != null ? String(d.hq_lat) : '', hqLng: d.hq_lng != null ? String(d.hq_lng) : '',
      });
    });
  }, []);

  async function uploadLogo(file: File) {
    setBusy(true);
    try {
      if (file.size > 5 * 1024 * 1024) throw new Error('size');
      const path = `logo-${Date.now()}`;
      await must(supabase.storage.from('company').upload(path, file, { contentType: file.type }));
      const url = supabase.storage.from('company').getPublicUrl(path).data.publicUrl;
      setF((x) => ({ ...x, logoUrl: url }));
      setMsg({ ok: true, text: 'تم رفع الشعار، اضغط «حفظ» لاعتماده' });
    } catch {
      setMsg({ ok: false, text: 'تعذر رفع الشعار (الحد الأقصى 5 ميجابايت)' });
    } finally {
      setBusy(false);
    }
  }

  async function save(e: FormEvent) {
    e.preventDefault();
    if (f.nameAr.trim().length < 2) return setMsg({ ok: false, text: 'أدخل اسم الشركة' });
    if (f.vatNumber && !/^3\d{13}3$/.test(f.vatNumber)) return setMsg({ ok: false, text: 'الرقم الضريبي 15 رقمًا يبدأ وينتهي بالرقم 3' });
    setBusy(true);
    try {
      await must(supabase.from('company_settings').update({
        name_ar: f.nameAr.trim(), name_en: f.nameEn.trim(), tagline: f.tagline.trim(), cr_number: f.crNumber.trim(),
        vat_number: f.vatNumber.trim(), phone: f.phone.trim(), address: f.address.trim(), logo_url: f.logoUrl,
        hq_lat: f.hqLat ? Number(f.hqLat) : null, hq_lng: f.hqLng ? Number(f.hqLng) : null,
        updated_at: new Date().toISOString(),
      }).eq('id', 1));
      setMsg({ ok: true, text: 'تم الحفظ. يظهر التغيير في التطبيقات فورًا.' });
    } catch {
      setMsg({ ok: false, text: 'تعذر الحفظ' });
    } finally {
      setBusy(false);
    }
  }

  return (
    <>
      <h1>إعدادات الشركة</h1>
      <form className="card panel" onSubmit={save}>
        <div className="row">
          {FIELDS.map((x) => (
            <label key={x.key} className="f">
              {x.label}
              <input value={f[x.key]} onChange={(e) => setF({ ...f, [x.key]: e.target.value })} dir={'ltr' in x && x.ltr ? 'ltr' : undefined} />
              {'hint' in x && x.hint ? <span className="muted">{x.hint}</span> : null}
            </label>
          ))}
        </div>
        <h3>نقطة الانطلاق (المقر)</h3>
        <p className="muted">تُستخدم في المرحلة الثانية لحساب رحلة الفني ذهابًا وعودة. انسخ الإحداثيات من خرائط Google.</p>
        <div className="row">
          <label className="f">خط العرض<input value={f.hqLat} onChange={(e) => setF({ ...f, hqLat: e.target.value })} placeholder="24.4672" dir="ltr" /></label>
          <label className="f">خط الطول<input value={f.hqLng} onChange={(e) => setF({ ...f, hqLng: e.target.value })} placeholder="39.6111" dir="ltr" /></label>
        </div>
        <h3>الشعار</h3>
        <div className="row">
          {f.logoUrl ? <img src={f.logoUrl} alt="شعار الشركة" style={{ width: 80, height: 80, objectFit: 'contain', border: '1px solid var(--border)', borderRadius: 12 }} /> : null}
          <input type="file" accept="image/png,image/jpeg,image/webp" onChange={(e) => e.target.files?.[0] && uploadLogo(e.target.files[0])} />
        </div>
        <p className="muted">ملاحظة: اسم التطبيق تحت الأيقونة وفي متجر Google Play لا يتغير من هنا، ويحتاج تحديثًا للتطبيق.</p>
        {msg ? <div className={msg.ok ? 'ok' : 'error'} role="status">{msg.text}</div> : null}
        <div><button className="btn" disabled={busy}>حفظ</button></div>
      </form>
    </>
  );
}
