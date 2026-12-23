'use client';

import { useMutation, useQuery } from '@apollo/client/react';
import {
  Badge,
  Button,
  Clipboard,
  Code,
  Dialog,
  HStack,
  NativeSelect,
  Portal,
  Stack,
  Table,
  Text,
} from '@chakra-ui/react';
import { zodResolver } from '@hookform/resolvers/zod';
import { useTranslations } from 'next-intl';
import { useMemo, useState } from 'react';
import { useForm } from 'react-hook-form';
import { z } from 'zod';
import { FormAlert } from '@/components/FormAlert';
import { FormField } from '@/components/FormField';
import { PagedList } from '@/components/admin/PagedList';
import { PageHeader } from '@/components/admin/PageHeader';
import { FilterSelect, SelectField } from '@/components/form/fields';
import { FormDialog } from '@/components/form/FormDialog';
import { ALL_ROLES } from '@/features/admin-shell/screens';
import { useStaff } from '@/features/admin-shell/use-staff';
import {
  CreateStaffDocument,
  DisableStaffDocument,
  EnableStaffDocument,
  ResetStaffPasswordDocument,
  StaffMembersDocument,
  UpdateStaffRoleDocument,
  type StaffFieldsFragment,
  type StaffRole,
  type StaffStatus,
} from '@/graphql/generated/graphql';
import { useDateTime } from '@/lib/format';
import { useApiAction, useApiForm } from '@/lib/form/use-api-form';
import { useFormTexts, type FormTexts } from '@/lib/form/texts';
import { zText } from '@/lib/form/zod';

const newStaffSchema = (t: FormTexts) =>
  z.object({
    name: zText(t, 100),
    email: z.string().trim().min(1, t.required).pipe(z.email(t.invalidEmail)),
    role: z.enum(ALL_ROLES as [StaffRole], { message: t.pickOne }),
  });

/** Who can log in to the dashboard (OWNER only). There is no public sign-up. */
export function StaffPage() {
  const t = useTranslations('staff');
  const tr = useTranslations('admin.roles');
  const [role, setRole] = useState('');
  const [status, setStatus] = useState('');
  const [creating, setCreating] = useState(false);
  const [password, setPassword] = useState<{ name: string; password: string } | null>(null);
  const { data, error, refetch, fetchMore } = useQuery(StaffMembersDocument, {
    variables: {
      first: 20,
      role: (role || undefined) as StaffRole | undefined,
      status: (status || undefined) as StaffStatus | undefined,
    },
  });
  const list = data?.staffMembers;
  return (
    <Stack gap="4">
      <PageHeader
        title={t('title')}
        intro={t('intro')}
        actions={
          <Button size="sm" onClick={() => setCreating(true)}>
            {t('add')}
          </Button>
        }
      />
      <HStack gap="3" wrap="wrap">
        <FilterSelect
          label={t('role')}
          allLabel={t('allRoles')}
          value={role}
          onChange={setRole}
          options={ALL_ROLES.map((r) => ({ value: r, label: tr(r) }))}
        />
        <FilterSelect
          label={t('status')}
          allLabel={t('allStatuses')}
          value={status}
          onChange={setStatus}
          options={(['ACTIVE', 'DISABLED'] as const).map((s) => ({ value: s, label: t(s) }))}
        />
      </HStack>
      <PagedList
        connection={list}
        error={error}
        onRetry={() => void refetch()}
        empty={t('empty')}
        onMore={(after) => fetchMore({ variables: { after } })}
      >
        {(nodes) => (
          <>
            <Table.ScrollArea borderWidth="1px" rounded="md" bg="bg">
              <Table.Root size="sm">
                <Table.Header>
                  <Table.Row>
                    <Table.ColumnHeader>{t('name')}</Table.ColumnHeader>
                    <Table.ColumnHeader>{t('role')}</Table.ColumnHeader>
                    <Table.ColumnHeader>{t('status')}</Table.ColumnHeader>
                    <Table.ColumnHeader>{t('lastLogin')}</Table.ColumnHeader>
                    <Table.ColumnHeader />
                  </Table.Row>
                </Table.Header>
                <Table.Body>
                  {nodes.map((node) => (
                    <StaffRow
                      key={node.id}
                      member={node}
                      onPassword={(p) => setPassword({ name: node.name, password: p })}
                    />
                  ))}
                </Table.Body>
              </Table.Root>
            </Table.ScrollArea>
          </>
        )}
      </PagedList>
      {creating ? (
        <NewStaffDialog
          onClose={() => setCreating(false)}
          onCreated={(name, p) => setPassword({ name, password: p })}
        />
      ) : null}
      {password ? (
        <TemporaryPasswordDialog
          name={password.name}
          password={password.password}
          onClose={() => setPassword(null)}
        />
      ) : null}
    </Stack>
  );
}

function StaffRow({
  member,
  onPassword,
}: {
  member: StaffFieldsFragment;
  onPassword: (password: string) => void;
}) {
  const t = useTranslations('staff');
  const tr = useTranslations('admin.roles');
  const me = useStaff();
  const dateTime = useDateTime();
  const [setRole] = useMutation(UpdateStaffRoleDocument);
  const [disable] = useMutation(DisableStaffDocument);
  const [enable] = useMutation(EnableStaffDocument);
  const [reset] = useMutation(ResetStaffPasswordDocument);
  const action = useApiAction();
  // Your own account is changed by another owner, so you cannot lock yourself out by mistake.
  const self = member.id === me.id;
  const active = member.status === 'ACTIVE';
  return (
    <Table.Row>
      <Table.Cell>
        <Text fontWeight="medium">
          {member.name} {self ? <Badge size="sm">{t('you')}</Badge> : null}
        </Text>
        <Text fontSize="xs" color="fg.muted">
          {member.email}
        </Text>
      </Table.Cell>
      <Table.Cell>
        {self ? (
          tr(member.role)
        ) : (
          <NativeSelect.Root size="xs" width="auto" disabled={action.pending}>
            <NativeSelect.Field
              aria-label={t('roleOf', { name: member.name })}
              value={member.role}
              onChange={(e) =>
                void action.run(
                  () =>
                    setRole({ variables: { id: member.id, role: e.target.value as StaffRole } }),
                  t('roleChanged', { name: member.name }),
                )
              }
            >
              {ALL_ROLES.map((r) => (
                <option key={r} value={r}>
                  {tr(r)}
                </option>
              ))}
            </NativeSelect.Field>
            <NativeSelect.Indicator />
          </NativeSelect.Root>
        )}
      </Table.Cell>
      <Table.Cell>
        <HStack gap="2" wrap="wrap">
          <Badge colorPalette={active ? 'green' : 'gray'}>{t(member.status)}</Badge>
          {member.mustChangePassword ? (
            <Badge colorPalette="yellow">{t('mustChangePassword')}</Badge>
          ) : null}
        </HStack>
      </Table.Cell>
      <Table.Cell whiteSpace="nowrap">
        {member.lastLoginAt ? dateTime(member.lastLoginAt) : t('never')}
      </Table.Cell>
      <Table.Cell>
        {self ? null : (
          <Stack gap="1" align="end">
            <HStack gap="2" justify="end">
              <Button
                size="xs"
                variant="outline"
                loading={action.pending}
                onClick={() =>
                  void action.run(async () => {
                    const { data } = await reset({ variables: { id: member.id } });
                    if (data) onPassword(data.resetStaffPassword.temporaryPassword);
                  })
                }
              >
                {t('resetPassword')}
              </Button>
              <Button
                size="xs"
                variant="outline"
                colorPalette={active ? 'red' : undefined}
                loading={action.pending}
                onClick={() =>
                  void action.run(
                    () =>
                      active
                        ? disable({ variables: { id: member.id } })
                        : enable({ variables: { id: member.id } }),
                    t(active ? 'disabled' : 'enabled', { name: member.name }),
                  )
                }
              >
                {t(active ? 'disable' : 'enable')}
              </Button>
            </HStack>
            {action.failure ? <FormAlert>{action.failure}</FormAlert> : null}
          </Stack>
        )}
      </Table.Cell>
    </Table.Row>
  );
}

function NewStaffDialog({
  onClose,
  onCreated,
}: {
  onClose: () => void;
  onCreated: (name: string, password: string) => void;
}) {
  const t = useTranslations('staff');
  const tr = useTranslations('admin.roles');
  const texts = useFormTexts();
  const schema = useMemo(() => newStaffSchema(texts), [texts]);
  const [create] = useMutation(CreateStaffDocument, { refetchQueries: [StaffMembersDocument] });
  const form = useForm<z.input<typeof schema>, unknown, z.output<typeof schema>>({
    resolver: zodResolver(schema),
    defaultValues: { name: '', email: '', role: '' as StaffRole },
  });
  const { failure, onSubmit } = useApiForm(form, { codeFields: { EMAIL_TAKEN: 'email' } });
  const submit = onSubmit(async (input) => {
    const { data } = await create({ variables: { input } });
    onClose();
    if (data) onCreated(data.createStaff.staff.name, data.createStaff.temporaryPassword);
  });
  const { errors, isSubmitting } = form.formState;
  return (
    <FormDialog
      open
      onClose={onClose}
      title={t('add')}
      onSubmit={submit}
      submitting={isSubmitting}
      failure={failure}
      submitLabel={t('create')}
    >
      <FormField
        {...form.register('name')}
        label={t('name')}
        error={errors.name?.message}
        required
      />
      <FormField
        {...form.register('email')}
        label={t('email')}
        type="email"
        autoComplete="off"
        error={errors.email?.message}
        required
      />
      <SelectField
        {...form.register('role')}
        label={t('role')}
        placeholder={t('chooseRole')}
        options={ALL_ROLES.map((r) => ({ value: r, label: tr(r) }))}
        hint={t('roleHint')}
        error={errors.role?.message}
        required
      />
    </FormDialog>
  );
}

/** The temporary password, shown once (it is never kept or shown again). */
function TemporaryPasswordDialog({
  name,
  password,
  onClose,
}: {
  name: string;
  password: string;
  onClose: () => void;
}) {
  const t = useTranslations('staff.password');
  const tu = useTranslations('ui');
  return (
    <Dialog.Root open onOpenChange={(e) => (e.open ? undefined : onClose())} role="alertdialog">
      <Portal>
        <Dialog.Backdrop />
        <Dialog.Positioner>
          <Dialog.Content>
            <Dialog.Header>
              <Dialog.Title>{t('title', { name })}</Dialog.Title>
            </Dialog.Header>
            <Dialog.Body>
              <Stack gap="3">
                <Text>{t('intro')}</Text>
                <Clipboard.Root value={password}>
                  <HStack gap="2">
                    <Code fontSize="lg" px="3" py="2" aria-label={t('label')}>
                      {password}
                    </Code>
                    <Clipboard.Trigger asChild>
                      <Button size="sm" variant="outline">
                        <Clipboard.Indicator copied={t('copied')}>{t('copy')}</Clipboard.Indicator>
                      </Button>
                    </Clipboard.Trigger>
                  </HStack>
                </Clipboard.Root>
                <FormAlert status="warning">{t('once')}</FormAlert>
              </Stack>
            </Dialog.Body>
            <Dialog.Footer>
              <Button onClick={onClose}>{tu('close')}</Button>
            </Dialog.Footer>
          </Dialog.Content>
        </Dialog.Positioner>
      </Portal>
    </Dialog.Root>
  );
}
