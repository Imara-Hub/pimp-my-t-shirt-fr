'use client';

import { useMutation, useQuery } from '@apollo/client/react';
import { initials } from '@/lib/initials';
import {
  Badge,
  Box,
  Button,
  Code,
  Dialog,
  HStack,
  NativeSelect,
  Portal,
  SimpleGrid,
  Stack,
  Text,
} from '@chakra-ui/react';
import { zodResolver } from '@hookform/resolvers/zod';
import { useTranslations } from 'next-intl';
import { useMemo, useState } from 'react';
import { useForm } from 'react-hook-form';
import { z } from 'zod';
import { FormAlert } from '@/components/FormAlert';
import { FormField } from '@/components/FormField';
import { CopyValue } from '@/components/admin/CopyValue';
import { PagedList } from '@/components/admin/PagedList';
import { PageHeader } from '@/components/admin/PageHeader';
import { PillFilter } from '@/components/admin/PillFilter';
import { SelectField } from '@/components/form/fields';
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
    <Stack gap="5">
      <PageHeader
        title={t('title')}
        intro={t('intro')}
        actions={
          <Button
            size="sm"
            rounded="full"
            bg="#ffc53d"
            color="gray.900"
            _hover={{ bg: '#f5b71f' }}
            onClick={() => setCreating(true)}
          >
            + {t('add')}
          </Button>
        }
      />
      <Stack gap="3">
        <PillFilter
          label={t('role')}
          value={role}
          onChange={setRole}
          options={[
            { value: '', label: t('allRoles') },
            ...ALL_ROLES.map((r) => ({ value: r as string, label: tr(r) })),
          ]}
        />
        <PillFilter
          label={t('status')}
          value={status}
          onChange={setStatus}
          options={[
            { value: '', label: t('allStatuses') },
            ...(['ACTIVE', 'DISABLED'] as const).map((v) => ({ value: v as string, label: t(v) })),
          ]}
        />
      </Stack>
      <PagedList
        connection={list}
        error={error}
        onRetry={() => void refetch()}
        empty={t('empty')}
        onMore={(after) => fetchMore({ variables: { after } })}
      >
        {(nodes) => (
          <SimpleGrid columns={{ base: 1, md: 2, xl: 3 }} gap="4">
            {nodes.map((node) => (
              <StaffCard
                key={node.id}
                member={node}
                onPassword={(p) => setPassword({ name: node.name, password: p })}
              />
            ))}
          </SimpleGrid>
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

const ROLE_PALETTE: Record<StaffRole, string> = {
  OWNER: 'yellow',
  MANAGER: 'blue',
  ORDER_STAFF: 'green',
  PRINT_OPERATOR: 'purple',
};

function StaffCard({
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
    <Stack
      as="article"
      aria-label={member.name}
      gap="4"
      p="5"
      rounded="2xl"
      borderWidth="1px"
      borderColor={self ? '#ffc53d' : 'border.muted'}
      bg="bg"
      shadow="xs"
      opacity={active ? 1 : 0.75}
    >
      <HStack gap="3" align="start">
        <Box
          display="grid"
          placeItems="center"
          boxSize="12"
          flexShrink={0}
          rounded="full"
          bg={active ? 'gray.900' : 'bg.muted'}
          color={active ? '#ffc53d' : 'fg.muted'}
          fontWeight="black"
          aria-hidden="true"
        >
          {initials(member.name)}
        </Box>
        <Stack gap="0.5" minW="0" flex="1">
          <HStack gap="2" wrap="wrap">
            <Text fontWeight="bold" truncate>
              {member.name}
            </Text>
            {self ? (
              <Badge size="sm" rounded="full" bg="#ffc53d" color="gray.900">
                {t('you')}
              </Badge>
            ) : null}
          </HStack>
          <Text fontSize="sm" color="fg.muted" truncate>
            {member.email}
          </Text>
        </Stack>
      </HStack>
      <HStack gap="2" wrap="wrap">
        <Badge colorPalette={ROLE_PALETTE[member.role]} variant="subtle" rounded="full" px="2.5">
          {tr(member.role)}
        </Badge>
        <Badge
          colorPalette={active ? 'green' : 'gray'}
          variant={active ? 'solid' : 'surface'}
          rounded="full"
          px="2.5"
        >
          {t(member.status)}
        </Badge>
        {member.mustChangePassword ? (
          <Badge colorPalette="orange" variant="subtle" rounded="full" px="2.5">
            {t('mustChangePassword')}
          </Badge>
        ) : null}
      </HStack>
      <HStack justify="space-between" fontSize="sm" p="3" rounded="xl" bg="bg.subtle">
        <Text color="fg.muted">{t('lastLogin')}</Text>
        <Text fontWeight="medium">
          {member.lastLoginAt ? dateTime(member.lastLoginAt) : t('never')}
        </Text>
      </HStack>
      {self ? null : (
        <Stack gap="2" mt="auto">
          <NativeSelect.Root size="sm" disabled={action.pending}>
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
          <HStack gap="2">
            <Button
              size="sm"
              flex="1"
              rounded="full"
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
              size="sm"
              flex="1"
              rounded="full"
              variant={active ? 'outline' : 'solid'}
              colorPalette={active ? 'red' : undefined}
              bg={active ? undefined : 'gray.900'}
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
    </Stack>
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
    <Dialog.Root
      open
      onOpenChange={(e) => (e.open ? undefined : onClose())}
      role="alertdialog"
      placement="center"
    >
      <Portal>
        <Dialog.Backdrop />
        <Dialog.Positioner>
          <Dialog.Content rounded="2xl">
            <Dialog.Header>
              <Dialog.Title>{t('title', { name })}</Dialog.Title>
            </Dialog.Header>
            <Dialog.Body>
              <Stack gap="3">
                <Text>{t('intro')}</Text>
                <CopyValue value={password} copyLabel={t('copy')} copiedLabel={t('copied')}>
                  <Code fontSize="lg" px="3" py="2" aria-label={t('label')}>
                    {password}
                  </Code>
                </CopyValue>
                <FormAlert status="warning">{t('once')}</FormAlert>
              </Stack>
            </Dialog.Body>
            <Dialog.Footer>
              <Button rounded="full" onClick={onClose}>
                {tu('close')}
              </Button>
            </Dialog.Footer>
          </Dialog.Content>
        </Dialog.Positioner>
      </Portal>
    </Dialog.Root>
  );
}
