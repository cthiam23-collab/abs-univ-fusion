import { Card, CardContent } from "@/components/ui/card"
import type { Metadata } from "next"
import { buildMetadata } from "@/lib/seo"


export const metadata: Metadata = buildMetadata({
  title: "شروط الاستخدام | ABS",
  description: "شروط استخدام الموقع الرسمي لجامعة ABS — African Business School بباماكو، مالي.",
  path: "/terms-of-service",
  locale: "ar",
})

export default function TermsOfServicePage() {
  return (
    <div className="container mx-auto px-4 py-12">
      <h1 className="text-4xl font-bold text-primary mb-8">شروط الاستخدام</h1>

      <Card>
        <CardContent className="p-6">
          <p className="text-muted-foreground mb-4">
            مرحباً بكم في الموقع الرسمي لجامعة ABS — African Business School. بدخولكم هذا الموقع، فإنكم
            تقبلون شروط الاستخدام هذه.
          </p>

          <h2 className="text-2xl font-bold text-primary mt-6 mb-4">1. ناشر الموقع</h2>
          <p className="text-muted-foreground mb-4">
            يُدار الموقع من طرف جامعة ABS — African Business School، مؤسسة خاصة للتعليم العالي تقع في حمدلاي
            ACI 2000، الشارع 338، البوابة 06، باماكو، مالي. الاتصال: +223 78 14 14 88 / abs.mail1290@gmail.com.
          </p>

          <h2 className="text-2xl font-bold text-primary mt-6 mb-4">2. استخدام الموقع</h2>
          <p className="text-muted-foreground mb-4">
            تلتزمون باستخدام هذا الموقع لأغراض مشروعة فقط، وبطريقة لا تمسّ حقوق الآخرين ولا تعيق استخدام الموقع من
            قبل زوّار آخرين. المعلومات المنشورة في هذا الموقع مقدَّمة للإرشاد؛ وفي كل مسألة تتعلّق بالقبول أو
            البرامج أو الترتيبات، يتعيّن التواصل مع الإدارة.
          </p>

          <h2 className="text-2xl font-bold text-primary mt-6 mb-4">3. الملكية الفكرية</h2>
          <p className="text-muted-foreground mb-4">
            مجموعة محتويات الموقع (نصوص، صور، شعارات، عناصر بيانية) ملك لجامعة ABS — African Business School
            أو مستخدم بموافقة أصحابها. ويُمنع كل استنساخ أو نشر أو استخدام لهذه المحتويات دون إذن كتابي مسبق، مع
            مراعاة الاستثناءات المنصوص عليها في القانون الواجب التطبيق.
          </p>

          <h2 className="text-2xl font-bold text-primary mt-6 mb-4">4. تحديد المسؤولية</h2>
          <p className="text-muted-foreground mb-4">
            تسعى جامعة ABS — African Business School إلى ضمان دقة المعلومات المنشورة، لكنها لا يمكن أن تُحمَّل
            مسؤولية الأخطاء أو السهوات أو التعذُّر المؤقّت للموقع. ولا تتحمّل المؤسسة المسؤولية عن الأضرار المباشرة
            أو غير المباشرة الناتجة عن استخدام الموقع.
          </p>

          <h2 className="text-2xl font-bold text-primary mt-6 mb-4">5. المعطيات الشخصية وملفات الارتباط</h2>
          <p className="text-muted-foreground mb-4">
            تُستخدم المعطيات المنقولة عبر نموذج الاتصال للرد على الطلبات فقط. يستخدم الموقع ملف ارتباط وظيفياً
            واحداً (abs-language) لتذكّر اختياركم للغة. لمزيد من التفاصيل، اطّلعوا على سياسة الخصوصية وسياسة ملفات
            الارتباط لدينا.
          </p>

          <h2 className="text-2xl font-bold text-primary mt-6 mb-4">6. القانون الواجب التطبيق وتعديل الشروط</h2>
          <p className="text-muted-foreground mb-4">
            تخضع هذه الشروط للقانون المالي. ونحتفظ بحق تعديلها في أي وقت؛ ويُعدّ مواصلة استخدام الموقع بعد نشر
            التعديلات موافقةً على الشروط الجديدة.
          </p>

          <p className="text-muted-foreground mt-6">
            لأي سؤال يتعلّق بهذه الشروط، تواصلوا معنا في +223 78 14 14 88 أو على abs.mail1290@gmail.com.
          </p>
        </CardContent>
      </Card>
    </div>
  )
}
