"use client";
import { Drawer, type DrawerProps } from "./drawer.js";
export {
  DrawerTrigger as SheetTrigger,
  DrawerClose as SheetClose,
  DrawerBackdrop as SheetBackdrop,
  DrawerContent as SheetContent,
  DrawerTitle as SheetTitle,
  DrawerDescription as SheetDescription,
} from "./drawer.js";
export function Sheet(props: DrawerProps) {
  return <Drawer side="right" {...props} />;
}
export {
  Menu as DropdownMenu,
  MenuTrigger as DropdownMenuTrigger,
  MenuContent as DropdownMenuContent,
  MenuItem as DropdownMenuItem,
  Menu as ContextMenu,
  MenuContextTrigger as ContextMenuTrigger,
  MenuContent as ContextMenuContent,
  MenuItem as ContextMenuItem,
} from "./menu.js";
export {
  OTPInput as InputOTP,
  OTPInputGroup as InputOTPGroup,
  OTPInputSlot as InputOTPSlot,
} from "./otp-input.js";
export { ToastRegion as Sonner } from "./toast.js";
