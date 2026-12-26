import { Stack, Text } from '@chakra-ui/react';

/** Plain text from the dashboard: a blank line starts a new paragraph. Never HTML. */
export function Paragraphs({ text, color }: { text: string; color?: string }) {
  const parts = text
    .split(/\n\s*\n/)
    .map((p) => p.trim())
    .filter(Boolean);
  return (
    <Stack gap="3">
      {parts.map((p, i) => (
        <Text key={i} whiteSpace="pre-line" color={color} lineHeight="tall">
          {p}
        </Text>
      ))}
    </Stack>
  );
}
