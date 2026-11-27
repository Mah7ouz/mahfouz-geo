# موقع محمد محفوظ — جيولوجي تعدين

موقع شخصي/خدمي عربي (RTL) ثابت، بدون أي خطوة بناء — HTML/CSS/JS فقط. يعمل مباشرة على GitHub Pages.

## الصفحات

| الملف | الوصف |
|---|---|
| `index.html` | الرئيسية: نبذة، الخدمات، طريقة العمل، المحاكي، أحدث المقالات |
| `about.html` | صفحة «عنّي»: النبذة، الخبرة، الشهادات، المهارات |
| `simulator.html` | صفحة منتج محاكي منجم الفوسفات + زر فتح الأداة |
| `articles.html` | قائمة المقالات (تُقرأ من `articles/articles.json`) |
| `article.html?slug=...` | عارض المقال (يقرأ `articles/<slug>.md` ويحوّله من Markdown) |
| `contact.html` | التواصل + نموذج Formspree |
| `admin.html` | لوحة كتابة ونشر المقالات |

## نشر مقال جديد (بدون برمجة)

1. افتح `admin.html` من الموقع نفسه (مثال: `https://mah7ouz.github.io/mahfouz-geo/admin.html`).
2. المرة الأولى فقط: الصق رمز وصول GitHub (Fine-grained PAT بصلاحية `Contents: Read and write` على هذا الريبو). يُحفظ في متصفحك فقط.
3. اكتب العنوان والمقتطف والنص (Markdown) وشاهد المعاينة، ثم اضغط «نشر المقال على الموقع».
4. يُنشأ ملف `articles/<slug>.md` ويُحدَّث `articles/articles.json` تلقائيًا، ويظهر المقال خلال دقيقة تقريبًا.
5. بديل يدوي: زر «تنزيل الملفات» يعطيك ملف المقال لرفعه بنفسك.

## نموذج التواصل (Formspree)

النموذج في `contact.html` يعمل عبر Formspree. نقطة الربط موجودة في السطر:

```html
<form id="contact-form" data-endpoint="https://formspree.io/f/XXXXXXX" ...>
```

استبدل `XXXXXXX` بمعرّف النموذج من لوحة Formspree. إذا لم تُضبط النقطة، يفتح النموذج بريد الزائر برسالة جاهزة كحل احتياطي.

## التشغيل محليًا

لا يحتاج بناء. لتجربة المقالات محليًا شغّل خادمًا بسيطًا (مقال Markdown يُقرأ عبر fetch):

```bash
python3 -m http.server 8000
```

ثم افتح `http://localhost:8000`.

## النشر على GitHub Pages

1. ارفع كل الملفات إلى الريبو.
2. Settings ← Pages ← Source: `Deploy from a branch` ← Branch: `main` / `(root)`.
3. الرابط: `https://<user>.github.io/<repo>/`
