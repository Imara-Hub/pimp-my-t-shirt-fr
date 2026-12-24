'use client';

import { Box, Button, Field, FileUpload, HStack, Image, Stack, Text } from '@chakra-ui/react';
import { useTranslations } from 'next-intl';
import { useEffect, useRef, useState } from 'react';
import type { ImageChange } from '@/features/admin-uploads/image-change';
import { checkFile } from '@/features/admin-uploads/put-file';
import { IMAGE_TYPES, MAX_IMAGE_BYTES } from '@/features/admin-uploads/upload-image';
import { useErrorText } from '@/lib/use-error-text';

/**
 * Choose, replace or remove one image in a form. Nothing is uploaded here: the form uploads the
 * chosen file when it is saved (see applyImageChange), so a cancelled form leaves nothing behind.
 */
export function ImageChooser({
  label,
  hint,
  currentUrl,
  value,
  onChange,
  required,
  error,
  wide,
}: {
  label: string;
  hint?: string;
  /** The saved image (thumbnail), if any. */
  currentUrl?: string | null;
  value: ImageChange;
  onChange: (change: ImageChange) => void;
  required?: boolean;
  error?: string;
  /** A banner-shaped preview instead of a square one. */
  wide?: boolean;
}) {
  const t = useTranslations('ui.image');
  const errorText = useErrorText();
  const [problem, setProblem] = useState<string | null>(null);
  // A preview link for the chosen file. It is made when the file is chosen (not in an effect, which
  // React may run twice) and freed when it is replaced, undone or the form closes.
  const [preview, setPreview] = useState<{ file: File; url: string } | null>(null);
  const liveUrl = useRef<string | null>(null);
  const showPreview = (next: { file: File; url: string } | null) => {
    if (liveUrl.current) URL.revokeObjectURL(liveUrl.current);
    liveUrl.current = next?.url ?? null;
    setPreview(next);
  };
  useEffect(
    () => () => {
      if (liveUrl.current) URL.revokeObjectURL(liveUrl.current);
      liveUrl.current = null;
    },
    [],
  );
  const previewUrl = value instanceof File && preview?.file === value ? preview.url : null;
  const shown = value === null ? null : (previewUrl ?? currentUrl ?? null);
  const change = (next: ImageChange) => {
    if (!(next instanceof File)) showPreview(null);
    onChange(next);
  };
  const choose = (file: File | undefined) => {
    if (!file) return;
    try {
      checkFile(file, IMAGE_TYPES, MAX_IMAGE_BYTES);
    } catch (e) {
      setProblem(errorText(e));
      return;
    }
    setProblem(null);
    let url: string | null = null;
    try {
      url = URL.createObjectURL(file);
    } catch {
      // No preview where one cannot be made; the file is still used.
    }
    showPreview(url ? { file, url } : null);
    onChange(file);
  };
  const shownError = problem ?? error;
  return (
    <Field.Root invalid={Boolean(shownError)} required={required}>
      <Field.Label>
        {label}
        <Field.RequiredIndicator />
      </Field.Label>
      <HStack gap="4" align="center" wrap="wrap">
        {shown ? (
          <Image
            src={shown}
            alt={label}
            w={wide ? '48' : '24'}
            h="24"
            objectFit="cover"
            borderWidth="1px"
            rounded="md"
            bg="bg"
          />
        ) : (
          <Box
            w={wide ? '48' : '24'}
            h="24"
            rounded="md"
            bg="bg.muted"
            display="flex"
            alignItems="center"
            justifyContent="center"
          >
            <Text fontSize="xs" color="fg.muted">
              {t('none')}
            </Text>
          </Box>
        )}
        <Stack gap="2">
          <FileUpload.Root
            accept={[...IMAGE_TYPES]}
            maxFiles={1}
            onFileAccept={(e) => choose(e.files[0])}
            onFileReject={(e) => choose(e.files[0]?.file)}
          >
            <FileUpload.HiddenInput aria-label={`${label}: ${t('choose')}`} />
            <FileUpload.Trigger asChild>
              <Button size="sm" variant="outline">
                {shown ? t('replace') : t('choose')}
              </Button>
            </FileUpload.Trigger>
          </FileUpload.Root>
          {value !== undefined ? (
            <Button size="sm" variant="ghost" onClick={() => change(undefined)}>
              {t('undo')}
            </Button>
          ) : null}
          {!required && shown && value !== null ? (
            <Button size="sm" variant="ghost" colorPalette="red" onClick={() => change(null)}>
              {t('remove')}
            </Button>
          ) : null}
        </Stack>
      </HStack>
      {value instanceof File ? (
        <Field.HelperText>{t('chosen', { name: value.name })}</Field.HelperText>
      ) : hint && !shownError ? (
        <Field.HelperText>{hint}</Field.HelperText>
      ) : null}
      <Field.ErrorText>{shownError}</Field.ErrorText>
    </Field.Root>
  );
}
