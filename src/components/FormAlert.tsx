import { Alert } from '@chakra-ui/react';

/** The message above a form: an error from the API, or a notice. */
export function FormAlert({
  status = 'error',
  children,
}: {
  status?: 'error' | 'info' | 'success' | 'warning';
  children: string;
}) {
  return (
    <Alert.Root status={status} role={status === 'error' ? 'alert' : 'status'}>
      <Alert.Indicator />
      <Alert.Title>{children}</Alert.Title>
    </Alert.Root>
  );
}
