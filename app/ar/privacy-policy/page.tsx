import { Card, CardContent } from "@/components/ui/card"
import type { Metadata } from "next"
import { buildMetadata } from "@/lib/seo"


export const metadata: Metadata = buildMetadata({
  title: "سياسة الخصوصية | ABS",
  description: "سياسة الخصوصية وحماية المعطيات الشخصية في موقع ABS — African Business School.",
  path: "/privacy-policy",
  locale: "ar",
})

export default function PrivacyPolicyPage() {
  return (
    <div className="container mx-auto px-4 py-12">
      <h1 className="text-4xl font-bold text-primary mb-8">سياسة الخصوصية</h1>

      <Card>
        <CardContent className="p-6">
          <p className="text-muted-foreground mb-4">
            تحرص جامعة ABS — African Business School على حماية معطياتكم الشخصية. تصف هذه السياسة البيانات
            المجموعة عبر هذا الموقع وطريقة استخدامها.
          </p>

          <h2 className="text-2xl font-bold text-primary mt-6 mb-4">المسؤول عن المعالجة</h2>
          <p className="text-muted-foreground mb-4">
            ABS — African Business School، حمدلاي ACI 2000، الشارع 338، البوابة 06، باماكو، مالي. الهاتف:
            +223 78 14 14 88. البريد الإلكتروني: abs.mail1290@gmail.com.
          </p>

          <h2 className="text-2xl font-bold text-primary mt-6 mb-4">المعطيات المجموعة</h2>
          <p className="text-muted-foreground mb-4">
            لا يقوم هذا الموقع بأي جمع آلي للمعطيات الشخصية. المعطيات الوحيدة المجموعة هي تلك التي تختارون إبلاغنا
            إياها عبر نموذج الاتصال: اسمكم، رقم هاتفكم أو بريدكم الإلكتروني، ورسالتكم.
          </p>
          <p className="text-muted-foreground mb-4">
            يستخدم الموقع كذلك ملف ارتباط وظيفياً وحيداً، <strong>abs-language</strong>، يسجّل اختياركم للغة مدة
            سنة واحدة. لا يتضمن أي معطى شخصي ولا يخضع لأي مشاركة.
          </p>

          <h2 className="text-2xl font-bold text-primary mt-6 mb-4">أغراض الاستخدام</h2>
          <p className="text-muted-foreground mb-4">
            تُستخدم المعطيات المنقولة عبر نموذج الاتصال حصراً للرد على طلبكم: استفسارات عن التكوينات، القبول، أو أي
            سؤال آخر موجَّه إلى المؤسسة. ولا تُبَاع ولا يُتنازل عنها ولا تُستخدم لأغراض إعلانية.
          </p>

          <h2 className="text-2xl font-bold text-primary mt-6 mb-4">الحفظ والأمن</h2>
          <p className="text-muted-foreground mb-4">
            تُحفَظ معطياتكم المدة اللازمة لمعالجة طلبكم. وتتخذ تدابير تقنية وتنظيمية معقولة لحمايتها من كل نفاذ أو
            تغيير أو إفشاء غير مصرَّح به.
          </p>

          <h2 className="text-2xl font-bold text-primary mt-6 mb-4">حقوقكم</h2>
          <p className="text-muted-foreground mb-4">
            وفقاً للتنظيم الساري في مالي، لديكم الحق في النفاذ إلى المعطيات المتعلّقة بكم والتصحيح والحذف. لممارسة
            هذه الحقوق، وجِّهوا طلبكم إلى +223 78 14 14 88 أو إلى abs.mail1290@gmail.com؛ وستُعالَج طلبكم في أقرب
            وقت ممكن.
          </p>

          <h2 className="text-2xl font-bold text-primary mt-6 mb-4">القانون الواجب التطبيق</h2>
          <p className="text-muted-foreground mb-4">
            تخضع هذه السياسة للقانون المالي. ويمكن تحديثها دورياً؛ ندعوكم إلى مراجعة هذه الصفحة بانتظام.
          </p>
        </CardContent>
      </Card>
    </div>
  )
}
