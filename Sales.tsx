import { useState } from "react";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { trpc } from "@/lib/trpc";
import { Plus, ShoppingCart } from "lucide-react";
import { useForm } from "react-hook-form";
import { z } from "zod";
import { zodResolver } from "@hookform/resolvers/zod";
import { toast } from "sonner";

const saleSchema = z.object({
  productId: z.number().positive("اختر منتج"),
  quantity: z.number().positive("الكمية يجب أن تكون موجبة"),
  unitPrice: z.number().positive("السعر يجب أن يكون موجب"),
});

type SaleFormData = z.infer<typeof saleSchema>;

export default function Sales() {
  const [open, setOpen] = useState(false);

  const { data: products } = trpc.products.list.useQuery();
  const { data: salesHistory, refetch } = trpc.sales.history.useQuery();
  const { data: totals } = trpc.sales.total.useQuery();
  const recordSaleMutation = trpc.sales.record.useMutation();

  const form = useForm<SaleFormData>({
    resolver: zodResolver(saleSchema),
    defaultValues: {
      productId: 0,
      quantity: 1,
      unitPrice: 0,
    },
  });

  const onSubmit = async (data: SaleFormData) => {
    try {
      await recordSaleMutation.mutateAsync(data);
      toast.success("تم تسجيل البيع بنجاح");
      form.reset();
      setOpen(false);
      refetch();
    } catch (error) {
      toast.error("حدث خطأ أثناء تسجيل البيع");
    }
  };

  const getProductName = (productId: number) => {
    return products?.find((p) => p.id === productId)?.name || "منتج غير معروف";
  };

  const selectedProduct = products?.find((p) => p.id === form.watch("productId"));

  return (
    <div className="min-h-screen bg-background p-6">
      <div className="max-w-7xl mx-auto">
        {/* رأس الصفحة */}
        <div className="flex items-center justify-between mb-8">
          <div>
            <h1 className="text-3xl font-bold text-foreground mb-2">المبيعات</h1>
            <p className="text-muted-foreground">تسجيل وتتبع المبيعات</p>
          </div>
          <Dialog open={open} onOpenChange={setOpen}>
            <DialogTrigger asChild>
              <Button className="bg-accent hover:bg-accent/90 text-accent-foreground gap-2">
                <Plus className="h-4 w-4" />
                تسجيل بيع
              </Button>
            </DialogTrigger>
            <DialogContent className="max-w-md">
              <DialogHeader>
                <DialogTitle>تسجيل بيع جديد</DialogTitle>
                <DialogDescription>
                  أدخل تفاصيل البيع
                </DialogDescription>
              </DialogHeader>
              <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-4">
                <div>
                  <Label htmlFor="productId">المنتج</Label>
                  <Select
                    value={form.watch("productId").toString()}
                    onValueChange={(value) => form.setValue("productId", parseInt(value))}
                  >
                    <SelectTrigger className="mt-1">
                      <SelectValue placeholder="اختر منتج" />
                    </SelectTrigger>
                    <SelectContent>
                      {products?.map((product) => (
                        <SelectItem key={product.id} value={product.id.toString()}>
                          {product.name}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                  {form.formState.errors.productId && (
                    <p className="text-sm text-destructive mt-1">{form.formState.errors.productId.message}</p>
                  )}
                </div>

                <div>
                  <Label htmlFor="quantity">الكمية</Label>
                  <Input
                    id="quantity"
                    type="number"
                    {...form.register("quantity", { valueAsNumber: true })}
                    placeholder="0"
                    className="mt-1"
                  />
                  {form.formState.errors.quantity && (
                    <p className="text-sm text-destructive mt-1">{form.formState.errors.quantity.message}</p>
                  )}
                </div>

                <div>
                  <Label htmlFor="unitPrice">سعر البيع ($)</Label>
                  <Input
                    id="unitPrice"
                    type="number"
                    step="0.01"
                    {...form.register("unitPrice", { valueAsNumber: true })}
                    placeholder="0.00"
                    className="mt-1"
                  />
                  {form.formState.errors.unitPrice && (
                    <p className="text-sm text-destructive mt-1">{form.formState.errors.unitPrice.message}</p>
                  )}
                </div>

                {selectedProduct && form.watch("quantity") && form.watch("unitPrice") && (
                  <div className="bg-accent/10 border border-accent/20 rounded-lg p-3 space-y-2">
                    <div className="flex justify-between">
                      <span className="text-muted-foreground">الإجمالي:</span>
                      <span className="font-semibold text-accent">
                        ${(form.watch("quantity") * form.watch("unitPrice")).toFixed(2)}
                      </span>
                    </div>
                    <div className="flex justify-between">
                      <span className="text-muted-foreground">سعر التكلفة:</span>
                      <span className="text-foreground">
                        ${(selectedProduct.costPrice / 1000).toFixed(2)}
                      </span>
                    </div>
                    <div className="flex justify-between border-t border-accent/20 pt-2">
                      <span className="text-muted-foreground">الربح المتوقع:</span>
                      <span className="font-semibold text-green-500">
                        ${
                          (
                            form.watch("quantity") * form.watch("unitPrice") -
                            form.watch("quantity") * (selectedProduct.costPrice / 1000)
                          ).toFixed(2)
                        }
                      </span>
                    </div>
                  </div>
                )}

                <div className="flex gap-2 pt-4">
                  <Button type="submit" className="flex-1 bg-accent hover:bg-accent/90">
                    تسجيل البيع
                  </Button>
                  <Button
                    type="button"
                    variant="outline"
                    onClick={() => setOpen(false)}
                    className="flex-1"
                  >
                    إلغاء
                  </Button>
                </div>
              </form>
            </DialogContent>
          </Dialog>
        </div>

        {/* إحصائيات المبيعات */}
        {totals && (
          <div className="grid grid-cols-1 md:grid-cols-3 gap-6 mb-8">
            <Card className="border-accent/20">
              <CardHeader className="pb-3">
                <CardTitle className="text-sm font-medium text-muted-foreground">إجمالي المبيعات</CardTitle>
              </CardHeader>
              <CardContent>
                <div className="text-2xl font-bold text-foreground">
                  ${(totals.totalAmount / 1000).toFixed(2)}
                </div>
                <p className="text-xs text-muted-foreground mt-1">{totals.totalQuantity} وحدة</p>
              </CardContent>
            </Card>

            <Card className="border-accent/20">
              <CardHeader className="pb-3">
                <CardTitle className="text-sm font-medium text-muted-foreground">إجمالي الأرباح</CardTitle>
              </CardHeader>
              <CardContent>
                <div className="text-2xl font-bold text-accent">
                  ${(totals.totalProfit / 1000).toFixed(2)}
                </div>
                <p className="text-xs text-muted-foreground mt-1">من جميع المبيعات</p>
              </CardContent>
            </Card>

            <Card className="border-accent/20">
              <CardHeader className="pb-3">
                <CardTitle className="text-sm font-medium text-muted-foreground">متوسط الربح</CardTitle>
              </CardHeader>
              <CardContent>
                <div className="text-2xl font-bold text-foreground">
                  ${totals.totalQuantity > 0
                    ? ((totals.totalProfit / totals.totalQuantity) / 1000).toFixed(2)
                    : "0.00"}
                </div>
                <p className="text-xs text-muted-foreground mt-1">لكل وحدة</p>
              </CardContent>
            </Card>
          </div>
        )}

        {/* جدول المبيعات */}
        <Card className="border-accent/20">
          <CardHeader>
            <CardTitle>سجل المبيعات</CardTitle>
            <CardDescription>جميع المبيعات المسجلة</CardDescription>
          </CardHeader>
          <CardContent>
            {salesHistory && salesHistory.length > 0 ? (
              <div className="overflow-x-auto">
                <table className="w-full">
                  <thead>
                    <tr className="border-b border-border">
                      <th className="text-right py-3 px-4 font-semibold text-foreground">المنتج</th>
                      <th className="text-right py-3 px-4 font-semibold text-foreground">الكمية</th>
                      <th className="text-right py-3 px-4 font-semibold text-foreground">السعر</th>
                      <th className="text-right py-3 px-4 font-semibold text-foreground">الإجمالي</th>
                      <th className="text-right py-3 px-4 font-semibold text-foreground">الربح</th>
                      <th className="text-right py-3 px-4 font-semibold text-foreground">التاريخ</th>
                    </tr>
                  </thead>
                  <tbody>
                    {salesHistory.map((sale) => (
                      <tr key={sale.id} className="border-b border-border hover:bg-card/50 transition-colors">
                        <td className="py-3 px-4 text-foreground">{getProductName(sale.productId)}</td>
                        <td className="py-3 px-4 text-foreground">{sale.quantity}</td>
                        <td className="py-3 px-4 text-foreground">
                          ${(sale.unitPrice / 1000).toFixed(2)}
                        </td>
                        <td className="py-3 px-4 font-semibold text-foreground">
                          ${(sale.totalAmount / 1000).toFixed(2)}
                        </td>
                        <td className="py-3 px-4 font-semibold text-green-500">
                          ${(sale.profit / 1000).toFixed(2)}
                        </td>
                        <td className="py-3 px-4 text-muted-foreground">
                          {new Date(sale.createdAt).toLocaleDateString("ar-AE", {
                            year: "numeric",
                            month: "short",
                            day: "numeric",
                            hour: "2-digit",
                            minute: "2-digit",
                          })}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            ) : (
              <div className="flex flex-col items-center justify-center py-12">
                <ShoppingCart className="h-12 w-12 text-muted-foreground mb-4" />
                <p className="text-muted-foreground text-lg">لا توجد مبيعات بعد</p>
              </div>
            )}
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
