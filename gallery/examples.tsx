import * as A from "art-ui/react";
import { useState } from "react";

export const examples = {
  Button: () => {
    const [saved, save] = useState(false);
    return (
      <A.Button variant="primary" onClick={() => save(true)}>
        {saved ? "Saved" : "Save"}
      </A.Button>
    );
  },
  ButtonGroup: () => (
    <A.ButtonGroup aria-label="History">
      <A.Button>Undo</A.Button>
      <A.Button>Redo</A.Button>
    </A.ButtonGroup>
  ),
  Toggle: () => <A.Toggle>Pin</A.Toggle>,
  ToggleGroup: () => (
    <A.ToggleGroup aria-label="Alignment" defaultValue={["start"]}>
      <A.Toggle value="start">Start</A.Toggle>
      <A.Toggle value="end">End</A.Toggle>
    </A.ToggleGroup>
  ),
  Kbd: () => <A.Kbd>Enter</A.Kbd>,
  Input: () => <A.Input aria-label="Name" placeholder="Name" />,
  InputGroup: () => (
    <A.InputGroup>
      https://
      <A.Input aria-label="Website" placeholder="example.com" />
    </A.InputGroup>
  ),
  InputOTP: () => (
    <A.Field label="Access code">
      <A.InputOTP maxLength={4}>
        <A.InputOTPGroup>
          {[0, 1, 2, 3].map((i) => (
            <A.InputOTPSlot key={i} index={i} />
          ))}
        </A.InputOTPGroup>
      </A.InputOTP>
    </A.Field>
  ),
  Textarea: () => <A.Textarea aria-label="Note" placeholder="Write a note" />,
  Checkbox: () => (
    <A.Label>
      <A.Checkbox>
        <A.CheckboxIndicator>✓</A.CheckboxIndicator>
      </A.Checkbox>
      Subscribe
    </A.Label>
  ),
  RadioGroup: () => (
    <A.RadioGroup aria-label="Frequency" defaultValue="Daily">
      {["Daily", "Weekly"].map((v) => (
        <A.Label key={v}>
          <A.Radio value={v}>
            <A.RadioIndicator />
          </A.Radio>
          {v}
        </A.Label>
      ))}
    </A.RadioGroup>
  ),
  Switch: () => (
    <A.Label>
      <A.Switch>
        <A.SwitchThumb />
      </A.Switch>
      Notifications
    </A.Label>
  ),
  Slider: () => (
    <A.Slider defaultValue={50}>
      <A.SliderValue />
      <A.SliderControl>
        <A.SliderTrack>
          <A.SliderIndicator />
          <A.SliderThumb aria-label="Volume" />
        </A.SliderTrack>
      </A.SliderControl>
    </A.Slider>
  ),
  Select: () => (
    <A.Select placeholder="Choose">
      <A.SelectLabel>Role</A.SelectLabel>
      <A.SelectTrigger>
        <A.SelectValue />
      </A.SelectTrigger>
      <A.SelectContent>
        <A.SelectItem value="editor">Editor</A.SelectItem>
        <A.SelectItem value="viewer">Viewer</A.SelectItem>
      </A.SelectContent>
    </A.Select>
  ),
  NativeSelect: () => (
    <A.NativeSelect aria-label="Size">
      <option>Small</option>
      <option>Large</option>
    </A.NativeSelect>
  ),
  Combobox: () => (
    <A.Combobox>
      <A.ComboboxLabel>City</A.ComboboxLabel>
      <A.ComboboxInput placeholder="Search" />
      <A.ComboboxContent>
        <A.ComboboxEmpty>No results</A.ComboboxEmpty>
        <A.ComboboxList>
          {["Rome", "Paris"].map((v) => (
            <A.ComboboxItem key={v} value={v} label={v}>
              {v}
            </A.ComboboxItem>
          ))}
        </A.ComboboxList>
      </A.ComboboxContent>
    </A.Combobox>
  ),
  Calendar: () => (
    <A.Calendar defaultValue="2026-12-13">
      <A.ButtonGroup>
        <A.CalendarPrevious>Previous</A.CalendarPrevious>
        <A.CalendarHeading />
        <A.CalendarNext>Next</A.CalendarNext>
      </A.ButtonGroup>
      <A.CalendarGrid>
        <A.CalendarWeekdays>{(i) => <A.CalendarWeekday index={i} />}</A.CalendarWeekdays>
        <A.CalendarWeeks>{(cell) => <A.CalendarDay value={cell.date} />}</A.CalendarWeeks>
      </A.CalendarGrid>
    </A.Calendar>
  ),
  Label: () => (
    <A.Label>
      Search <A.Input />
    </A.Label>
  ),
  Field: () => (
    <A.Field label="Company name">
      <A.Input required />
      <A.FieldError />
    </A.Field>
  ),
  Form: () => {
    const [email, setEmail] = useState("");
    return (
      <A.Form
        onSubmit={(e) => {
          e.preventDefault();
          setEmail(String(new FormData(e.currentTarget).get("email")));
        }}
      >
        <A.Field label="Email">
          <A.Input name="email" type="email" required />
          <A.FieldError />
        </A.Field>
        <A.Button type="submit" variant="primary">
          Save
        </A.Button>
        <output>{email}</output>
      </A.Form>
    );
  },
  Dialog: () => (
    <A.Dialog>
      <A.DialogTrigger>Details</A.DialogTrigger>
      <A.DialogBackdrop />
      <A.DialogContent>
        <A.DialogTitle>Details</A.DialogTitle>
        <A.DialogDescription>Draft saved</A.DialogDescription>
        <A.DialogClose>Close</A.DialogClose>
      </A.DialogContent>
    </A.Dialog>
  ),
  AlertDialog: () => (
    <A.AlertDialog>
      <A.AlertDialogTrigger>Review</A.AlertDialogTrigger>
      <A.AlertDialogBackdrop />
      <A.AlertDialogContent>
        <A.AlertDialogTitle>Unsaved changes</A.AlertDialogTitle>
        <A.AlertDialogDescription>Save before leaving.</A.AlertDialogDescription>
        <A.AlertDialogClose>Return</A.AlertDialogClose>
      </A.AlertDialogContent>
    </A.AlertDialog>
  ),
  Sheet: () => (
    <A.Sheet>
      <A.SheetTrigger>Open sheet</A.SheetTrigger>
      <A.SheetBackdrop />
      <A.SheetContent>
        <A.SheetTitle>Settings</A.SheetTitle>
        <A.SheetClose>Close</A.SheetClose>
      </A.SheetContent>
    </A.Sheet>
  ),
  Drawer: () => (
    <A.Drawer>
      <A.DrawerTrigger>Open drawer</A.DrawerTrigger>
      <A.DrawerBackdrop />
      <A.DrawerContent>
        <A.DrawerTitle>Activity</A.DrawerTitle>
        <A.DrawerClose>Close</A.DrawerClose>
      </A.DrawerContent>
    </A.Drawer>
  ),
  Popover: () => (
    <A.Popover>
      <A.PopoverTrigger>Info</A.PopoverTrigger>
      <A.PopoverContent>
        <A.PopoverTitle>Version 1</A.PopoverTitle>
        <A.PopoverClose>Close</A.PopoverClose>
      </A.PopoverContent>
    </A.Popover>
  ),
  HoverCard: () => (
    <A.HoverCard>
      <A.HoverCardTrigger href="#Avatar">Alex</A.HoverCardTrigger>
      <A.HoverCardContent>Project owner</A.HoverCardContent>
    </A.HoverCard>
  ),
  Tooltip: () => (
    <A.Tooltip>
      <A.TooltipTrigger>Help</A.TooltipTrigger>
      <A.TooltipContent>Press Enter to continue</A.TooltipContent>
    </A.Tooltip>
  ),
  DropdownMenu: () => (
    <A.DropdownMenu onAction={(v) => (location.hash = v)}>
      <A.DropdownMenuTrigger>Examples</A.DropdownMenuTrigger>
      <A.DropdownMenuContent>
        <A.DropdownMenuItem value="Input">Input</A.DropdownMenuItem>
      </A.DropdownMenuContent>
    </A.DropdownMenu>
  ),
  ContextMenu: () => (
    <A.ContextMenu onAction={(v) => (location.hash = v)}>
      <A.ContextMenuTrigger tabIndex={0}>Right-click here</A.ContextMenuTrigger>
      <A.ContextMenuContent>
        <A.ContextMenuItem value="Button">Show button</A.ContextMenuItem>
      </A.ContextMenuContent>
    </A.ContextMenu>
  ),
  Command: () => (
    <A.Command onAction={(v) => (location.hash = v)}>
      <A.CommandInput aria-label="Find example" />
      <A.CommandList>
        {["Field", "Input"].map((v) => (
          <A.CommandItem value={v} key={v}>
            {v}
          </A.CommandItem>
        ))}
      </A.CommandList>
      <A.CommandEmpty>No matches</A.CommandEmpty>
    </A.Command>
  ),
  Sidebar: () => (
    <A.Sidebar aria-label="Examples">
      <a href="#Field">Field</a>
      <a href="#Form">Form</a>
    </A.Sidebar>
  ),
  NavigationMenu: () => (
    <A.NavigationMenu aria-label="Examples">
      <A.NavigationMenuList>
        <A.NavigationMenuItem value="chart">
          <A.NavigationMenuLink href="#Chart">Chart</A.NavigationMenuLink>
        </A.NavigationMenuItem>
      </A.NavigationMenuList>
    </A.NavigationMenu>
  ),
  Menubar: () => (
    <A.Menubar aria-label="Examples">
      <A.Menu onAction={(v) => (location.hash = v)}>
        <A.MenuTrigger>View</A.MenuTrigger>
        <A.MenuContent>
          <A.MenuItem value="Tabs">Tabs</A.MenuItem>
        </A.MenuContent>
      </A.Menu>
    </A.Menubar>
  ),
  Breadcrumb: () => (
    <A.Breadcrumb>
      <a href="#Button">Button</a> / <span aria-current="page">Breadcrumb</span>
    </A.Breadcrumb>
  ),
  Tabs: () => (
    <A.Tabs defaultValue="all">
      <A.TabsList aria-label="Items">
        <A.TabsTab value="all">All</A.TabsTab>
        <A.TabsTab value="new">New</A.TabsTab>
      </A.TabsList>
      <A.TabsPanel value="all">All items</A.TabsPanel>
      <A.TabsPanel value="new">New items</A.TabsPanel>
    </A.Tabs>
  ),
  Pagination: () => (
    <A.Pagination aria-label="Pages" pageCount={3}>
      <A.PaginationList>
        {[1, 2, 3].map((page) => (
          <A.PaginationItem key={page}>
            <A.PaginationLink page={page} />
          </A.PaginationItem>
        ))}
      </A.PaginationList>
    </A.Pagination>
  ),
  Card: () => (
    <A.Card>
      <strong>Plan</strong>
      <p>Monthly subscription</p>
    </A.Card>
  ),
  Item: () => (
    <A.Item>
      Project <A.Badge>Active</A.Badge>
    </A.Item>
  ),
  Separator: () => (
    <>
      Today
      <A.Separator />
      Yesterday
    </>
  ),
  Accordion: () => (
    <A.Accordion>
      <A.AccordionItem value="terms">
        <A.AccordionHeader>
          <A.AccordionTrigger>Terms</A.AccordionTrigger>
        </A.AccordionHeader>
        <A.AccordionPanel>Monthly billing</A.AccordionPanel>
      </A.AccordionItem>
    </A.Accordion>
  ),
  Collapsible: () => (
    <A.Collapsible>
      <A.CollapsibleTrigger>Details</A.CollapsibleTrigger>
      <A.CollapsiblePanel>Last updated today</A.CollapsiblePanel>
    </A.Collapsible>
  ),
  Resizable: () => (
    <A.Resizable>
      <A.ResizablePanel defaultSize={40}>List</A.ResizablePanel>
      <A.ResizableHandle aria-label="Resize" />
      <A.ResizablePanel defaultSize={60}>Details</A.ResizablePanel>
    </A.Resizable>
  ),
  ScrollArea: () => (
    <A.ScrollArea>
      <A.ScrollAreaViewport aria-label="Months" role="region" style={{ height: 96 }}>
        <A.ScrollAreaContent>
          {["May", "June", "July", "August", "September"].map((v) => (
            <A.Item key={v}>{v}</A.Item>
          ))}
        </A.ScrollAreaContent>
      </A.ScrollAreaViewport>
    </A.ScrollArea>
  ),
  AspectRatio: () => <A.AspectRatio ratio={16 / 9}>16 × 9</A.AspectRatio>,
  Carousel: () => (
    <A.Carousel aria-label="Seasons">
      <A.CarouselPrevious>Previous</A.CarouselPrevious>
      <A.CarouselViewport>
        <A.CarouselContent>
          <A.CarouselItem>Spring</A.CarouselItem>
          <A.CarouselItem>Summer</A.CarouselItem>
        </A.CarouselContent>
      </A.CarouselViewport>
      <A.CarouselNext>Next</A.CarouselNext>
    </A.Carousel>
  ),
  Direction: () => <A.Direction dir="rtl">مرحبا</A.Direction>,
  Table: () => (
    <A.Table>
      <thead>
        <tr>
          <th>Name</th>
          <th>Role</th>
        </tr>
      </thead>
      <tbody>
        <tr>
          <td>Alex</td>
          <td>Editor</td>
        </tr>
      </tbody>
    </A.Table>
  ),
  Chart: () => (
    <A.Chart
      label="Visits"
      data={[
        { label: "Mon", value: 12 },
        { label: "Tue", value: 24 },
      ]}
    />
  ),
  Avatar: () => (
    <A.Avatar aria-label="Alex">
      <A.AvatarFallback>AL</A.AvatarFallback>
    </A.Avatar>
  ),
  Badge: () => <A.Badge>Running</A.Badge>,
  Marker: () => (
    <>
      Search <A.Marker>result</A.Marker>
    </>
  ),
  Progress: () => (
    <A.Progress value={60}>
      <A.ProgressLabel>Upload</A.ProgressLabel>
      <A.ProgressValue />
      <A.ProgressTrack>
        <A.ProgressIndicator />
      </A.ProgressTrack>
    </A.Progress>
  ),
  Alert: () => <A.Alert>Connection lost</A.Alert>,
  Toast: () => (
    <>
      <A.Button onClick={() => A.toast("Saved")}>Notify</A.Button>
      <A.ToastRegion>
        {() => (
          <A.Toast>
            <A.ToastTitle />
            <A.ToastClose>Close</A.ToastClose>
          </A.Toast>
        )}
      </A.ToastRegion>
    </>
  ),
  Sonner: () => (
    <>
      <A.Button onClick={() => A.toast("Sent")}>Notify</A.Button>
      <A.Sonner />
    </>
  ),
  Spinner: () => <A.Spinner />,
  Skeleton: () => <A.Skeleton />,
  Empty: () => <A.Empty>No records</A.Empty>,
  Message: () => (
    <A.Message author="Assistant" streaming>
      Reading the file…
    </A.Message>
  ),
  MessageScroller: () => (
    <A.MessageScroller>
      {["Hello", "How can I help?"].map((text) => (
        <A.Message key={text} author="Assistant">
          {text}
        </A.Message>
      ))}
    </A.MessageScroller>
  ),
  Bubble: () => <A.Bubble>Good morning</A.Bubble>,
  Attachment: () => <A.Attachment name="notes.txt" href="data:text/plain,Notes" />,
  CodeBlock: () => <A.CodeBlock language="ts">{"const result = 42"}</A.CodeBlock>,
  Trace: () => {
    const [status, setStatus] = useState<A.RunStatus>("awaiting approval");
    return (
      <A.Trace
        open
        title="Export"
        status={status}
        onDecision={(approved) => setStatus(approved ? "running" : "cancelled")}
      >
        Export selected records
      </A.Trace>
    );
  },
  Questionnaire: () => {
    const [answer, setAnswer] = useState("");
    return answer ? (
      <output>{answer}</output>
    ) : (
      <A.Questionnaire question="Choose a format" options={["CSV", "PDF"]} onAnswer={setAnswer} />
    );
  },
  DatePicker: () => (
    <A.DatePicker defaultValue="2026-12-13">
      <A.DatePickerInput aria-label="Due date" />
      <A.DatePickerTrigger>Choose date</A.DatePickerTrigger>
      <A.DatePickerContent>
        <A.CalendarPrevious>Previous</A.CalendarPrevious>
        <A.CalendarHeading />
        <A.CalendarNext>Next</A.CalendarNext>
        <A.CalendarGrid>
          <A.CalendarWeekdays>{(i) => <A.CalendarWeekday index={i} />}</A.CalendarWeekdays>
          <A.CalendarWeeks>{(cell) => <A.CalendarDay value={cell.date} />}</A.CalendarWeeks>
        </A.CalendarGrid>
      </A.DatePickerContent>
    </A.DatePicker>
  ),
  DateInput: () => (
    <A.Field label="Due date">
      <A.DateInput />
    </A.Field>
  ),
  TimeInput: () => (
    <A.Field label="Start">
      <A.TimeInput defaultValue="09:30" />
    </A.Field>
  ),
  ColorPicker: () => (
    <A.ColorPicker aria-label="Color" defaultValue="#737373">
      <A.ColorPickerArea>
        <A.ColorPickerAreaThumb />
      </A.ColorPickerArea>
      <A.ColorPickerSlider channel="hue">
        <A.ColorPickerSliderThumb />
      </A.ColorPickerSlider>
      <A.ColorPickerInput aria-label="Hex" />
    </A.ColorPicker>
  ),
  NumberInput: () => (
    <A.NumberInput defaultValue={1}>
      <A.NumberInputGroup>
        <A.NumberInputDecrement>−</A.NumberInputDecrement>
        <A.NumberInputControl aria-label="Quantity" />
        <A.NumberInputIncrement>+</A.NumberInputIncrement>
      </A.NumberInputGroup>
    </A.NumberInput>
  ),
  PasswordInput: () => (
    <A.PasswordInput>
      <A.PasswordInputControl aria-label="Password" />
      <A.PasswordInputToggle aria-label="Reveal password" />
    </A.PasswordInput>
  ),
  FileInput: () => (
    <A.FileInput>
      <A.FileInputTrigger>Choose file</A.FileInputTrigger>
      <A.FileInputList aria-label="Files">
        <A.FileInputItem>
          {({ file }) => (
            <>
              {file.name}
              <A.FileInputItemRemove>Remove</A.FileInputItemRemove>
            </>
          )}
        </A.FileInputItem>
      </A.FileInputList>
    </A.FileInput>
  ),
  TokenInput: () => (
    <A.Field label="Message">
      <A.TokenInput
        renderToken={(token) => (
          <A.TokenInputToken>
            {token.label}
            <A.TokenInputTokenRemove>Remove</A.TokenInputTokenRemove>
          </A.TokenInputToken>
        )}
      >
        <A.TokenInputEditor placeholder="Message" />
      </A.TokenInput>
    </A.Field>
  ),
  Listbox: () => (
    <A.Listbox aria-label="Topics">
      <A.ListboxItem value="news">News</A.ListboxItem>
      <A.ListboxItem value="sports">Sports</A.ListboxItem>
    </A.Listbox>
  ),
  Toolbar: () => (
    <A.Toolbar aria-label="Format">
      <A.Toggle>Italic</A.Toggle>
      <A.Toggle>Underline</A.Toggle>
    </A.Toolbar>
  ),
  Tree: () => (
    <A.Tree aria-label="Files">
      <A.TreeItem value="docs">
        <A.TreeItemLabel>Docs</A.TreeItemLabel>
        <A.TreeGroup>
          <A.TreeItem value="readme">
            <A.TreeItemLabel>Readme</A.TreeItemLabel>
          </A.TreeItem>
        </A.TreeGroup>
      </A.TreeItem>
    </A.Tree>
  ),
  SegmentedControl: () => (
    <A.SegmentedControl aria-label="View" defaultValue="list">
      <A.SegmentedControlIndicator />
      <A.SegmentedControlItem value="list">List</A.SegmentedControlItem>
      <A.SegmentedControlItem value="grid">Grid</A.SegmentedControlItem>
    </A.SegmentedControl>
  ),
};
