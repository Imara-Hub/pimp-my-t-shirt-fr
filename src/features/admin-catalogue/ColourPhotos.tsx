'use client';

import { useApolloClient, useMutation } from '@apollo/client/react';
import {
  Box,
  Button,
  FileUpload,
  HStack,
  IconButton,
  Image,
  Stack,
  Text,
  Wrap,
} from '@chakra-ui/react';
import { useTranslations } from 'next-intl';
import { useState } from 'react';
import { FormAlert } from '@/components/FormAlert';
import { notifySuccess } from '@/components/Toaster';
import { IMAGE_TYPES, uploadImage } from '@/features/admin-uploads/upload-image';
import { SetColourPhotosDocument, type ProductFieldsFragment } from '@/graphql/generated/graphql';
import { ApiError } from '@/lib/errors';
import { useErrorText } from '@/lib/use-error-text';
import { useWithCost } from '@/features/admin-shell/use-with-cost';

export const MAX_PHOTOS = 10;

type Colour = ProductFieldsFragment['colours'][number];

/** The order of photos after moving the one at `index` by `step` (-1 left, +1 right). */
export function movePhoto<T>(photos: readonly T[], index: number, step: -1 | 1): T[] {
  const next = [...photos];
  const target = index + step;
  if (target < 0 || target >= next.length) return next;
  [next[index], next[target]] = [next[target]!, next[index]!];
  return next;
}

/** A colour's photos: the first is the main one. Add (upload), move and remove. */
export function ColourPhotos({
  productId,
  colour,
  editable,
}: {
  productId: string;
  colour: Colour;
  editable: boolean;
}) {
  const t = useTranslations('catalogue.photos');
  const client = useApolloClient();
  const withCost = useWithCost();
  const errorText = useErrorText();
  const [setPhotos] = useMutation(SetColourPhotosDocument);
  const [busy, setBusy] = useState(false);
  const [failure, setFailure] = useState<string | null>(null);
  // The upload box keeps every file picked and reports them all on each pick: a fresh box per pick
  // sends only the new files (otherwise the second pick uploads the first photo again).
  const [picker, setPicker] = useState(0);
  const ids = colour.photos.map((p) => p.uploadId);

  const save = async (uploadIds: string[], done?: string, keepFailure = false) => {
    if (!keepFailure) setFailure(null);
    setBusy(true);
    try {
      await setPhotos({ variables: { productId, colourId: colour.id, uploadIds, withCost } });
      if (done) notifySuccess(done);
    } catch (error) {
      setFailure(errorText(error));
    } finally {
      setBusy(false);
    }
  };

  const add = async (files: File[]) => {
    const room = MAX_PHOTOS - ids.length;
    if (files.length > room) {
      setFailure(t('tooMany', { max: MAX_PHOTOS }));
      return;
    }
    setFailure(null);
    setBusy(true);
    const added: string[] = [];
    let failed = false;
    try {
      for (const file of files) added.push((await uploadImage(client, file, 'PRODUCT_PHOTO')).id);
    } catch (error) {
      failed = true;
      setFailure(errorText(error));
    } finally {
      setBusy(false);
    }
    // The photos that did arrive are kept; the error about the one that did not stays shown.
    if (added.length) await save([...ids, ...added], t('added', { count: added.length }), failed);
  };

  return (
    <Stack gap="3">
      {failure ? <FormAlert>{failure}</FormAlert> : null}
      {colour.photos.length === 0 ? <Text color="fg.muted">{t('none')}</Text> : null}
      <Wrap gap="3">
        {colour.photos.map((photo, index) => (
          <Stack key={photo.uploadId} gap="1" align="center">
            <Box position="relative">
              <Image
                src={photo.thumbnailUrl}
                alt={t('alt', { n: index + 1 })}
                boxSize="24"
                objectFit="cover"
                rounded="md"
                borderWidth="1px"
              />
              {index === 0 ? (
                <Text
                  position="absolute"
                  top="1"
                  insetStart="1"
                  fontSize="xs"
                  bg="bg"
                  px="1"
                  rounded="sm"
                >
                  {t('main')}
                </Text>
              ) : null}
            </Box>
            {editable ? (
              <HStack gap="1">
                <IconButton
                  size="2xs"
                  variant="outline"
                  aria-label={t('moveLeft', { n: index + 1 })}
                  disabled={busy || index === 0}
                  onClick={() => void save(movePhoto(ids, index, -1))}
                >
                  ←
                </IconButton>
                <IconButton
                  size="2xs"
                  variant="outline"
                  aria-label={t('moveRight', { n: index + 1 })}
                  disabled={busy || index === ids.length - 1}
                  onClick={() => void save(movePhoto(ids, index, 1))}
                >
                  →
                </IconButton>
                <IconButton
                  size="2xs"
                  variant="outline"
                  colorPalette="red"
                  aria-label={t('remove', { n: index + 1 })}
                  disabled={busy}
                  onClick={() =>
                    void save(
                      ids.filter((id) => id !== photo.uploadId),
                      t('removed'),
                    )
                  }
                >
                  ✕
                </IconButton>
              </HStack>
            ) : null}
          </Stack>
        ))}
      </Wrap>
      {editable && ids.length < MAX_PHOTOS ? (
        <FileUpload.Root
          key={picker}
          accept={[...IMAGE_TYPES]}
          maxFiles={MAX_PHOTOS - ids.length}
          disabled={busy}
          onFileAccept={(e) => {
            setPicker((n) => n + 1);
            void add(e.files);
          }}
          onFileReject={() => {
            setPicker((n) => n + 1);
            setFailure(errorText(new ApiError('INVALID_FILE_TYPE')));
          }}
        >
          <FileUpload.HiddenInput aria-label={t('upload')} />
          <FileUpload.Trigger asChild>
            <Button size="sm" variant="outline" loading={busy} alignSelf="start">
              {t('upload')}
            </Button>
          </FileUpload.Trigger>
          <Text fontSize="xs" color="fg.muted">
            {t('hint', { max: MAX_PHOTOS })}
          </Text>
        </FileUpload.Root>
      ) : null}
    </Stack>
  );
}
