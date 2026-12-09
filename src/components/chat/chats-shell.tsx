import { MessagesSquare } from "lucide-react";
import type { ReactNode } from "react";
import { cn } from "@/lib/utils";
import { ChatList, type ChatListItem } from "./chat-list";

/**
 * Two panes on wide screens (list + conversation), one at a time on phones
 * and tablets, like the messaging apps. `heightClass` sets how tall they are.
 */
export function ChatsShell({
  title,
  items,
  activeRef,
  thread,
  emptyText,
  heightClass,
  aside,
  pickText = "Your conversations with the events team about each booking show up here.",
}: {
  title: string;
  items: ChatListItem[];
  activeRef?: string;
  thread?: ReactNode;
  emptyText: string;
  heightClass: string;
  aside?: ReactNode;
  pickText?: string;
}) {
  return (
    <div className="grid grid-cols-[minmax(0,1fr)] gap-4 xl:grid-cols-[20rem_minmax(0,1fr)] xl:gap-6">
      <section
        className={cn(
          "card flex min-h-0 flex-col overflow-hidden",
          heightClass,
          thread ? "hidden xl:flex" : null,
        )}
      >
        <header className="flex items-center justify-between gap-3 border-b border-line px-4 py-3.5">
          <h1 className="text-xl font-extrabold">{title}</h1>
          {aside}
        </header>
        <div className="min-h-0 flex-1 overflow-y-auto">
          <ChatList items={items} activeRef={activeRef} emptyText={emptyText} />
        </div>
      </section>
      {thread ? (
        <div data-chat-thread className={cn("min-h-0", heightClass)}>
          {thread}
        </div>
      ) : (
        <div
          className={cn(
            "card hidden place-items-center p-10 text-center xl:grid",
            heightClass,
          )}
        >
          <div>
            <span className="mx-auto grid h-16 w-16 place-items-center rounded-full bg-green-soft text-green">
              <MessagesSquare className="h-8 w-8" />
            </span>
            <p className="mt-4 text-lg font-extrabold">Pick a chat</p>
            <p className="mt-1 max-w-xs text-sm text-muted">{pickText}</p>
          </div>
        </div>
      )}
    </div>
  );
}
