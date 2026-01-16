import { useState } from "react";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { trpc } from "@/lib/trpc";
import { Plus, Edit2, Trash2, Package } from "lucide-react";
import { useForm } from "react-hook-form";
import { z } from "zod";
import { zodResolver } from "@hookform/resolvers/zod";
import { toast } from "sonner";

const productSchema = z.object({
  name: z.string().min(1, "اسم المنتج مطلوب"),
  description: z.string().optional(),
  costPrice: z.number().positive("سعر التكلفة يجب أن يكون موجب"),
  sellingPrice: z.number().positive("سعر البيع يجب أن يكون موجب"),
  currentStock: z.number().nonnegative().optional(),
  minStockLevel: z.number().nonnegative().optional(),
});

type ProductFormData = z.infer<typeof productSchema>;

export default function Products() {
  const [open, setOpen] = useState(false);
  const [editingId, setEditingId] = useState<number | null>(null);

  const { data: products, isLoading, refetch } = trpc.products.list.useQuery();
  const createMutation = trpc.products.create.useMutation();
  const updateMutation = trpc.products.update.useMutation();
  const deleteMutation = trpc.products.delete.useMutation();

  const form = useForm<ProductFormData>({
    resolver: zodResolver(productSchema),
    defaultValues: {
      name: "",
      description: "",
      costPrice: 0,
      sellingPrice: 0,
      currentStock: 0,
      minStockLevel: 10,
    },
  });

  const onSubmit = async (data: ProductFormData) => {
    try {
      if (editingId) {
        await updateMutation.mutateAsync({ id: editingId, ...data });
        toast.success("تم تحديث المنتج بنجاح");
      } else {
        await createMutation.mutateAsync(data);
        toast.success("تم إضافة المنتج بنجاح");
      }
      form.reset();
      setOpen(false);
      setEditingId(null);
      refetch();
    } catch (error) {
      toast.error("حدث خطأ أثناء حفظ المنتج");
    }
  };

  const handleEdit = (product: any) => {
    setEditingId(product.id);
    form.reset({
      name: product.name,
      description: product.description || "",
      costPrice: product.costPrice / 1000, // تحويل من فلس إلى درهم
      sellingPrice: product.sellingPrice / 1000,
      currentStock: product.currentStock,
      minStockLevel: product.minStockLevel,
    });
    setOpen(true);
  };

  const handleDelete = async (id: number) => {
    if (confirm("هل أنت متأكد من حذف هذا المنتج؟")) {
      try {
        await deleteMutation.mutateAsync({ id });
        toast.success("تم حذف المنتج بنجاح");
        refetch();
      } catch (error) {
        toast.error("حدث خطأ أثناء حذف المنتج");
      }
    }
  };

  const handleOpenChange = (newOpen: boolean) => {
    setOpen(newOpen);
    if (!newOpen) {
      form.reset();
      setEditingId(null);
    }
  };

  if (isLoading) {
    return (
      <div className="flex items-center justify-center min-h-screen">
        <div className="text-center">
          <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-accent mx-auto mb-4"></div>
          <p className="text-muted-foreground">جاري تحميل المنتجات...</p>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-background p-6">
      <div className="max-w-7xl mx-auto">
        {/* رأس الصفحة */}
        <div className="flex items-center justify-between mb-8">
          <div>
            <h1 className="text-3xl font-bold text-foreground mb-2">المنتجات</h1>
            <p className="text-muted-foreground">إدارة المنتجات والمخزون</p>
          </div>
          <Dialog open={open} onOpenChange={handleOpenChange}>
            <DialogTrigger asChild>
              <Button className="bg-accent hover:bg-accent/90 text-accent-foreground gap-2">
                <Plus className="h-4 w-4" />
                إضافة منتج
              </Button>
            </DialogTrigger>
            <DialogContent className="max-w-md">
              <DialogHeader>
                <DialogTitle>{editingId ? "تعديل المنتج" : "إضافة منتج جديد"}</DialogTitle>
                <DialogDescription>
                  {editingId ? "قم بتحديث بيانات المنتج" : "أدخل بيانات المنتج الجديد"}
                </DialogDescription>
              </DialogHeader>
              <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-4">
                <div>
                  <Label htmlFor="name">اسم المنتج</Label>
                  <Input
                    id="name"
                    {...form.register("name")}
                    placeholder="مثال: هاتف ذكي"
                    className="mt-1"
                  />
                  {form.formState.errors.name && (
                    <p className="text-sm text-destructive mt-1">{form.formState.errors.name.message}</p>
                  )}
                </div>

                <div>
                  <Label htmlFor="description">الوصف</Label>
                  <Textarea
                    id="description"
                    {...form.register("description")}
                    placeholder="وصف المنتج (اختياري)"
                    className="mt-1"
                  />
                </div>

                <div className="grid grid-cols-2 gap-4">
                  <div>
                    <Label htmlFor="costPrice">سعر التكلفة ($)</Label>
                    <Input
                      id="costPrice"
                      type="number"
                      step="0.01"
                      {...form.register("costPrice", { valueAsNumber: true })}
                      placeholder="0.00"
                      className="mt-1"
                    />
                    {form.formState.errors.costPrice && (
                      <p className="text-sm text-destructive mt-1">{form.formState.errors.costPrice.message}</p>
                    )}
                  </div>

                  <div>
                    <Label htmlFor="sellingPrice">سعر البيع ($)</Label>
                    <Input
                      id="sellingPrice"
                      type="number"
                      step="0.01"
                      {...form.register("sellingPrice", { valueAsNumber: true })}
                      placeholder="0.00"
                      className="mt-1"
                    />
                    {form.formState.errors.sellingPrice && (
                      <p className="text-sm text-destructive mt-1">{form.formState.errors.sellingPrice.message}</p>
                    )}
                  </div>
                </div>

                <div className="grid grid-cols-2 gap-4">
                  <div>
                    <Label htmlFor="currentStock">المخزون الحالي</Label>
                    <Input
                      id="currentStock"
                      type="number"
                      {...form.register("currentStock", { valueAsNumber: true })}
                      placeholder="0"
                      className="mt-1"
                    />
                  </div>

                  <div>
                    <Label htmlFor="minStockLevel">الحد الأدنى للمخزون</Label>
                    <Input
                      id="minStockLevel"
                      type="number"
                      {...form.register("minStockLevel", { valueAsNumber: true })}
                      placeholder="10"
                      className="mt-1"
                    />
                  </div>
                </div>

                <div className="flex gap-2 pt-4">
                  <Button type="submit" className="flex-1 bg-accent hover:bg-accent/90">
                    {editingId ? "تحديث" : "إضافة"}
                  </Button>
                  <Button
                    type="button"
                    variant="outline"
                    onClick={() => handleOpenChange(false)}
                    className="flex-1"
                  >
                    إلغاء
                  </Button>
                </div>
              </form>
            </DialogContent>
          </Dialog>
        </div>

        {/* قائمة المنتجات */}
        {products && products.length > 0 ? (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            {products.map((product) => (
              <Card key={product.id} className="border-accent/20 hover:shadow-lg transition-shadow">
                <CardHeader>
                  <div className="flex items-start justify-between">
                    <div className="flex items-center gap-2">
                      <Package className="h-5 w-5 text-accent" />
                      <CardTitle className="text-lg">{product.name}</CardTitle>
                    </div>
                  </div>
                  {product.description && (
                    <CardDescription>{product.description}</CardDescription>
                  )}
                </CardHeader>
                <CardContent className="space-y-4">
                  <div className="grid grid-cols-2 gap-4">
                    <div>
                      <p className="text-sm text-muted-foreground">سعر التكلفة</p>
                      <p className="text-lg font-semibold text-foreground">
                        ${(product.costPrice / 1000).toFixed(2)}
                      </p>
                    </div>
                    <div>
                      <p className="text-sm text-muted-foreground">سعر البيع</p>
                      <p className="text-lg font-semibold text-accent">
                        ${(product.sellingPrice / 1000).toFixed(2)}
                      </p>
                    </div>
                  </div>

                  <div className="grid grid-cols-2 gap-4">
                    <div>
                      <p className="text-sm text-muted-foreground">المخزون</p>
                      <p className="text-lg font-semibold text-foreground">
                        {product.currentStock} وحدة
                      </p>
                    </div>
                    <div>
                      <p className="text-sm text-muted-foreground">الحد الأدنى</p>
                      <p className="text-lg font-semibold text-foreground">
                        {product.minStockLevel} وحدة
                      </p>
                    </div>
                  </div>

                  <div className="flex gap-2 pt-4">
                    <Button
                      variant="outline"
                      size="sm"
                      onClick={() => handleEdit(product)}
                      className="flex-1 border-accent text-accent hover:bg-accent/10"
                    >
                      <Edit2 className="h-4 w-4 mr-2" />
                      تعديل
                    </Button>
                    <Button
                      variant="outline"
                      size="sm"
                      onClick={() => handleDelete(product.id)}
                      className="flex-1 border-destructive text-destructive hover:bg-destructive/10"
                    >
                      <Trash2 className="h-4 w-4 mr-2" />
                      حذف
                    </Button>
                  </div>
                </CardContent>
              </Card>
            ))}
          </div>
        ) : (
          <Card className="border-accent/20">
            <CardContent className="flex flex-col items-center justify-center py-12">
              <Package className="h-12 w-12 text-muted-foreground mb-4" />
              <p className="text-muted-foreground text-lg">لا توجد منتجات بعد</p>
              <p className="text-sm text-muted-foreground mb-4">ابدأ بإضافة منتجك الأول</p>
              <Dialog open={open} onOpenChange={handleOpenChange}>
                <DialogTrigger asChild>
                  <Button className="bg-accent hover:bg-accent/90 text-accent-foreground gap-2">
                    <Plus className="h-4 w-4" />
                    إضافة منتج
                  </Button>
                </DialogTrigger>
              </Dialog>
            </CardContent>
          </Card>
        )}
      </div>
    </div>
  );
}
