'use client';

import {
  Box,
  Button,
  FileUpload,
  HStack,
  IconButton,
  Image,
  SimpleGrid,
  Stack,
  Text,
  Wrap,
} from '@chakra-ui/react';
import { useTranslations } from 'next-intl';
import { useEffect, useMemo } from 'react';
import type { UseFormReturn } from 'react-hook-form';
import type { z } from 'zod';
import { FormAlert } from '@/components/FormAlert';
import { FormField } from '@/components/FormField';
import { SelectField } from '@/components/form/fields';
import { LocalizedFields } from '@/components/form/LocalizedFields';
import { IMAGE_TYPES } from '@/features/admin-uploads/upload-image';
import { COLOUR_FAMILIES, FAMILY_SWATCH } from '@/lib/colour-families';
import { ApiError } from '@/lib/errors';
import { useErrorText } from '@/lib/use-error-text';
import type { colourSchema } from './ColourDialog';
import { MAX_PHOTOS, movePhoto } from './ColourPhotos';

export type ColourForm = UseFormReturn<
  z.input<ReturnType<typeof colourSchema>>,
  unknown,
  z.output<ReturnType<typeof colourSchema>>
>;

/**
 * The new product's first colour and its photos, picked here and uploaded once the product is
 * created (photos always belong to a colour). Optional: a draft can get them later.
 */
export function FirstColourFields({
  form,
  files,
  onFiles,
  failure,
  onFailure,
  disabled,
}: {
  form: ColourForm;
  files: File[];
  onFiles: (files: File[]) => void;
  failure: string | null;
  onFailure: (failure: string | null) => void;
  disabled: boolean;
}) {
  const t = useTranslations('catalogue');
  const tc = useTranslations('catalogue.colours');
  const tp = useTranslations('catalogue.photos');
  const tf = useTranslations('enums.colourFamily');
  const errorText = useErrorText();
  const previews = useMemo(() => files.map((f) => URL.createObjectURL(f)), [files]);
  useEffect(() => () => previews.forEach((u) => URL.revokeObjectURL(u)), [previews]);
  const { errors } = form.formState;
  const room = MAX_PHOTOS - files.length;
  return (
    <Stack gap="4" p="4" rounded="2xl" borderWidth="1px" borderColor="border.muted" bg="bg.subtle">
      <Stack gap="0.5">
        <Text fontWeight="bold">{t('firstColour.title')}</Text>
        <Text fontSize="xs" color="fg.muted">
          {t('firstColour.hint')}
        </Text>
      </Stack>
      <LocalizedFields name="name" label={tc('name')} register={form.register} errors={errors} />
      <SimpleGrid columns={{ base: 1, md: 2 }} gap="4">
        <SelectField
          {...form.register('family', {
            // Until the admin picks a swatch, follow the chosen group's sample colour.
            onChange: (e: { target: { value: string } }) => {
              const sample = FAMILY_SWATCH[e.target.value as keyof typeof FAMILY_SWATCH];
              if (sample?.startsWith('#') && !form.getFieldState('hex').isDirty) {
                form.setValue('hex', sample);
              }
            },
          })}
          label={tc('family')}
          hint={tc('familyHint')}
          placeholder={tc('chooseFamily')}
          options={COLOUR_FAMILIES.map((f) => ({ value: f, label: tf(f) }))}
          error={errors.family?.message}
        />
        <FormField
          {...form.register('hex')}
          type="color"
          label={tc('hex')}
          hint={t('firstColour.swatchHint')}
          error={errors.hex?.message}
          p="1"
          cursor="pointer"
        />
      </SimpleGrid>
      <Stack gap="2">
        <Text fontSize="sm" fontWeight="medium">
          {t('firstColour.photos')}
        </Text>
        {failure ? <FormAlert>{failure}</FormAlert> : null}
        <Wrap gap="3">
          {files.map((file, index) => (
            <Stack key={`${file.name}-${file.lastModified}-${index}`} gap="1" align="center">
              <Box position="relative">
                <Image
                  src={previews[index]}
                  alt={tp('alt', { n: index + 1 })}
                  boxSize="24"
                  objectFit="cover"
                  rounded="xl"
                  borderWidth="1px"
                  bg="bg"
                />
                {index === 0 ? (
                  <Text
                    position="absolute"
                    top="1"
                    insetStart="1"
                    fontSize="2xs"
                    fontWeight="bold"
                    bg="#ffc53d"
                    color="gray.900"
                    px="1.5"
                    rounded="full"
                  >
                    {tp('main')}
                  </Text>
                ) : null}
              </Box>
              <HStack gap="1">
                <IconButton
                  size="2xs"
                  variant="outline"
                  rounded="full"
                  aria-label={tp('moveLeft', { n: index + 1 })}
                  disabled={disabled || index === 0}
                  onClick={() => onFiles(movePhoto(files, index, -1))}
                >
                  ←
                </IconButton>
                <IconButton
                  size="2xs"
                  variant="outline"
                  rounded="full"
                  aria-label={tp('moveRight', { n: index + 1 })}
                  disabled={disabled || index === files.length - 1}
                  onClick={() => onFiles(movePhoto(files, index, 1))}
                >
                  →
                </IconButton>
                <IconButton
                  size="2xs"
                  variant="outline"
                  rounded="full"
                  colorPalette="red"
                  aria-label={tp('remove', { n: index + 1 })}
                  disabled={disabled}
                  onClick={() => onFiles(files.filter((_, i) => i !== index))}
                >
                  ✕
                </IconButton>
              </HStack>
            </Stack>
          ))}
        </Wrap>
        {room > 0 ? (
          <FileUpload.Root
            // A fresh box per pick: it keeps every file picked and reports them all each time.
            key={files.length}
            accept={[...IMAGE_TYPES]}
            maxFiles={room}
            disabled={disabled}
            onFileAccept={(e) => {
              onFailure(null);
              onFiles([...files, ...e.files].slice(0, MAX_PHOTOS));
            }}
            onFileReject={(e) =>
              onFailure(
                e.files.length > room
                  ? tp('tooMany', { max: MAX_PHOTOS })
                  : errorText(new ApiError('INVALID_FILE_TYPE')),
              )
            }
          >
            <FileUpload.HiddenInput aria-label={tp('upload')} />
            <FileUpload.Trigger asChild>
              <Button size="sm" variant="outline" rounded="full" alignSelf="start" bg="bg">
                + {tp('upload')}
              </Button>
            </FileUpload.Trigger>
            <Text fontSize="xs" color="fg.muted">
              {tp('hint', { max: MAX_PHOTOS })}
            </Text>
          </FileUpload.Root>
        ) : null}
      </Stack>
    </Stack>
  );
}
