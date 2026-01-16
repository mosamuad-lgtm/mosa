import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { getLoginUrl } from "@/const";
import { LogIn, Package } from "lucide-react";

export default function Login() {
  return (
    <div className="min-h-screen bg-gradient-to-br from-background to-card flex items-center justify-center p-4">
      <div className="w-full max-w-md">
        {/* شعار البرنامج */}
        <div className="text-center mb-8">
          <div className="flex items-center justify-center gap-2 mb-4">
            <Package className="h-8 w-8 text-accent" />
            <h1 className="text-3xl font-bold text-foreground">محاسبة</h1>
          </div>
          <p className="text-muted-foreground">نظام محاسبة وإدارة مخزون متقدم</p>
        </div>

        {/* بطاقة تسجيل الدخول */}
        <Card className="border-accent/20 shadow-lg">
          <CardHeader className="text-center">
            <CardTitle className="text-2xl">مرحباً بك</CardTitle>
            <CardDescription>
              سجل الدخول للوصول إلى لوحة التحكم والبدء في إدارة عملك
            </CardDescription>
          </CardHeader>
          <CardContent className="space-y-6">
            {/* مميزات البرنامج */}
            <div className="space-y-3">
              <div className="flex items-start gap-3">
                <div className="h-6 w-6 rounded-full bg-accent/20 flex items-center justify-center flex-shrink-0 mt-1">
                  <span className="text-xs font-bold text-accent">✓</span>
                </div>
                <div>
                  <p className="font-medium text-foreground">إدارة المنتجات</p>
                  <p className="text-sm text-muted-foreground">أضف وعدّل منتجاتك بسهولة</p>
                </div>
              </div>

              <div className="flex items-start gap-3">
                <div className="h-6 w-6 rounded-full bg-accent/20 flex items-center justify-center flex-shrink-0 mt-1">
                  <span className="text-xs font-bold text-accent">✓</span>
                </div>
                <div>
                  <p className="font-medium text-foreground">تتبع المخزون</p>
                  <p className="text-sm text-muted-foreground">راقب مستويات المخزون الحالية</p>
                </div>
              </div>

              <div className="flex items-start gap-3">
                <div className="h-6 w-6 rounded-full bg-accent/20 flex items-center justify-center flex-shrink-0 mt-1">
                  <span className="text-xs font-bold text-accent">✓</span>
                </div>
                <div>
                  <p className="font-medium text-foreground">حساب الأرباح</p>
                  <p className="text-sm text-muted-foreground">احصل على تقارير الأرباح الفورية</p>
                </div>
              </div>

              <div className="flex items-start gap-3">
                <div className="h-6 w-6 rounded-full bg-accent/20 flex items-center justify-center flex-shrink-0 mt-1">
                  <span className="text-xs font-bold text-accent">✓</span>
                </div>
                <div>
                  <p className="font-medium text-foreground">رسوم بيانية متقدمة</p>
                  <p className="text-sm text-muted-foreground">تصور بيانات مبيعاتك بوضوح</p>
                </div>
              </div>
            </div>

            {/* زر تسجيل الدخول */}
            <Button
              onClick={() => (window.location.href = getLoginUrl())}
              className="w-full bg-accent hover:bg-accent/90 text-accent-foreground h-12 text-base font-semibold gap-2"
            >
              <LogIn className="h-5 w-5" />
              تسجيل الدخول عبر Manus
            </Button>

            {/* نص توضيحي */}
            <p className="text-center text-xs text-muted-foreground">
              بتسجيل الدخول، أنت توافق على شروط الاستخدام
            </p>
          </CardContent>
        </Card>

        {/* معلومات إضافية */}
        <div className="mt-8 text-center">
          <p className="text-sm text-muted-foreground">
            هل تواجه مشكلة؟{" "}
            <a href="#" className="text-accent hover:underline">
              اتصل بنا
            </a>
          </p>
        </div>
      </div>
    </div>
  );
}
