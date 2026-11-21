"use client";

import { toast } from "sonner";
import { PartyPopper, Bell } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogTrigger, Tabs, TabsContent, TabsList, TabsTrigger, Tooltip } from "@/components/ui/overlays";
import { celebrate } from "@/lib/confetti";

export function StyleguideInteractive() {
  return (
    <div className="grid gap-6 lg:grid-cols-2 [&>*]:min-w-0">
      <div className="rounded-3xl border border-border bg-surface p-6 shadow-soft">
        <h3 className="mb-5 font-display text-lg font-bold">Overlays & feedback</h3>
        <div className="flex flex-wrap gap-3">
          <Dialog>
            <DialogTrigger asChild><Button variant="outline">Open dialog</Button></DialogTrigger>
            <DialogContent title="Dialog" description="Focus is trapped and restored on close."><p className="text-sm text-muted-foreground">Press Escape to close.</p></DialogContent>
          </Dialog>
          <Tooltip content="Tooltips appear on hover and focus"><Button variant="outline">Tooltip</Button></Tooltip>
          <Button variant="outline" onClick={() => toast.success("Quote sent", { description: "The buyer has been notified." })}><Bell /> Toast</Button>
          <Button variant="gold" onClick={() => celebrate()}><PartyPopper /> Confetti</Button>
        </div>
      </div>
      <div className="rounded-3xl border border-border bg-surface p-6 shadow-soft">
        <h3 className="mb-5 font-display text-lg font-bold">Tabs</h3>
        <Tabs defaultValue="a">
          <TabsList><TabsTrigger value="a">Overview</TabsTrigger><TabsTrigger value="b">Products</TabsTrigger><TabsTrigger value="c">RFQs</TabsTrigger></TabsList>
          <TabsContent value="a"><p className="text-sm text-muted-foreground">Overview content.</p></TabsContent>
          <TabsContent value="b"><p className="text-sm text-muted-foreground">Products content.</p></TabsContent>
          <TabsContent value="c"><p className="text-sm text-muted-foreground">RFQ content.</p></TabsContent>
        </Tabs>
      </div>
    </div>
  );
}
