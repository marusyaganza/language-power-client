import { Button, Group, Modal, Text } from "@mantine/core";
import type { Blocker } from "react-router-dom";

/** Open while `blocker` holds a navigation back (`useLeaveGuard`): discard the changes and go, or stay. */
export function LeaveConfirmModal({ blocker }: { blocker: Blocker }) {
  const stay = () => blocker.reset?.();
  return (
    <Modal opened={blocker.state === "blocked"} onClose={stay} title="Discard your changes?">
      <Text size="sm">What you've changed in this text will be lost.</Text>
      <Group justify="flex-end" mt="lg">
        <Button variant="default" onClick={stay}>
          Keep editing
        </Button>
        <Button color="scarlet" onClick={() => blocker.proceed?.()}>
          Discard
        </Button>
      </Group>
    </Modal>
  );
}
