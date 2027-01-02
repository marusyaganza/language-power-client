import { useEffect, useRef } from "react";
import { useNotifications } from "@mantine/notifications";
import { announce } from "@/shared/lib/announce";

/** Announces each notification as it appears, through the live region. Renders nothing. */
export function NotificationAnnouncer() {
  const { notifications } = useNotifications();
  const announced = useRef(new Set<string>());

  useEffect(() => {
    for (const { id, title, message } of notifications) {
      if (!id || announced.current.has(id)) continue;
      announced.current.add(id);
      // Every notification in the app has plain text; anything else is left to the visible one.
      const text = [title, message].filter((part) => typeof part === "string" && part).join(". ");
      if (text) announce(text);
    }
    // Only the ones still shown need remembering; a closed notification doesn't come back.
    announced.current = new Set(notifications.flatMap(({ id }) => (id ? [id] : [])));
  }, [notifications]);

  return null;
}
