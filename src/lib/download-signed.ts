'use client';

import { useApiAction } from '@/lib/form/use-api-form';

/** Sends this page to a link; a download (Content-Disposition: attachment) keeps the page open. */
const followLink = (url: string) => window.location.assign(url);

/**
 * Downloads a private file through a short-lived signed link, asking the API for a fresh link each
 * time. The API signs these links as downloads, so no new tab is opened (a tab opened after waiting
 * for the API would be blocked by the browser, and would stay empty).
 */
export function useDownloadSigned(follow: (url: string) => void = followLink) {
  const action = useApiAction();
  const download = (getUrl: () => Promise<string | null | undefined>) =>
    void action.run(async () => {
      const url = await getUrl();
      if (!url) throw new Error('no link');
      follow(url);
    });
  return { download, pending: action.pending, failure: action.failure };
}
