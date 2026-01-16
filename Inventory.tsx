import { useState } from "react";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { trpc } from "@/lib/trpc";
import { Plus, ArrowUp, ArrowDown, Package } from "lucide-react";
import { useForm } from "react-hook-form";
import { z } from "zod";
import { zodResolver } from "@hookform/resolvers/zod";
import { toast } from "sonner";

const inventorySchema = z.object({
  productId: z.number().positive("اختر منتج"),
  type: z.enum(["in", "out"]),
  quantity: z.number().positive("الكمية يجب أن تكون موجبة"),
  notes: z.string().optional(),
});

type InventoryFormData = z.infer<typeof inventorySchema>;

export default function Inventory() {
  const [open, setOpen] = useState(false);

  const { data: products } = trpc.products.list.useQuery();
  const { data: history, refetch } = trpc.inventory.history.useQuery();
  const addMovementMutation = trpc.inventory.addMovement.useMutation();

  const form = useForm<InventoryFormData>({
    resolver: zodResolver(inventorySchema),
    defaultValues: {
      productId: 0,
      type: "in",
      quantity: 1,
      notes: "",
    },
  });

  const onSubmit = async (data: InventoryFormData) => {
    try {
      await addMovementMutation.mutateAsync(data);
      toast.success("تم تحديث المخزون بنجاح");
      form.reset();
      setOpen(false);
      refetch();
    } catch (error) {
      toast.error("حدث خطأ أثناء تحديث المخزون");
    }
  };

  const getProductName = (productId: number) => {
    return products?.find((p) => p.id === productId)?.name || "منتج غير معروف";
  };

  return (
    <div className="min-h-screen bg-background p-6">
      <div className="max-w-7xl mx-auto">
        {/* رأس الصفحة */}
        <div className="flex items-center justify-between mb-8">
          <div>
            <h1 className="text-3xl font-bold text-foreground mb-2">إدارة المخزون</h1>
            <p className="text-muted-foreground">تتبع حركات المخزون والمشتريات والمبيعات</p>
          </div>
          <Dialog open={open} onOpenChange={setOpen}>
            <DialogTrigger asChild>
              <Button className="bg-accent hover:bg-accent/90 text-accent-foreground gap-2">
                <Plus className="h-4 w-4" />
                إضافة حركة مخزون
              </Button>
            </DialogTrigger>
            <DialogContent className="max-w-md">
              <DialogHeader>
                <DialogTitle>إضافة حركة مخزون</DialogTitle>
                <DialogDescription>
                  سجل دخول أو خروج المخزون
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
                  <Label htmlFor="type">نوع الحركة</Label>
                  <Select
                    value={form.watch("type")}
                    onValueChange={(value) => form.setValue("type", value as "in" | "out")}
                  >
                    <SelectTrigger className="mt-1">
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="in">دخول (شراء)</SelectItem>
                      <SelectItem value="out">خروج (بيع)</SelectItem>
                    </SelectContent>
                  </Select>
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
                  <Label htmlFor="notes">ملاحظات (اختياري)</Label>
                  <Input
                    id="notes"
                    {...form.register("notes")}
                    placeholder="مثال: شراء من مورد معين"
                    className="mt-1"
                  />
                </div>

                <div className="flex gap-2 pt-4">
                  <Button type="submit" className="flex-1 bg-accent hover:bg-accent/90">
                    إضافة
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

        {/* جدول حركات المخزون */}
        <Card className="border-accent/20">
          <CardHeader>
            <CardTitle>سجل حركات المخزون</CardTitle>
            <CardDescription>جميع عمليات الدخول والخروج</CardDescription>
          </CardHeader>
          <CardContent>
            {history && history.length > 0 ? (
              <div className="overflow-x-auto">
                <table className="w-full">
                  <thead>
                    <tr className="border-b border-border">
                      <th className="text-right py-3 px-4 font-semibold text-foreground">المنتج</th>
                      <th className="text-right py-3 px-4 font-semibold text-foreground">النوع</th>
                      <th className="text-right py-3 px-4 font-semibold text-foreground">الكمية</th>
                      <th className="text-right py-3 px-4 font-semibold text-foreground">التاريخ</th>
                      <th className="text-right py-3 px-4 font-semibold text-foreground">ملاحظات</th>
                    </tr>
                  </thead>
                  <tbody>
                    {history.map((item) => (
                      <tr key={item.id} className="border-b border-border hover:bg-card/50 transition-colors">
                        <td className="py-3 px-4 text-foreground">{getProductName(item.productId)}</td>
                        <td className="py-3 px-4">
                          <div className="flex items-center gap-2">
                            {item.type === "in" ? (
                              <>
                                <ArrowDown className="h-4 w-4 text-green-500" />
                                <span className="text-green-500 font-medium">دخول</span>
                              </>
                            ) : (
                              <>
                                <ArrowUp className="h-4 w-4 text-red-500" />
                                <span className="text-red-500 font-medium">خروج</span>
                              </>
                            )}
                          </div>
                        </td>
                        <td className="py-3 px-4 font-semibold text-foreground">{item.quantity}</td>
                        <td className="py-3 px-4 text-muted-foreground">
                          {new Date(item.createdAt).toLocaleDateString("ar-AE", {
                            year: "numeric",
                            month: "short",
                            day: "numeric",
                            hour: "2-digit",
                            minute: "2-digit",
                          })}
                        </td>
                        <td className="py-3 px-4 text-muted-foreground">{item.notes || "-"}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            ) : (
              <div className="flex flex-col items-center justify-center py-12">
                <Package className="h-12 w-12 text-muted-foreground mb-4" />
                <p className="text-muted-foreground text-lg">لا توجد حركات مخزون</p>
              </div>
            )}
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
