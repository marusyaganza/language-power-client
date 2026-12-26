import { useState } from "react";
import { Alert, Container, Skeleton, Stack, Title } from "@mantine/core";
import { useNavigate, useParams } from "react-router-dom";
import { QueryState } from "@/shared/components/QueryState";
import { paths } from "@/shared/paths";
import { LeaveConfirmModal } from "../components/LeaveConfirmModal";
import { TextForm } from "../components/TextForm";
import { useLeaveGuard } from "../hooks/useLeaveGuard";
import { parseTextId } from "../lib/textDisplay";
import { textToFormValues, toTextUpdate } from "../lib/textForm";
import { useEditText, useText } from "../queries";

export function EditTextPage() {
  const textId = parseTextId(useParams().textId);
  if (textId === null) {
    return (
      <Container size="md" py="xl">
        <Alert color="rose" variant="light" title="This text doesn't exist" />
      </Container>
    );
  }
  // Keyed by id: another text never sees this one's form or its unsaved-changes state.
  return <EditText key={textId} textId={textId} />;
}

function EditText({ textId }: { textId: number }) {
  const navigate = useNavigate();
  const text = useText(textId);
  const edit = useEditText();
  const [dirty, setDirty] = useState(false);
  const { blocker, allowLeaving } = useLeaveGuard(dirty);

  return (
    <Container size="md" py="xl">
      <Stack gap="lg">
        <Title order={2}>Edit text</Title>
        {/* The form appears only once this text has loaded, filled in with it. */}
        <QueryState query={text} loading={<Skeleton height={320} radius="sm" />} errorTitle="Couldn't load this text">
          {(loaded) => (
            <TextForm
              key={loaded.id}
              mode="edit"
              initialValues={textToFormValues(loaded)}
              submitLabel="Save changes"
              isPending={edit.isPending}
              onSubmit={(values) =>
                // The id from the URL, never "the selected text".
                edit.mutate(
                  { textId, changes: toTextUpdate(values) },
                  {
                    onSuccess: () => {
                      allowLeaving();
                      navigate(paths.text(textId));
                    },
                  },
                )
              }
              onCancel={() => navigate(paths.text(textId))}
              onDirtyChange={setDirty}
            />
          )}
        </QueryState>
      </Stack>
      <LeaveConfirmModal blocker={blocker} />
    </Container>
  );
}
