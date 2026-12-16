import { Card, CardContent } from "@/components/ui/card"
import type { Metadata } from "next"
import { buildMetadata } from "@/lib/seo"


export const metadata: Metadata = buildMetadata({
  title: "سياسة ملفات الارتباط | ABS",
  description: "سياسة تسيير ملفات الارتباط (الكوكيز) في موقع ABS — African Business School.",
  path: "/cookie-policy",
  locale: "ar",
})

export default function CookiePolicyPage() {
  return (
    <div className="container mx-auto px-4 py-12">
      <h1 className="text-4xl font-bold text-primary mb-8">سياسة ملفات الارتباط</h1>

      <Card>
        <CardContent className="p-6">
          <p className="text-muted-foreground mb-4">
            توضّح سياسة ملفات الارتباط هذه كيفية استخدام موقع ABS — African Business School لملفات الارتباط
            أثناء زيارتكم، وكذلك الوسائل المتاحة لكم للتحكم فيها.
          </p>

          <h2 className="text-2xl font-bold text-primary mt-6 mb-4">ناشر الموقع</h2>
          <p className="text-muted-foreground mb-4">
            ABS — African Business School، حمدلاي ACI 2000، الشارع 338، البوابة 06، باماكو، مالي. الهاتف:
            +223 78 14 14 88. البريد الإلكتروني: abs.mail1290@gmail.com.
          </p>

          <h2 className="text-2xl font-bold text-primary mt-6 mb-4">ما هو ملف الارتباط؟</h2>
          <p className="text-muted-foreground mb-4">
            ملف الارتباط (cookie) ملف بيانات صغير يُودَع على حاسوبكم أو هاتفكم المحمول أثناء تصفّح موقع إلكتروني.
            ويتيح للموقع، من بين أمور أخرى، تذكّر معلومات عن زيارتكم.
          </p>

          <h2 className="text-2xl font-bold text-primary mt-6 mb-4">ملفات الارتباط المستخدمة في هذا الموقع</h2>
          <p className="text-muted-foreground mb-4">
            يستخدم هذا الموقع ملف ارتباط وظيفياً واحداً فقط: ملف <strong>abs-language</strong>. يسجّل هذا الملف
            اختياركم للغة كي يُعرض الموقع باللغة المحدَّدة في زياراتكم اللاحقة. ويُحفَظ هذا الملف مدة سنة واحدة. لا
            يتضمن أي بيانات شخصية قابلة للتعريف ولا يُنقَل أبداً إلى أطراف ثالثة.
          </p>
          <p className="text-muted-foreground mb-4">
            لا يستخدم هذا الموقع ملفات ارتباط إعلانية ولا ملفات تتبّع إحصائي. أما بيانات نموذج الاتصال (الاسم، الهاتف
            أو البريد الإلكتروني، الرسالة) فتنقلونها أنتم لحظة الإرسال ولا تُخزَّن بواسطة ملفات ارتباط.
          </p>

          <h2 className="text-2xl font-bold text-primary mt-6 mb-4">كيف تتحكمون في ملفات الارتباط؟</h2>
          <p className="text-muted-foreground mb-4">
            يمكنكم في أي وقت حذف ملف الارتباط abs-language أو حجبه عبر إعدادات متصفّحكم. في هذه الحالة لن يُذكَر
            اختياركم للغة وسيلزمكم اختيارها في كل زيارة. ويبقى التصفّح في الموقع ممكناً دون هذا الملف.
          </p>

          <h2 className="text-2xl font-bold text-primary mt-6 mb-4">تعديل هذه السياسة</h2>
          <p className="text-muted-foreground mb-4">
            يمكن تعديل هذه السياسة لتعكس تطوّرات الموقع. ندعوكم إلى مراجعتها بانتظام. وسيُعبَّر عن كل تعديل مهم على
            هذه الصفحة.
          </p>

          <p className="text-muted-foreground mt-6">
            لأي سؤال يتعلّق بهذه السياسة، تواصلوا معنا في +223 78 14 14 88 أو على abs.mail1290@gmail.com.
          </p>
        </CardContent>
      </Card>
    </div>
  )
}
